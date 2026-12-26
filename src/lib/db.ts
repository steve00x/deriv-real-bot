import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export type Row = Record<string, unknown>;
export interface Db {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Runs everything inside one transaction. Any error undoes all of it. */
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

async function openPostgres(url: string): Promise<Db> {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url, max: 5 });
  pool.on('error', (e) => console.error('Database connection lost', e.message));
  type Q = { query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }> };
  const wrap = (q: Q, tx: Db['tx']): Db => ({ query: async (s, p) => (await q.query(s, p)).rows as never, tx });
  return wrap(pool, async (fn) => {
    const c = await pool.connect();
    let broken: Error | undefined;
    try {
      await c.query('begin');
      const inner: Db = wrap(c, (f) => f(inner));
      const out = await fn(inner);
      await c.query('commit');
      return out;
    } catch (e) {
      await c.query('rollback').catch((x: Error) => (broken = x));
      throw e;
    } finally {
      c.release(broken);
    }
  });
}

/** A small Postgres that lives in a folder (or in memory). For development and tests only. */
export async function openLocal(folder?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const lite = new PGlite(folder);
  await lite.exec('create table if not exists migrations (name text primary key)');
  const dir = path.join(process.cwd(), 'migrations');
  const done = new Set((await lite.query<{ name: string }>('select name from migrations')).rows.map((r) => r.name));
  for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    const sql = await readFile(path.join(dir, name), 'utf8');
    await lite.transaction(async (t) => {
      await t.exec(sql);
      await t.query('insert into migrations (name) values ($1)', [name]);
    });
  }
  return {
    query: async (s, p) => (await lite.query(s, p)).rows as never,
    tx: (fn) =>
      lite.transaction((t) => {
        const inner: Db = { query: async (s, p) => (await t.query(s, p)).rows as never, tx: (f) => f(inner) };
        return fn(inner);
      }) as never,
  };
}

const g = globalThis as { tapaDb?: Promise<Db> };
export function getDb(): Promise<Db> {
  if (!g.tapaDb) {
    const url = process.env.DATABASE_URL;
    if (!url && process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is not set');
    g.tapaDb = url ? openPostgres(url) : openLocal(path.join(process.cwd(), '.data'));
    g.tapaDb.catch(() => (g.tapaDb = undefined));
  }
  return g.tapaDb;
}
