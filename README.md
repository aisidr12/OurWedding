# Lista de bodas

Web de la lista de regalos: los novios añaden regalos (pegando el enlace de cualquier tienda o a mano) y los invitados los reservan para que no se repitan.

- Web pública: `/`
- Panel de los novios: `/admin` (contraseña en `ADMIN_PASSWORD`)
- Música para invitados: `/musica` (`/musica?fiesta=1` para ver el modo fiesta antes del día)
- Cabina del DJ: `/dj?t=DJ_TOKEN` (el enlace aparece en el panel → Música)
- Confirmar asistencia: `/confirmar` (respuestas, alergias y autobús en el panel → Invitados, con descarga a Excel)
- Datos de la boda (nombres, fecha, ubicación, pie de página): `src/config.ts`

Tecnología: Astro 5 + Tailwind 4, Cloudflare Workers y base de datos Cloudflare D1. Coste: 0 € (plan gratuito) + dominio.

## Desarrollo local

```bash
npm install
npm run db:migrate:local   # crea las tablas en la base local
npm run dev                # http://localhost:4321  (contraseña local en .dev.vars)
npm run db:seed:local      # opcional: carga regalos y canciones de ejemplo
npm run db:reset:local     # vacía regalos, reservas y música
```

## Publicar en Cloudflare (una sola vez)

```bash
npx wrangler login
npx wrangler d1 create boda-db            # copia el database_id que devuelve en wrangler.jsonc
npm run db:migrate:remote
npx wrangler secret put ADMIN_PASSWORD     # elige una contraseña segura
npx wrangler secret put DJ_TOKEN           # una clave larga para el enlace privado del DJ
npm run deploy
```

Para usar un dominio propio: Cloudflare → Workers → boda → Settings → Domains & Routes.
