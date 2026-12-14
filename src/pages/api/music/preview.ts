import type { APIRoute } from 'astro';
import { previewLink } from '../../../lib/music';

export const GET: APIRoute = async ({ url }) => {
  const link = (url.searchParams.get('url') ?? '').trim();
  if (!/^https?:\/\//i.test(link)) return Response.json({ error: 'invalid_url' }, { status: 400 });
  return Response.json(await previewLink(link));
};
