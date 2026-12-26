'use server';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import * as auth from '@/lib/auth';
import { getDb } from '@/lib/db';
import { UserError } from '@/lib/errors';
import * as people from '@/lib/people';
import { cleanPhone } from '@/lib/phone';
import { attempt, clearToken, clientIp, needAdmin, needLogin, needMe, readToken, setToken, type Result } from '@/lib/session';
import { smsReady } from '@/lib/sms';

const s = (f: FormData, k: string) => String(f.get(k) ?? '');
const place = (f: FormData) => ({ label: s(f, 'label'), area: s(f, 'area'), landmark: s(f, 'landmark'), lat: s(f, 'lat'), lng: s(f, 'lng') });

export type LoginState = Result & { phone?: string; devCode?: string };
export async function sendCode(_: LoginState, f: FormData): Promise<LoginState> {
  let out: LoginState = {};
  const r = await attempt(async () => {
    const { phone, code } = await auth.requestCode(await getDb(), s(f, 'phone'), await clientIp());
    out = { phone, devCode: process.env.NODE_ENV !== 'production' && !smsReady() ? code : undefined };
  });
  return r.error ? { error: r.error, phone: s(f, 'again') || undefined } : out;
}
export async function logIn(_: Result, f: FormData): Promise<Result> {
  const r = await attempt(async () => { await setToken((await auth.verifyCode(await getDb(), s(f, 'phone'), s(f, 'code'))).token); });
  if (r.error) return r;
  redirect('/');
}
export async function logOut() {
  await auth.endSession(await getDb(), await readToken());
  await clearToken();
  redirect('/login');
}

export async function signUp(_: Result, f: FormData): Promise<Result> {
  const me = await needLogin();
  const r = await attempt(async () => {
    await people.finishSignup(await getDb(), me.id, s(f, 'name'), place(f));
    await auth.confirmLocation(await getDb(), await readToken());
  });
  if (r.error) return r;
  redirect('/');
}
/** "Still here?" after a later login: keep the place, or switch to another saved one. */
export async function stillHere(_: Result, f: FormData): Promise<Result> {
  const me = await needLogin();
  const r = await attempt(async () => {
    await people.chooseAddress(await getDb(), me.id, s(f, 'id'));
    await auth.confirmLocation(await getDb(), await readToken());
  });
  if (r.error) return r;
  redirect('/');
}
export async function newPlace(_: Result, f: FormData): Promise<Result> {
  const me = await needLogin();
  const r = await attempt(async () => {
    if (!me.name) throw new UserError('Finish signing up first');
    await people.addAddress(await getDb(), me.id, place(f));
    await auth.confirmLocation(await getDb(), await readToken());
    return 'Saved. TAPA uses this place now.';
  });
  if (!r.error && !me.locationConfirmed) redirect('/');
  if (!r.error) refresh();
  return r;
}

/** Runs a change for someone who is fully signed in, then shows the new state. */
async function change(fn: (me: auth.Me, db: Awaited<ReturnType<typeof getDb>>) => Promise<string | void>): Promise<Result> {
  const me = await needMe();
  const r = await attempt(async () => fn(me, await getDb()));
  refresh();
  return r;
}
export const usePlace = async (_: Result, f: FormData) => change(async (me, db) => people.chooseAddress(db, me.id, s(f, 'id')));
export const dropPlace = async (_: Result, f: FormData) => change(async (me, db) => people.removeAddress(db, me.id, s(f, 'id')));
export const changeName = async (_: Result, f: FormData) => change(async (me, db) => { await people.rename(db, me.id, s(f, 'name')); return 'Name saved'; });
export const apply = async (_: Result, f: FormData) => change(async (me, db) => { await people.applyFor(db, me.id, s(f, 'role'), s(f, 'note')); return 'Sent. TAPA will check it.'; });

export async function deleteMe(_: Result, f: FormData): Promise<Result> {
  const me = await needMe();
  const r = await attempt(async () => {
    if (s(f, 'sure').trim().toUpperCase() !== 'DELETE') throw new UserError('Type DELETE to confirm');
    await people.deleteAccount(await getDb(), me.id);
    await clearToken();
  });
  if (r.error) return r;
  redirect('/login');
}

// Each function below checks the desk again in people.ts. A hidden button is not protection.
const adminChange = async (fn: (me: auth.Me, db: Awaited<ReturnType<typeof getDb>>) => Promise<string | void>) => {
  await needAdmin();
  return change(fn);
};
export const decide = async (_: Result, f: FormData) => adminChange((me, db) => people.decide(db, me, s(f, 'user'), s(f, 'role'), s(f, 'yes') === '1'));
export const addStaff = async (_: Result, f: FormData) => adminChange(async (me, db) => { await people.addStaff(db, me, cleanPhone(s(f, 'phone')), s(f, 'desk')); return 'Added'; });
export const removeStaff = async (_: Result, f: FormData) => adminChange((me, db) => people.removeStaff(db, me, s(f, 'user'), s(f, 'desk')));
