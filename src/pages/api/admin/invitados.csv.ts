import type { APIRoute } from 'astro';
import { isAdmin } from '../../../lib/auth';
import { listRsvps } from '../../../lib/rsvp';

// Una fila por persona; separado por ";" con BOM para que Excel en español lo abra bien.
export const GET: APIRoute = async ({ locals, cookies }) => {
  const env = locals.runtime.env;
  if (!(await isAdmin(cookies, env))) return new Response('No autorizado', { status: 401 });
  const rsvps = await listRsvps(env.DB);
  const cell = (v: unknown) => {
    let s = String(v ?? '').replace(/\r?\n/g, ' ');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // evita que Excel lo trate como fórmula
    return /[";]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows: unknown[][] = [['Grupo', 'Nombre', 'Asiste', 'Niño', 'Alergias / dieta', 'Otra', 'Bus ida', 'Bus vuelta', 'Comentario', 'Origen', 'Actualizado']];
  rsvps
    .slice()
    .reverse()
    .forEach((r, gi) => {
      for (const g of r.guests) {
        rows.push([
          gi + 1,
          g.name,
          r.attending ? 'Sí' : 'No',
          g.is_child ? 'Sí' : '',
          g.diet?.split(',').join(', ') ?? '',
          g.diet_other ?? '',
          r.attending && r.bus_out ? 'Sí' : '',
          r.attending && r.bus_back ? 'Sí' : '',
          r.comment ?? '',
          r.source === 'phone' ? 'Teléfono' : 'Web',
          new Date(r.updated_at.replace(' ', 'T') + 'Z').toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' }),
        ]);
      }
    });
  const csv = '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="invitados-boda.csv"',
    },
  });
};
