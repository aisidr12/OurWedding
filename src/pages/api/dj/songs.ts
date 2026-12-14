import type { APIRoute } from 'astro';
import { listSongs, setSongStatus } from '../../../lib/music';

const ok = (t: string | null, env: Env) => !!env.DJ_TOKEN && t === env.DJ_TOKEN;

export const GET: APIRoute = async ({ url, locals }) => {
  const env = locals.runtime.env;
  if (!ok(url.searchParams.get('t'), env)) return new Response('No autorizado', { status: 401 });
  return Response.json({ songs: await listSongs(env.DB, true) });
};

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime.env;
  const { t, id, status } = (await request.json().catch(() => ({}))) as { t?: string; id?: number; status?: string };
  if (!ok(t ?? null, env)) return new Response('No autorizado', { status: 401 });
  if (!Number.isInteger(id) || !['pending', 'played', 'hidden'].includes(status ?? ''))
    return Response.json({ error: 'bad_request' }, { status: 400 });
  await setSongStatus(env.DB, id!, status as any);
  return Response.json({ ok: true });
};
