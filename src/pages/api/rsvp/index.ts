import type { APIRoute } from 'astro';
import { isAdmin } from '../../../lib/auth';
import { createRsvp, getRsvpByToken, parseRsvp, updateRsvp } from '../../../lib/rsvp';

const isToken = (t: unknown): t is string => typeof t === 'string' && /^[a-f0-9]{32}$/.test(t);

// Carga una confirmación para corregirla (el token solo lo tiene quien la envió, o los novios).
export const GET: APIRoute = async ({ url, locals }) => {
  const token = url.searchParams.get('token');
  if (!isToken(token)) return Response.json({ error: 'bad_request' }, { status: 400 });
  const rsvp = await getRsvpByToken(locals.runtime.env.DB, token);
  if (!rsvp) return Response.json({ error: 'not_found' }, { status: 404 });
  return Response.json({ rsvp });
};

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  const env = locals.runtime.env;
  const body = (await request.json().catch(() => null)) as any;
  const input = parseRsvp(body);
  if (!input) return Response.json({ error: 'invalid' }, { status: 400 });

  if (isToken(body.token)) {
    const res = await updateRsvp(env.DB, body.token, input);
    if (res) return Response.json({ ok: true, token: res.token, updated: true });
  }
  // Solo los novios pueden marcar una respuesta como "recibida por teléfono".
  const source = body.source === 'phone' && (await isAdmin(cookies, env)) ? 'phone' : 'web';
  const res = await createRsvp(env.DB, input, source);
  return Response.json({ ok: true, token: res.token, updated: false });
};
