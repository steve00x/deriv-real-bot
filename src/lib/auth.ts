import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import type { Db } from './db';
import { UserError } from './errors';
import { cleanPhone } from './phone';
import { sendSms } from './sms';

const CODE_MINUTES = 5, TRIES = 5, PER_PHONE_HOUR = 5, PER_IP_HOUR = 30, ALL_PER_HOUR = 1000;
export const SESSION_DAYS = 60;

function secret(): string {
  const s = process.env.AUTH_SECRET ?? '';
  if (s.length >= 32) return s;
  if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET must have at least 32 characters');
  return 'development-only-secret-do-not-use-online';
}
const hashCode = (phone: string, code: string) => createHmac('sha256', secret()).update(`${phone}:${code}`).digest('hex');
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

/** Sends a 6-digit code. Limits: one a minute and five an hour per number, plus caps per network and overall. */
export async function requestCode(db: Db, rawPhone: string, ip: string, send = sendSms): Promise<{ phone: string; code: string }> {
  const phone = cleanPhone(rawPhone);
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const id = await db.tx(async (t) => {
    await t.query('select pg_advisory_xact_lock(727002)');
    const [n] = await t.query<{ minute: number; phone: number; ip: number; all: number }>(
      `select count(*) filter (where phone = $1 and created_at > now() - interval '1 minute')::int as minute,
              count(*) filter (where phone = $1)::int as phone, count(*) filter (where ip = $2)::int as ip, count(*)::int as all
         from login_codes where created_at > now() - interval '1 hour'`, [phone, ip]);
    if (n.minute) throw new UserError('Wait one minute before asking for another code');
    if (n.phone >= PER_PHONE_HOUR || n.ip >= PER_IP_HOUR) throw new UserError('Too many codes. Try again in an hour.');
    if (n.all >= ALL_PER_HOUR) throw new UserError('We are very busy. Try again in a few minutes.');
    await t.query("delete from login_codes where created_at < now() - interval '1 day'");
    const [row] = await t.query<{ id: string }>(
      `insert into login_codes (phone, code_hash, ip, expires_at) values ($1, $2, $3, now() + make_interval(mins => $4)) returning id`,
      [phone, hashCode(phone, code), ip, CODE_MINUTES]);
    return row.id;
  });
  try {
    await send(phone, `${code} is your TAPA code. It works for ${CODE_MINUTES} minutes. Never share it, not even with TAPA.`);
  } catch (e) {
    console.error(e);
    await db.query('delete from login_codes where id = $1', [id]);
    throw new UserError('We could not send the SMS. Try again shortly.');
  }
  return { phone, code };
}

/** Checks the newest code and logs the person in, creating their account the first time. */
export async function verifyCode(db: Db, rawPhone: string, code: string): Promise<{ token: string; userId: string; isNew: boolean }> {
  const phone = cleanPhone(rawPhone);
  // The try is counted before comparing, so parallel guesses cannot get past the limit.
  const [row] = await db.query<{ id: string; code_hash: string }>(
    `update login_codes set attempts = attempts + 1
      where id = (select id from login_codes where phone = $1 order by created_at desc limit 1)
        and used_at is null and expires_at > now() and attempts < $2 returning id, code_hash`, [phone, TRIES]);
  if (!row) throw new UserError('That code has expired. Ask for a new one.');
  if (!timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(hashCode(phone, code.replace(/\s/g, ''))))) throw new UserError('That code is not right');
  return db.tx(async (t) => {
    const used = await t.query('update login_codes set used_at = now() where id = $1 and used_at is null returning id', [row.id]);
    if (!used.length) throw new UserError('That code was already used. Ask for a new one.');
    const [u] = await t.query<{ id: string; name: string | null; status: string }>(
      'insert into users (phone) values ($1) on conflict (phone) do update set phone = excluded.phone returning id, name, status', [phone]);
    if (u.status !== 'active') throw new UserError('This account is paused. Contact TAPA support.');
    const owners = (process.env.OWNER_PHONES ?? '').split(',').filter((x) => x.trim()).map(cleanPhone);
    if (owners.includes(phone))
      await t.query(`insert into user_roles (user_id, role, status, decided_at) values ($1, 'admin_owner', 'approved', now())
                     on conflict (user_id, role) do update set status = 'approved'`, [u.id]);
    const token = randomBytes(32).toString('base64url');
    await t.query('delete from sessions where expires_at < now()');
    await t.query('insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))', [hashToken(token), u.id, SESSION_DAYS]);
    return { token, userId: u.id, isNew: !u.name };
  });
}

export interface Me { id: string; phone: string; name: string | null; locationConfirmed: boolean; roles: string[] }
export async function whoIs(db: Db, token: string): Promise<Me | null> {
  const [r] = await db.query<Me>(
    `select u.id, u.phone, u.name, s.location_confirmed as "locationConfirmed",
            coalesce((select array_agg(role order by role) from user_roles where user_id = u.id and status = 'approved'), '{}') as roles
       from sessions s join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now() and u.status = 'active'`, [hashToken(token)]);
  return r ?? null;
}
export const endSession = (db: Db, token: string) => db.query('delete from sessions where token_hash = $1', [hashToken(token)]);
export const confirmLocation = (db: Db, token: string) => db.query('update sessions set location_confirmed = true where token_hash = $1', [hashToken(token)]);
