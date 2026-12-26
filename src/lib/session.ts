import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { SESSION_DAYS, whoIs, type Me } from './auth';
import { getDb } from './db';
import { UserError } from './errors';
import { isAdmin } from './people';

const COOKIE = 'tapa_session';
export const readToken = async () => (await cookies()).get(COOKIE)?.value ?? '';
export const setToken = async (t: string) =>
  (await cookies()).set(COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_DAYS * 86400 });
export const clearToken = async () => (await cookies()).delete(COOKIE);

/** The hosting platform sets these headers. A visitor can fake them only if the app runs without one. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0] ?? 'unknown').trim().slice(0, 60);
}

export const currentUser = cache(async (): Promise<Me | null> => {
  const t = await readToken();
  return t ? whoIs(await getDb(), t) : null;
});
/** Logged in, but perhaps still signing up. */
export async function needLogin(): Promise<Me> {
  return (await currentUser()) ?? redirect('/login');
}
/** Logged in, has a name, and has said where they are this time. */
export async function needMe(): Promise<Me> {
  const me = await needLogin();
  if (!me.name) redirect('/welcome');
  if (!me.locationConfirmed) redirect('/where');
  return me;
}
export async function needAdmin(): Promise<Me> {
  const me = await needMe();
  if (!isAdmin(me.roles)) redirect('/');
  return me;
}

export type Result = { error?: string; ok?: string };
/** Shows people the problems they can fix, and hides everything else. */
export async function attempt(fn: () => Promise<string | void>): Promise<Result> {
  try {
    return { ok: (await fn()) || undefined };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}
