import { beforeEach, expect, test, vi } from 'vitest';
import { nearestArea } from '@/lib/areas';
import { confirmLocation, endSession, requestCode, verifyCode, whoIs } from '@/lib/auth';
import { openLocal, type Db } from '@/lib/db';
import * as P from '@/lib/people';
import { cleanPhone, showPhone } from '@/lib/phone';

let db: Db;
beforeEach(async () => { db = await openLocal(); vi.unstubAllEnvs(); }, 30000);
const quiet = async () => {};
const home = { label: 'Home', area: 'Kilimani', landmark: 'Blue gate' };
async function join(phone: string, name = 'Amani Test') {
  const { code } = await requestCode(db, phone, phone, quiet);
  const s = await verifyCode(db, phone, code);
  await P.finishSignup(db, s.userId, name, home);
  return s;
}
const actor = async (token: string) => (await whoIs(db, token))!;

test('phone numbers', () => {
  for (const x of ['0712345678', '712 345 678', '+254712345678', '254-712-345-678']) expect(cleanPhone(x)).toBe('+254712345678');
  expect(cleanPhone('0110123456')).toBe('+254110123456');
  for (const x of ['', '12345', '0812345678', '07123456789', '+1712345678']) expect(() => cleanPhone(x)).toThrow('Kenyan');
  expect(showPhone('+254712345678')).toBe('0712 345 678');
});
test('nearest area', () => {
  expect(nearestArea(-1.2895, 36.787)).toBe('Kilimani');
  expect(nearestArea(-4.04, 39.66)).toBe('');
});
test('log in, log out, and only a hash is stored', async () => {
  const s = await join('0712345678');
  expect(await whoIs(db, s.token)).toMatchObject({ name: 'Amani Test', phone: '+254712345678', roles: [], locationConfirmed: false });
  await confirmLocation(db, s.token);
  expect((await whoIs(db, s.token))!.locationConfirmed).toBe(true);
  expect(JSON.stringify(await db.query('select * from sessions'))).not.toContain(s.token);
  await endSession(db, s.token);
  expect(await whoIs(db, s.token)).toBeNull();
});
test('a code works once, expires, and allows five tries', async () => {
  const a = await requestCode(db, '0712345678', 'ip', quiet);
  await verifyCode(db, a.phone, a.code);
  await expect(verifyCode(db, a.phone, a.code)).rejects.toThrow('expired');
  const b = await requestCode(db, '0722345678', 'ip', quiet);
  await db.query("update login_codes set expires_at = now() - interval '1 second' where phone = $1", [b.phone]);
  await expect(verifyCode(db, b.phone, b.code)).rejects.toThrow('expired');
  const c = await requestCode(db, '0733345678', 'ip', quiet);
  const wrong = c.code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) await expect(verifyCode(db, c.phone, wrong)).rejects.toThrow('not right');
  await expect(verifyCode(db, c.phone, c.code)).rejects.toThrow('expired');
});
test('SMS limits, and a failed SMS does not count', async () => {
  await expect(requestCode(db, '0712345678', 'ip', async () => { throw new Error('down'); })).rejects.toThrow('could not send');
  await requestCode(db, '0712345678', 'ip', quiet);
  await expect(requestCode(db, '0712345678', 'ip', quiet)).rejects.toThrow('one minute');
  for (let i = 0; i < 4; i++) { await db.query("update login_codes set created_at = created_at - interval '2 minutes'"); await requestCode(db, '0712345678', 'ip', quiet); }
  await db.query("update login_codes set created_at = created_at - interval '2 minutes'");
  await expect(requestCode(db, '0712345678', 'ip', quiet)).rejects.toThrow('Too many');
  for (let i = 0; i < 25; i++) await requestCode(db, `07100000${10 + i}`, 'ip', quiet);
  await expect(requestCode(db, '0799999999', 'ip', quiet)).rejects.toThrow('Too many');
});
test('a paused person cannot log in or stay in', async () => {
  const s = await join('0712345678');
  await db.query("update users set status = 'suspended'");
  expect(await whoIs(db, s.token)).toBeNull();
  await db.query("update login_codes set created_at = created_at - interval '2 minutes'");
  const { code } = await requestCode(db, '0712345678', 'ip', quiet);
  await expect(verifyCode(db, '0712345678', code)).rejects.toThrow('paused');
});
test('places: one in use, never someone else’s', async () => {
  const a = await join('0712345678'), b = await join('0722345678');
  await P.finishSignup(db, a.userId, 'Again', home);
  await P.addAddress(db, a.userId, { label: 'Work', area: 'Westlands', landmark: 'Mall', lat: '-1.26', lng: '36.81' });
  const l = await P.addresses(db, a.userId);
  expect(l.map((x) => [x.label, x.is_default, x.lat])).toEqual([['Work', true, -1.26], ['Home', false, null]]);
  await expect(P.chooseAddress(db, b.userId, l[0].id)).rejects.toThrow('not found');
  await expect(P.removeAddress(db, b.userId, l[0].id)).rejects.toThrow('not found');
  await P.removeAddress(db, a.userId, l[0].id);
  expect((await P.addresses(db, a.userId))[0]).toMatchObject({ label: 'Home', is_default: true });
  await expect(P.removeAddress(db, a.userId, l[1].id)).rejects.toThrow('another place');
  await expect(P.addAddress(db, a.userId, { area: 'X', landmark: '' })).rejects.toThrow('missing');
  await P.addAddress(db, a.userId, { ...home, lat: '51.5', lng: '0.1' });
  expect((await P.addresses(db, a.userId))[0].lat).toBeNull();
});
test('roles: apply, decide by the right desk, no way to make yourself admin', async () => {
  vi.stubEnv('OWNER_PHONES', '0700000001');
  const own = await join('0700000001', 'Owner'), saf = await join('0700000002', 'Safety'), shop = await join('0700000003', 'Shop'), u = await join('0712345678');
  await expect(P.applyFor(db, u.userId, 'admin_owner', 'please')).rejects.toThrow('Choose');
  await expect(P.applyFor(db, u.userId, 'toString', 'please')).rejects.toThrow('Choose');
  const O = await actor(own.token);
  expect(O.roles).toEqual(['admin_owner']);
  await P.addStaff(db, O, '+254700000002', 'admin_safety');
  await P.addStaff(db, O, '+254700000003', 'admin_shop');
  await expect(P.addStaff(db, O, '+254700000003', 'admin_owner')).rejects.toThrow('desk');
  const S = await actor(saf.token), H = await actor(shop.token), U = await actor(u.token);
  await expect(P.addStaff(db, S, '+254712345678', 'admin_shop')).rejects.toThrow('owner');
  await P.applyFor(db, u.userId, 'rider', 'KMFB 482K');
  await P.applyFor(db, u.userId, 'influencer', '@amani');
  expect((await P.waiting(db, S)).map((x) => x.role)).toEqual(['rider']);
  expect((await P.waiting(db, H)).map((x) => x.role)).toEqual(['influencer']);
  expect(await P.waiting(db, U)).toEqual([]);
  for (const who of [H, U]) await expect(P.decide(db, who, u.userId, 'rider', true)).rejects.toThrow('desk');
  await P.decide(db, S, u.userId, 'rider', true);
  await expect(P.decide(db, S, u.userId, 'rider', false)).rejects.toThrow('already');
  await P.decide(db, H, u.userId, 'influencer', false);
  expect((await actor(u.token)).roles).toEqual(['rider']);
  await expect(P.applyFor(db, u.userId, 'rider', 'new plate')).rejects.toThrow('already');
  await P.applyFor(db, u.userId, 'influencer', '@amani, 12k followers');
  await P.applyFor(db, saf.userId, 'rider', 'my own bike');
  await expect(P.decide(db, S, saf.userId, 'rider', true)).rejects.toThrow('Someone else');
  expect((await P.audit(db)).map((x) => `${x.actor_name}: ${x.action}`)).toContain('Safety: Approved Amani Test as Rider');
  await P.removeStaff(db, O, saf.userId, 'admin_safety');
  expect((await actor(saf.token)).roles).toEqual([]);
  expect(await P.byArea(db)).toEqual([{ area: 'Kilimani', people: 4, sellers: 0, riders: 1, bars: 0 }]);
});
test('deleting an account removes everything about it', async () => {
  const s = await join('0712345678');
  await P.deleteAccount(db, s.userId);
  expect(await whoIs(db, s.token)).toBeNull();
  for (const t of ['users', 'addresses', 'sessions', 'user_roles', 'login_codes']) expect(await db.query(`select * from ${t}`)).toEqual([]);
});
