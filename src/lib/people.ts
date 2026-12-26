import type { Db } from './db';
import { inKenya } from './areas';
import { UserError } from './errors';

const text = (v: unknown, what: string, min: number, max: number) => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  if (s.length < min) throw new UserError(`${what} is missing`);
  if (s.length > max) throw new UserError(`${what} is too long`);
  return s;
};
const isId = (v: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);

export interface Address { id: string; label: string; area: string; landmark: string; lat: number | null; lng: number | null; is_default: boolean }
export interface AddressInput { label?: unknown; area?: unknown; landmark?: unknown; lat?: unknown; lng?: unknown }

function cleanAddress(a: AddressInput) {
  const lat = a.lat ? Number(a.lat) : NaN, lng = a.lng ? Number(a.lng) : NaN, ok = inKenya(lat, lng);
  return [text(a.label || 'Home', 'The name of this place', 1, 30), text(a.area, 'Your area', 2, 60), text(a.landmark, 'A landmark', 3, 120), ok ? lat : null, ok ? lng : null];
}

export const addresses = (db: Db, userId: string) =>
  db.query<Address>('select id, label, area, landmark, lat, lng, is_default from addresses where user_id = $1 order by is_default desc, created_at', [userId]);

/** Adds a place. It becomes the one in use straight away. */
export async function addAddress(db: Db, userId: string, a: AddressInput) {
  const v = cleanAddress(a);
  await db.tx(async (t) => {
    await t.query('select id from users where id = $1 for update', [userId]);
    const [{ n }] = await t.query<{ n: number }>('select count(*)::int as n from addresses where user_id = $1', [userId]);
    if (n >= 10) throw new UserError('You can save 10 places. Remove one first.');
    await t.query('update addresses set is_default = false where user_id = $1', [userId]);
    await t.query('insert into addresses (user_id, label, area, landmark, lat, lng, is_default) values ($1, $2, $3, $4, $5, $6, true)', [userId, ...v]);
    if (v[3] !== null) await t.query('update users set location_consent_at = coalesce(location_consent_at, now()) where id = $1', [userId]);
  });
}

export async function chooseAddress(db: Db, userId: string, id: string) {
  if (!isId(id)) throw new UserError('That place was not found');
  await db.tx(async (t) => {
    await t.query('select id from users where id = $1 for update', [userId]);
    await t.query('update addresses set is_default = false where user_id = $1', [userId]);
    if (!(await t.query('update addresses set is_default = true where id = $1 and user_id = $2 returning id', [id, userId])).length) throw new UserError('That place was not found');
  });
}

export async function removeAddress(db: Db, userId: string, id: string) {
  if (!isId(id)) throw new UserError('That place was not found');
  await db.tx(async (t) => {
    await t.query('select id from users where id = $1 for update', [userId]);
    const all = await addresses(t, userId), hit = all.find((x) => x.id === id);
    if (!hit) throw new UserError('That place was not found');
    if (all.length === 1) throw new UserError('Add another place before removing this one');
    await t.query('delete from addresses where id = $1', [id]);
    if (hit.is_default) await t.query('update addresses set is_default = true where id = $1', [all.find((x) => x.id !== id)!.id]);
  });
}

export async function finishSignup(db: Db, userId: string, name: unknown, a: AddressInput) {
  const n = text(name, 'Your name', 2, 60);
  cleanAddress(a);
  await db.tx(async (t) => {
    // A double tap must not save the place twice.
    if ((await t.query('update users set name = $2 where id = $1 and name is null returning id', [userId, n])).length) await addAddress(t, userId, a);
  });
}
export const rename = (db: Db, userId: string, name: unknown) => db.query('update users set name = $2 where id = $1', [userId, text(name, 'Your name', 2, 60)]);

// ----- Roles -----
export const ROLES = {
  seller: ['Seller', 'Sell your products in the TAPA shop', 'Shop name and what you sell'],
  rider: ['Rider', 'Carry passengers, parcels and orders', 'Your bike and plate number'],
  bar: ['Bar, lounge or restaurant', 'Order drinks and restock', 'Business name and area'],
  distributor: ['Distributor', 'Supply bars with drinks', 'Company name and what you supply'],
  influencer: ['Influencer or agent', 'Earn commission when you bring a sale', 'Your social pages, or how you sell'],
} as const;
export type Role = keyof typeof ROLES;
export const DESKS = { admin_safety: 'Safety desk', admin_shop: 'Shop desk', admin_money: 'Money desk' } as const;
export const roleName = (r: string) => (r in ROLES ? ROLES[r as Role][0] : r === 'admin_owner' ? 'Owner' : DESKS[r as keyof typeof DESKS] ?? r);
const isRole = (r: string): r is Role => Object.hasOwn(ROLES, r);

export const isAdmin = (roles: string[]) => roles.some((r) => r.startsWith('admin_'));
/** Which applications this admin may decide: riders are a safety matter, the rest belong to the shop desk. */
export const decides = (roles: string[]): Role[] =>
  (Object.keys(ROLES) as Role[]).filter((r) => roles.includes('admin_owner') || roles.includes(r === 'rider' ? 'admin_safety' : 'admin_shop'));

export interface Application { role: string; status: string; note: string }
export const myRoles = (db: Db, userId: string) => db.query<Application>("select role, status, note from user_roles where user_id = $1 and role not like 'admin%'", [userId]);

