/**
 * Test harness: one fresh database per test process on the Postgres server of TEST_DATABASE_URL, the app built
 * on it, and a `call` helper that goes through HTTP (Fastify inject) exactly like the web page does.
 * Without TEST_DATABASE_URL the tests FAIL (they are never skipped silently: s2a verify counts skipped as not passed).
 */
import pg from 'pg';
import { randomUUID } from 'node:crypto';

const admin = process.env.TEST_DATABASE_URL;
if (!admin) throw new Error('TEST_DATABASE_URL is not set: start Postgres 16 (see README) and point TEST_DATABASE_URL at its postgres database');

export async function freshDatabase(prefix: string): Promise<{ url: string; drop: () => Promise<void> }> {
  const name = `${prefix}_${process.pid}_${Date.now().toString(36)}`;
  const c = new pg.Client({ connectionString: admin }); await c.connect();
  await c.query(`CREATE DATABASE ${name}`); await c.end();
  const url = new URL(admin!); url.pathname = `/${name}`;
  return {
    url: url.toString(),
    drop: async () => { const d = new pg.Client({ connectionString: admin }); await d.connect(); await d.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`); await d.end(); },
  };
}

export type Call = (key: string, method: string, url: string, body?: unknown, idem?: string) => Promise<{ status: number; ok: boolean; data: any; error: any }>;
export function caller(app: { inject: (o: any) => Promise<any> }): Call {
  return async (key, method, url, body, idem) => {
    const r = await app.inject({ method, url, headers: { 'x-api-key': key, 'idempotency-key': idem ?? randomUUID(), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, payload: body !== undefined ? JSON.stringify(body) : undefined });
    const j = r.json();
    return { status: r.statusCode, ok: !!j.ok, data: j.data, error: j.error };
  };
}
