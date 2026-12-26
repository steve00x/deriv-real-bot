// Applies new files from migrations/ in order, each once, each in its own transaction.
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL first. Locally you do not need this: the dev database updates itself.');
  process.exit(1);
}
const dir = new URL('../migrations/', import.meta.url);
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query('select pg_advisory_lock(727001)');
  await db.query('create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())');
  await db.query('alter table migrations enable row level security');
  const done = new Set((await db.query('select name from migrations')).rows.map((r) => r.name));
  for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    await db.query('begin');
    try {
      await db.query(await readFile(new URL(name, dir), 'utf8'));
      await db.query('insert into migrations (name) values ($1)', [name]);
      await db.query('commit');
      console.log('Applied', name);
    } catch (e) {
      await db.query('rollback');
      throw e;
    }
  }
  console.log('Database is up to date.');
} finally {
  await db.end();
}