export async function applyFor(db: Db, userId: string, role: string, note: unknown) {
  if (!isRole(role)) throw new UserError('Choose what you want to be');
  const n = text(note, 'A short description', 3, 200);
  const ok = await db.query(
    `insert into user_roles (user_id, role, note) values ($1, $2, $3)
     on conflict (user_id, role) do update set note = excluded.note, status = 'pending', decided_by = null, decided_at = null, created_at = now()
       where user_roles.status <> 'approved' returning role`, [userId, role, n]);
  if (!ok.length) throw new UserError('You already have this');
}

// ----- Admin -----
export interface Actor { id: string; name: string | null; roles: string[] }
const note = (t: Db, by: Actor, action: string) => t.query('insert into audit_log (actor_id, actor_name, action) values ($1, $2, $3)', [by.id, by.name ?? 'No name', action]);
const mustOwn = (by: Actor) => { if (!by.roles.includes('admin_owner')) throw new UserError('Only the owner can do that'); };

export const waiting = (db: Db, by: Actor) =>
  db.query<{ user_id: string; name: string; phone: string; role: Role; note: string; area: string | null }>(
    `select r.user_id, u.name, u.phone, r.role, r.note, a.area from user_roles r join users u on u.id = r.user_id
       left join addresses a on a.user_id = u.id and a.is_default
      where r.status = 'pending' and r.role = any($1) and u.name is not null order by r.created_at limit 100`, [decides(by.roles)]);

export async function decide(db: Db, by: Actor, userId: string, role: string, yes: boolean) {
  if (!isRole(role) || !decides(by.roles).includes(role)) throw new UserError('That is not your desk');
  if (!isId(userId)) throw new UserError('Not found');
  if (userId === by.id && !by.roles.includes('admin_owner')) throw new UserError('Someone else must decide on your own request');
  await db.tx(async (t) => {
    const [r] = await t.query(`update user_roles set status = $3, decided_by = $4, decided_at = now() where user_id = $1 and role = $2 and status = 'pending' returning role`, [userId, role, yes ? 'approved' : 'rejected', by.id]);
    if (!r) throw new UserError('Someone already decided this one');
    const [u] = await t.query<{ name: string }>('select name from users where id = $1', [userId]);
    await note(t, by, `${yes ? 'Approved' : 'Refused'} ${u.name} as ${ROLES[role][0]}`);
  });
}

/** Counts only. Exact addresses stay out of this page on purpose. */
export const byArea = (db: Db) =>
  db.query<{ area: string; people: number; sellers: number; riders: number; bars: number }>(
    `select min(a.area) as area, count(*)::int as people,
            count(*) filter (where exists (select 1 from user_roles r where r.user_id = a.user_id and r.role = 'seller' and r.status = 'approved'))::int as sellers,
            count(*) filter (where exists (select 1 from user_roles r where r.user_id = a.user_id and r.role = 'rider' and r.status = 'approved'))::int as riders,
            count(*) filter (where exists (select 1 from user_roles r where r.user_id = a.user_id and r.role = 'bar' and r.status = 'approved'))::int as bars
       from addresses a where a.is_default group by lower(a.area) order by 2 desc, 1 limit 200`);

export const staff = (db: Db) =>
  db.query<{ user_id: string; name: string | null; phone: string; role: string }>("select r.user_id, u.name, u.phone, r.role from user_roles r join users u on u.id = r.user_id where r.role like 'admin%' and r.status = 'approved' order by r.created_at");
export async function addStaff(db: Db, by: Actor, phone: string, desk: string) {
  mustOwn(by);
  if (!Object.hasOwn(DESKS, desk)) throw new UserError('Choose a desk');
  await db.tx(async (t) => {
    const [u] = await t.query<{ id: string; name: string | null }>('select id, name from users where phone = $1', [phone]);
    if (!u?.name) throw new UserError('They need to join TAPA with that number first');
    await t.query(`insert into user_roles (user_id, role, status, decided_by, decided_at) values ($1, $2, 'approved', $3, now()) on conflict (user_id, role) do nothing`, [u.id, desk, by.id]);
    await note(t, by, `Gave ${u.name} the ${roleName(desk)}`);
  });
}
export async function removeStaff(db: Db, by: Actor, userId: string, desk: string) {
  mustOwn(by);
  if (!Object.hasOwn(DESKS, desk) || !isId(userId)) throw new UserError('That login cannot be removed here');
  await db.tx(async (t) => {
    const [u] = await t.query<{ name: string }>('delete from user_roles r using users u where u.id = r.user_id and r.user_id = $1 and r.role = $2 returning u.name', [userId, desk]);
    if (u) await note(t, by, `Removed ${u.name} from the ${roleName(desk)}`);
  });
}
export const audit = (db: Db) => db.query<{ id: string; actor_name: string; action: string; created_at: Date }>('select id, actor_name, action, created_at from audit_log order by id desc limit 50');

/** Removes the person and everything linked to them. The audit log keeps only what staff did. */
export async function deleteAccount(db: Db, userId: string) {
  await db.tx(async (t) => {
    const [o] = await t.query("select 1 as x from user_roles where user_id = $1 and role = 'admin_owner' and status = 'approved'", [userId]);
    if (o) throw new UserError('The owner account cannot be deleted here');
    const [u] = await t.query<{ phone: string }>('delete from users where id = $1 returning phone', [userId]);
    if (u) await t.query('delete from login_codes where phone = $1 and used_at is not null', [u.phone]);
  });
}
