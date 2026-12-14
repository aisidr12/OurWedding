import type { APIRoute } from 'astro';
import { suggestSong } from '../../../lib/music';

const SOURCES = new Set(['itunes', 'youtube', 'spotify', 'soundcloud', 'link', 'manual']);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '') || null;
const httpUrl = (v: unknown) => (typeof v === 'string' && /^https?:\/\//i.test(v) ? v.slice(0, 500) : null);

export const POST: APIRoute = async ({ request, locals }) => {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad_request' }, { status: 400 });
  }
  const title = text(body.title, 150);
  if (!title) return Response.json({ error: 'missing_title' }, { status: 400 });
  const result = await suggestSong(
    locals.runtime.env.DB,
    {
      title,
      artist: text(body.artist, 150),
      artwork_url: httpUrl(body.artwork_url),
      link_url: httpUrl(body.link_url),
      source: SOURCES.has(body.source) ? body.source : 'manual',
    },
    text(body.name, 60),
  );
  return Response.json(result);
};
