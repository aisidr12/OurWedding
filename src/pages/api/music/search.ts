import type { APIRoute } from 'astro';
import { searchItunes } from '../../../lib/music';

export const GET: APIRoute = async ({ url }) => {
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
  if (q.length < 2) return Response.json({ results: [] });
  try {
    return Response.json({ results: await searchItunes(q) });
  } catch {
    // Si iTunes falla o limita, el invitado puede pegar un enlace o escribirla a mano
    return Response.json({ results: [], error: 'search_unavailable' });
  }
};
