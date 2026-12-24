import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { mkdirSync } from 'node:fs';

type Row = Record<string, unknown>;
type Client = {
  query: (sql: string, values?: unknown[]) => Promise<{ rows: Row[] }>;
  script: (sql: string) => Promise<unknown>;
  end: () => Promise<unknown>;
};

const schema = `
  begin;
  select pg_advisory_xact_lock(760076);
  create table if not exists leads (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz(3) not null default now(),
    updated_at timestamptz(3) not null default now(),
    status text not null default 'new',
    source text not null default 'website',
    name text not null default '',
    country text not null default '',
    phone text not null default '',
    email text not null default '',
    piston text not null default '',
    quantity text not null default '',
    engine text not null default '',
    sizes text not null default '',
    message text not null default '',
    notes text not null default ''
  );
  create index if not exists leads_created on leads (created_at desc);
  create table if not exists login_fails (ip text not null, at timestamptz not null default now());
  commit;`;

/** Postgres when DATABASE_URL is set; otherwise a small Postgres that lives in a local folder. */
@Injectable()
export class Db implements OnModuleInit, OnModuleDestroy {
  private client: Client;

  async onModuleInit() {
    const url = process.env.DATABASE_URL;
    if (url) {
      const { default: pg } = await import('pg');
      const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
      pool.on('error', (e) => console.error('Database connection dropped', e.message));
      this.client = { query: (s, v) => pool.query(s, v), script: (s) => pool.query(s), end: () => pool.end() };
    } else {
      if (process.env.VERCEL || process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is missing. See backend/.env.example.');
      const local = '@electric-sql/pglite'; // a variable keeps it out of the production bundle
      const { PGlite } = await import(local);
      const dir = process.env.LOCAL_DB ?? '.data';
      if (!dir.startsWith('memory:')) mkdirSync(dir, { recursive: true });
      const lite = new PGlite(dir);
      this.client = { query: (s, v) => lite.query(s, v), script: (s) => lite.exec(s), end: () => lite.close() };
    }
    await this.client.script(schema);
  }

  async rows<T>(sql: string, values: unknown[] = []) {
    return (await this.client.query(sql, values)).rows as T[];
  }

  onModuleDestroy() {
    return this.client?.end();
  }
}
