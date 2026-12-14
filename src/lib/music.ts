import { wedding } from '../config';

export interface Song {
  id: number;
  title: string;
  artist: string | null;
  artwork_url: string | null;
  link_url: string | null;
  source: string;
  requested_by: string | null;
  votes: number;
  status: 'pending' | 'played' | 'hidden';
  created_at: string;
  played_at: string | null;
  last_played_at: string | null; // si ya sonó y la han vuelto a pedir
}

/** Clave de voto: cambia cuando una canción vuelve a pendientes, para que se pueda votar de nuevo. */
export const voteKey = (s: { id: number; last_played_at: string | null }) =>
  s.last_played_at ? `${s.id}@${s.last_played_at}` : String(s.id);

export interface PlaylistItem {
  id: number;
  kind: 'must' | 'avoid';
  moment: string | null;
  title: string;
  artist: string | null;
  link_url: string | null;
  sort: number;
}

export interface SongCandidate {
  title: string;
  artist: string | null;
  artwork_url: string | null;
  link_url: string | null;
  source: string;
}

export function isPartyTime(now = Date.now()): boolean {
  return now >= Date.parse(wedding.music.partyStart) && now <= Date.parse(wedding.music.partyEnd);
}

const norm = (s: string | null) =>
  (s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/feat\.?.*$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const dedupeKey = (title: string, artist: string | null) => `${norm(title)}|${norm(artist)}`;

// ---------- Base de datos ----------

export async function listSongs(db: D1Database, includeHidden = false): Promise<Song[]> {
  const where = includeHidden ? '' : "WHERE status != 'hidden'";
  const { results } = await db
    .prepare(`SELECT * FROM songs ${where} ORDER BY (status = 'played') ASC, votes DESC, created_at ASC`)
    .all<Song>();
  return results;
}

export const PAGE_FIRST = 30;
export const PAGE_MORE = 20;

/** Página de canciones visibles para invitados: pendientes por votos o ya sonadas, con búsqueda opcional. */
export async function listSongsPage(
  db: D1Database,
  opts: { status: 'pending' | 'played'; q?: string; limit: number; offset: number },
): Promise<{ songs: Song[]; total: number }> {
  let where = 'status = ?';
  const params: (string | number)[] = [opts.status];
  const like = opts.q?.trim() ? `%${opts.q.trim().replace(/[%_]/g, '')}%` : null;
  if (like) {
    where += ' AND (title LIKE ? OR artist LIKE ? OR requested_by LIKE ?)';
    params.push(like, like, like);
  }
  const order = opts.status === 'played' ? 'played_at DESC' : 'votes DESC, created_at ASC';
  const [rows, count] = await db.batch([
    db
      .prepare(`SELECT * FROM songs WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .bind(...params, Math.min(opts.limit, 100), opts.offset),
    db.prepare(`SELECT COUNT(*) AS n FROM songs WHERE ${where}`).bind(...params),
  ]);
  return { songs: rows.results as Song[], total: (count.results[0] as { n: number }).n };
}

/** Añade la canción o, si ya estaba, le suma un voto. */
export async function suggestSong(db: D1Database, c: SongCandidate, name: string | null) {
  const key = dedupeKey(c.title, c.artist);
  const existing = await db
    .prepare('SELECT id, status, played_at, last_played_at FROM songs WHERE dedupe_key = ?')
    .bind(key)
    .first<Pick<Song, 'id' | 'status' | 'played_at' | 'last_played_at'>>();
  if (existing?.status === 'played') {
    // Ya sonó y la vuelven a pedir: vuelve a pendientes con los votos desde cero
    const lastPlayed = existing.played_at ?? existing.last_played_at ?? new Date().toISOString().slice(0, 19).replace('T', ' ');
    await db
      .prepare(
        "UPDATE songs SET status = 'pending', votes = 1, last_played_at = ?, played_at = NULL, created_at = datetime('now'), requested_by = COALESCE(?, requested_by) WHERE id = ?",
      )
      .bind(lastPlayed, name, existing.id)
      .run();
    return { id: existing.id, duplicate: true, replay: true, key: voteKey({ id: existing.id, last_played_at: lastPlayed }), lastPlayed };
  }
  if (existing) {
    await db.prepare('UPDATE songs SET votes = votes + 1 WHERE id = ?').bind(existing.id).run();
    return { id: existing.id, duplicate: true, replay: false, key: voteKey(existing) };
  }
  const res = await db
    .prepare(
      `INSERT INTO songs (title, artist, artwork_url, link_url, source, dedupe_key, requested_by) VALUES (?,?,?,?,?,?,?)
       ON CONFLICT(dedupe_key) DO UPDATE SET votes = votes + 1 RETURNING id`,
    )
    .bind(c.title, c.artist, c.artwork_url, c.link_url, c.source, key, name)
    .first<{ id: number }>();
  return { id: res!.id, duplicate: false, replay: false, key: String(res!.id) };
}

export async function voteSong(db: D1Database, id: number) {
  await db.prepare("UPDATE songs SET votes = votes + 1 WHERE id = ? AND status != 'hidden'").bind(id).run();
}

export async function setSongStatus(db: D1Database, id: number, status: Song['status']) {
  await db
    .prepare("UPDATE songs SET status = ?, played_at = CASE WHEN ? = 'played' THEN datetime('now') ELSE NULL END WHERE id = ?")
    .bind(status, status, id)
    .run();
}

export async function deleteSong(db: D1Database, id: number) {
  await db.prepare('DELETE FROM songs WHERE id = ?').bind(id).run();
}

export async function listPlaylist(db: D1Database): Promise<PlaylistItem[]> {
  const { results } = await db.prepare('SELECT * FROM playlist ORDER BY kind, sort, id').all<PlaylistItem>();
  const order = wedding.music.moments;
  return results.sort(
    (a, b) =>
      a.kind.localeCompare(b.kind) ||
      (order.indexOf(a.moment ?? '') + 1 || 99) - (order.indexOf(b.moment ?? '') + 1 || 99) ||
      a.sort - b.sort,
  );
}

export async function addPlaylistItem(db: D1Database, i: Omit<PlaylistItem, 'id' | 'sort'>) {
  await db
    .prepare('INSERT INTO playlist (kind, moment, title, artist, link_url) VALUES (?,?,?,?,?)')
    .bind(i.kind, i.moment, i.title, i.artist, i.link_url)
    .run();
}

export async function deletePlaylistItem(db: D1Database, id: number) {
  await db.prepare('DELETE FROM playlist WHERE id = ?').bind(id).run();
}

// ---------- Búsqueda en iTunes (gratis, sin clave) ----------

export async function searchItunes(term: string): Promise<SongCandidate[]> {
  const url = `https://itunes.apple.com/search?${new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: '8',
    country: 'ES',
  })}`;
  // Caché de Cloudflare para no repetir búsquedas (iTunes limita ~20 por minuto)
  const cache = (globalThis as any).caches?.default as Cache | undefined;
  const key = new Request(url);
  let res = cache ? await cache.match(key) : undefined;
  if (!res) {
    res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`iTunes ${res.status}`);
    res = new Response(res.body, res);
    res.headers.set('Cache-Control', 'public, max-age=86400');
    if (cache) await cache.put(key, res.clone());
  }
  const data = (await res.json()) as { results: any[] };
  return data.results.map((r) => ({
    title: r.trackName,
    artist: r.artistName ?? null,
    artwork_url: r.artworkUrl100?.replace('100x100', '200x200') ?? null,
    link_url: r.trackViewUrl ?? null,
    source: 'itunes',
  }));
}

// ---------- Enlaces de YouTube / Spotify / SoundCloud (oEmbed público, sin registro) ----------

function cleanYoutubeTitle(raw: string, channel: string | null): { title: string; artist: string | null } {
  let t = raw
    .replace(/\s*[\(\[](official|oficial|video|v[ií]deo|lyric|letra|audio|hd|4k|visualizer|music video)[^\)\]]*[\)\]]/gi, '')
    .replace(/\s*\|.*$/, '')
    .trim();
  const parts = t.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
  return { title: t, artist: channel?.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim() || null };
}

export async function previewLink(link: string): Promise<SongCandidate | null> {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, '');
  let endpoint: string | null = null;
  let source = 'link';
  if (host === 'youtube.com' || host === 'youtu.be') {
    endpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link)}`;
    source = 'youtube';
  } else if (host === 'open.spotify.com') {
    endpoint = `https://open.spotify.com/oembed?url=${encodeURIComponent(link)}`;
    source = 'spotify';
  } else if (host === 'soundcloud.com') {
    endpoint = `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(link)}`;
    source = 'soundcloud';
  }
  const fallback: SongCandidate = { title: '', artist: null, artwork_url: null, link_url: link, source };
  if (!endpoint) return fallback;
  try {
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return fallback;
    const d = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    let title = d.title ?? '';
    let artist = d.author_name ?? null;
    if (source === 'youtube') ({ title, artist } = cleanYoutubeTitle(title, artist));
    if (source === 'soundcloud' && / by /.test(title)) {
      const [t, a] = title.split(/ by (?!.* by )/);
      title = t;
      artist = a ?? artist;
    }
    return { title, artist, artwork_url: d.thumbnail_url ?? null, link_url: link, source };
  } catch {
    return fallback;
  }
}

// ---------- Enlaces para el DJ ----------

export const spotifySearch = (s: { title: string; artist: string | null }) =>
  `https://open.spotify.com/search/${encodeURIComponent(`${s.title} ${s.artist ?? ''}`.trim())}`;
export const youtubeSearch = (s: { title: string; artist: string | null }) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title} ${s.artist ?? ''}`.trim())}`;
