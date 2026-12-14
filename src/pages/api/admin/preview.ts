import type { APIRoute } from 'astro';
import { isAdmin } from '../../../lib/auth';
import { previewProduct } from '../../../lib/scrape';

export const GET: APIRoute = async ({ url, cookies, locals }) => {
  if (!(await isAdmin(cookies, locals.runtime.env))) return new Response('No autorizado', { status: 401 });
  const target = url.searchParams.get('url') ?? '';
  if (!/^https?:\/\//i.test(target)) return Response.json({ error: 'Enlace no válido' }, { status: 400 });
  return Response.json(await previewProduct(target));
};
