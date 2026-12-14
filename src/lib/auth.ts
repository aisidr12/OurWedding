import type { AstroCookies } from 'astro';

const COOKIE = 'boda_admin';

async function token(password: string): Promise<string> {
  const data = new TextEncoder().encode(`boda-admin:${password}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function isAdmin(cookies: AstroCookies, env: Env): Promise<boolean> {
  const value = cookies.get(COOKIE)?.value;
  if (!value || !env.ADMIN_PASSWORD) return false;
  return value === (await token(env.ADMIN_PASSWORD));
}

export async function login(cookies: AstroCookies, env: Env, password: string, secure: boolean): Promise<boolean> {
  if (!env.ADMIN_PASSWORD || password !== env.ADMIN_PASSWORD) return false;
  cookies.set(COOKIE, await token(env.ADMIN_PASSWORD), {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return true;
}

export function logout(cookies: AstroCookies) {
  cookies.delete(COOKIE, { path: '/' });
}
