import type { APIRoute } from 'astro';
import { listSongsPage, isPartyTime, PAGE_FIRST } from '../../../lib/music';

// ?status=pending|played  ?q=texto  ?limit=30  ?offset=0
export const GET: APIRoute = async ({ url, locals }) => {
  const p = url.searchParams;
  const status = p.get('status') === 'played' ? 'played' : 'pending';
  const limit = Math.max(1, Math.min(100, Number(p.get('limit')) || PAGE_FIRST));
  const offset = Math.max(0, Number(p.get('offset')) || 0);
  const page = await listSongsPage(locals.runtime.env.DB, { status, q: p.get('q')?.slice(0, 80), limit, offset });
  return Response.json({ party: isPartyTime(), ...page });
};
