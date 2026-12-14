export interface Gift {
  id: number;
  title: string;
  description: string | null;
  url: string | null;
  image_url: string | null;
  price_cents: number | null;
  store: string | null;
  quantity: number;
  category: string | null;
  sort: number;
  reserved: number; // unidades ya reservadas
}

export interface Reservation {
  id: number;
  gift_id: number;
  name: string;
  message: string | null;
  quantity: number;
  created_at: string;
}

export async function listGifts(db: D1Database): Promise<Gift[]> {
  const { results } = await db
    .prepare(
      `SELECT g.*, COALESCE(SUM(r.quantity), 0) AS reserved
       FROM gifts g LEFT JOIN reservations r ON r.gift_id = g.id
       GROUP BY g.id
       ORDER BY g.sort ASC, g.id ASC`,
    )
    .all<Gift>();
  return results;
}

export async function getGift(db: D1Database, id: number): Promise<Gift | null> {
  return db
    .prepare(
      `SELECT g.*, COALESCE((SELECT SUM(quantity) FROM reservations WHERE gift_id = g.id), 0) AS reserved
       FROM gifts g WHERE g.id = ?`,
    )
    .bind(id)
    .first<Gift>();
}

export async function listReservations(db: D1Database): Promise<Reservation[]> {
  const { results } = await db
    .prepare('SELECT * FROM reservations ORDER BY created_at DESC')
    .all<Reservation>();
  return results;
}

/** Reserva unidades solo si quedan libres (comprobación atómica en una sola sentencia). */
export async function reserveGift(
  db: D1Database,
  giftId: number,
  name: string,
  message: string | null,
  quantity: number,
): Promise<boolean> {
  const res = await db
    .prepare(
      `INSERT INTO reservations (gift_id, name, message, quantity)
       SELECT ?1, ?2, ?3, ?4
       WHERE (SELECT quantity FROM gifts WHERE id = ?1)
           - COALESCE((SELECT SUM(quantity) FROM reservations WHERE gift_id = ?1), 0) >= ?4`,
    )
    .bind(giftId, name, message, quantity)
    .run();
  return (res.meta.changes ?? 0) > 0;
}

export type GiftInput = Omit<Gift, 'id' | 'reserved'>;

export async function saveGift(db: D1Database, g: GiftInput, id?: number) {
  const values = [g.title, g.description, g.url, g.image_url, g.price_cents, g.store, g.quantity, g.category, g.sort];
  if (id) {
    await db
      .prepare(
        `UPDATE gifts SET title=?, description=?, url=?, image_url=?, price_cents=?, store=?, quantity=?, category=?, sort=? WHERE id=?`,
      )
      .bind(...values, id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO gifts (title, description, url, image_url, price_cents, store, quantity, category, sort) VALUES (?,?,?,?,?,?,?,?,?)`,
      )
      .bind(...values)
      .run();
  }
}

export async function deleteGift(db: D1Database, id: number) {
  await db.batch([
    db.prepare('DELETE FROM reservations WHERE gift_id = ?').bind(id),
    db.prepare('DELETE FROM gifts WHERE id = ?').bind(id),
  ]);
}

export async function deleteReservation(db: D1Database, id: number) {
  await db.prepare('DELETE FROM reservations WHERE id = ?').bind(id).run();
}

export function formatPrice(cents: number | null): string | null {
  if (cents == null) return null;
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}
