import type { APIRoute } from 'astro';
import { listSongs, isPartyTime } from '../../../lib/music';

export const GET: APIRoute = async ({ locals }) => {
  const songs = await listSongs(locals.runtime.env.DB);
  return Response.json({ party: isPartyTime(), songs });
};
