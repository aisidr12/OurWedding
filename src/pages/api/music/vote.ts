import type { APIRoute } from 'astro';
import { voteSong } from '../../../lib/music';

export const POST: APIRoute = async ({ request, locals }) => {
  const { id } = (await request.json().catch(() => ({}))) as { id?: number };
  if (!Number.isInteger(id)) return Response.json({ error: 'bad_request' }, { status: 400 });
  await voteSong(locals.runtime.env.DB, id!);
  return Response.json({ ok: true });
};
