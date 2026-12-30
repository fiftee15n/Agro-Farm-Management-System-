import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}
export interface Db extends Queryable {
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  /** Runs a file that may hold many statements. */
  script(sql: string): Promise<void>;
  close(): Promise<void>;
}

/** Real PostgreSQL when a URL is given, otherwise an embedded one kept in `dataDir`. */
export async function openDb(opts: { url?: string; dataDir?: string }): Promise<Db> {
  const db = opts.url ? postgres(opts.url) : await embedded(opts.dataDir);
  await migrate(db);
  return db;
}

async function embedded(dataDir?: string): Promise<Db> {
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create(dataDir);
  return {
    query: (sql, params) => lite.query(sql, params as unknown[]) as never,
    tx: (fn) => lite.transaction((t) => fn(t as unknown as Queryable)) as never,
    script: async (sql) => void (await lite.exec(sql)),
    close: () => lite.close(),
  };
}

function postgres(url: string): Db {
  const pool = new pg.Pool({ connectionString: url });
  return {
    query: (sql, params) => pool.query(sql, params) as never,
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn(client as unknown as Queryable);
        await client.query('COMMIT');
        return out;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    },
    script: async (sql) => void (await pool.query(sql)),
    close: () => pool.end(),
  };
}

async function migrate(db: Db) {
  await db.script('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)');
  const done = new Set((await db.query<{ name: string }>('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
  const dir = new URL('../migrations/', import.meta.url);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(file)) continue;
    const sql = readFileSync(new URL(file, dir), 'utf8');
    await db.script(`BEGIN;\n${sql}\nINSERT INTO schema_migrations VALUES ('${file}');\nCOMMIT;`);
  }
}
