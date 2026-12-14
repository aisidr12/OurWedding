// Confirmaciones de asistencia con alergias por persona y autobús por grupo.
export const DIETS = ['Vegetariano', 'Vegano', 'Sin gluten', 'Sin lactosa', 'Frutos secos', 'Marisco', 'Embarazada'] as const;
export const MAX_PEOPLE = 12;

export type GuestInput = { name: string; is_child: boolean; diet: string[]; diet_other: string | null };
export type RsvpInput = {
  attending: boolean;
  bus_out: boolean;
  bus_back: boolean;
  comment: string | null;
  guests: GuestInput[];
};
export type Guest = { id: number; rsvp_id: number; name: string; is_child: number; diet: string | null; diet_other: string | null; sort: number };
export type Rsvp = {
  id: number;
  attending: number;
  bus_out: number;
  bus_back: number;
  comment: string | null;
  source: string;
  edit_token: string;
  created_at: string;
  updated_at: string;
  guests: Guest[];
};

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '') || null;

/** Valida y normaliza lo que llega del formulario. Devuelve null si no es válido. */
export function parseRsvp(body: any): RsvpInput | null {
  if (!body || typeof body !== 'object') return null;
  const attending = body.attending === true;
  const rawGuests = Array.isArray(body.guests) ? body.guests.slice(0, MAX_PEOPLE) : [];
  const guests: GuestInput[] = [];
  for (const g of rawGuests) {
    const name = clean(g?.name, 80);
    if (!name) continue;
    const diet = Array.isArray(g?.diet) ? g.diet.filter((d: unknown) => (DIETS as readonly unknown[]).includes(d)) : [];
    const other = clean(g?.diet_other, 120);
    guests.push({ name, is_child: g?.is_child === true, diet, diet_other: other });
  }
  if (!guests.length) return null;
  // Si no vienen, solo guardamos los nombres y el comentario.
  return {
    attending,
    bus_out: attending && body.bus_out === true,
    bus_back: attending && body.bus_back === true,
    comment: clean(body.comment, 500),
    guests: attending ? guests : guests.map((g) => ({ name: g.name, is_child: g.is_child, diet: [], diet_other: null })),
  };
}

function newToken() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function guestStatements(db: D1Database, rsvpId: number, guests: GuestInput[]) {
  const sql = 'INSERT INTO rsvp_guests (rsvp_id, name, is_child, diet, diet_other, sort) VALUES (?, ?, ?, ?, ?, ?)';
  return guests.map((g, i) => db.prepare(sql).bind(rsvpId, g.name, g.is_child ? 1 : 0, g.diet.join(',') || null, g.diet_other, i));
}

/** Crea una confirmación nueva y devuelve su token de edición. */
export async function createRsvp(db: D1Database, input: RsvpInput, source: 'web' | 'phone' = 'web') {
  const token = newToken();
  const row = await db
    .prepare('INSERT INTO rsvps (attending, bus_out, bus_back, comment, source, edit_token) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(input.attending ? 1 : 0, input.bus_out ? 1 : 0, input.bus_back ? 1 : 0, input.comment, source, token)
    .first<{ id: number }>();
  await db.batch(guestStatements(db, row!.id, input.guests));
  return { id: row!.id, token };
}

/** Sustituye una confirmación existente (el invitado la corrige). */
export async function updateRsvp(db: D1Database, token: string, input: RsvpInput) {
  const row = await db.prepare('SELECT id FROM rsvps WHERE edit_token = ?').bind(token).first<{ id: number }>();
  if (!row) return null;
  await db.batch([
    db
      .prepare("UPDATE rsvps SET attending = ?, bus_out = ?, bus_back = ?, comment = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(input.attending ? 1 : 0, input.bus_out ? 1 : 0, input.bus_back ? 1 : 0, input.comment, row.id),
    db.prepare('DELETE FROM rsvp_guests WHERE rsvp_id = ?').bind(row.id),
    ...guestStatements(db, row.id, input.guests),
  ]);
  return { id: row.id, token };
}

export async function getRsvpByToken(db: D1Database, token: string): Promise<Rsvp | null> {
  const r = await db.prepare('SELECT * FROM rsvps WHERE edit_token = ?').bind(token).first<Omit<Rsvp, 'guests'>>();
  if (!r) return null;
  const { results } = await db.prepare('SELECT * FROM rsvp_guests WHERE rsvp_id = ? ORDER BY sort').bind(r.id).all<Guest>();
  return { ...r, guests: results };
}

export async function listRsvps(db: D1Database): Promise<Rsvp[]> {
  const [rs, gs] = await db.batch([
    db.prepare('SELECT * FROM rsvps ORDER BY created_at DESC'),
    db.prepare('SELECT * FROM rsvp_guests ORDER BY rsvp_id, sort'),
  ]);
  const byRsvp = new Map<number, Guest[]>();
  for (const g of gs.results as Guest[]) {
    if (!byRsvp.has(g.rsvp_id)) byRsvp.set(g.rsvp_id, []);
    byRsvp.get(g.rsvp_id)!.push(g);
  }
  return (rs.results as Omit<Rsvp, 'guests'>[]).map((r) => ({ ...r, guests: byRsvp.get(r.id) ?? [] }));
}

export async function deleteRsvp(db: D1Database, id: number) {
  await db.batch([
    db.prepare('DELETE FROM rsvp_guests WHERE rsvp_id = ?').bind(id),
    db.prepare('DELETE FROM rsvps WHERE id = ?').bind(id),
  ]);
}

/** Totales para el panel. */
export function summarize(rsvps: Rsvp[]) {
  const yes = rsvps.filter((r) => r.attending);
  const people = yes.flatMap((r) => r.guests);
  const diets = new Map<string, number>();
  let withDiet = 0;
  for (const g of people) {
    const tags = (g.diet ? g.diet.split(',') : []).concat(g.diet_other ? ['Otra'] : []);
    if (tags.length) withDiet++;
    for (const t of tags) diets.set(t, (diets.get(t) ?? 0) + 1);
  }
  return {
    attending: people.length,
    children: people.filter((g) => g.is_child).length,
    notAttending: rsvps.filter((r) => !r.attending).reduce((n, r) => n + r.guests.length, 0),
    busOut: yes.filter((r) => r.bus_out).reduce((n, r) => n + r.guests.length, 0),
    busBack: yes.filter((r) => r.bus_back).reduce((n, r) => n + r.guests.length, 0),
    withDiet,
    diets: [...diets.entries()].sort((a, b) => b[1] - a[1]),
  };
}
