/**
 * Build the quotation app on the OpenSilk core: migrations (core, then this app), a tenant, the core plugins
 * (request context with tenant row-level security, authentication, standard errors), the module's actions
 * and the core's screen / menu metadata. Used by the dev server and by the tests (HTTP through Fastify inject).
 *
 * DATABASE_URL must be set BEFORE this file is imported (the core reads it on load); it is refused when missing,
 * so the app never falls back to the core's default database.
 */
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set: point it at a database for this app (never a shared or production one by accident)');
process.env.DATA_DIR ??= (await import('node:path')).join((await import('node:os')).tmpdir(), 'quotation-from-screenshots');

import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { runMigrations } from '@bizcity/platform/db/migrate';
import { PLATFORM_MIGRATIONS_DIR } from '@bizcity/platform/db/paths';
import { db } from '@bizcity/platform/db/client';
import { registerRequestContext } from '@bizcity/platform/core/request-context';
import { registerErrorHandler } from '@bizcity/platform/core/http';
import { authPlugin, registerApiKeyResolver, rolePermissions } from '@bizcity/platform/core/auth';
import { mountActions } from '@bizcity/platform/core/actions';
import type { AnyActionDef } from '@bizcity/platform/core/actions';
import { aboutMetaAction } from '@bizcity/platform/core/about';
import { screensMetaAction, menuMetaAction } from '@bizcity/platform/entity/screen';
import { MODULE_ACTIONS, ROLES } from './module.ts';

export const MIGRATIONS = [
  { name: 'core', dir: PLATFORM_MIGRATIONS_DIR },
  { name: 'quote', dir: fileURLToPath(new URL('../migrations/', import.meta.url)) },
];
export const ACTIONS: AnyActionDef[] = [...MODULE_ACTIONS, screensMetaAction, menuMetaAction, aboutMetaAction] as AnyActionDef[];

export interface DevUser { id: string; name: string; role: string; key: string }
let resolverOn = false;
const keys = new Map<string, { tenantId: string; user: DevUser }>();

/** One tenant + synthetic users with a random API key each. Development and tests only: real users sign in through the core's login / SSO. */
export async function seedTenant(code: string) {
  const t = await db.selectFrom('tenants').select('id').where('code', '=', code).executeTakeFirst()
    ?? await db.insertInto('tenants').values({ id: Number((await db.selectFrom('tenants').select(db.fn.max('id').as('m')).executeTakeFirst())?.m ?? 0) + 1, code, name: `Công ty mẫu ${code}` } as any).returning('id').executeTakeFirstOrThrow();
  const tenantId = String(t.id);
  const user = async (email: string, name: string, role: string): Promise<DevUser> => {
    const u = (await db.selectFrom('users').select('id').where('tenant_id', '=', t.id as any).where('email', '=', email).executeTakeFirst())
      ?? await db.insertInto('users').values({ tenant_id: t.id, email, full_name: name, password_hash: 'x', role, is_active: true } as any).returning('id').executeTakeFirstOrThrow();
    const key = `qdev_${randomBytes(18).toString('hex')}`;
    const du = { id: String(u.id), name, role, key };
    keys.set(key, { tenantId, user: du });
    return du;
  };
  return { tenantId, sales: await user(`sales@${code}.invalid`, 'Nhân viên A', ROLES.sales), manager: await user(`manager@${code}.invalid`, 'Quản lý B', ROLES.manager) };
}

export async function buildApp({ log = (_m: string) => {}, tenantCode = 'demo' } = {}) {
  await runMigrations(log, { sources: MIGRATIONS });
  if (!resolverOn) {
    registerApiKeyResolver({ prefix: 'qdev_', async resolve(_req: unknown, k: string) {
      const hit = keys.get(k);
      if (!hit) return null;
      return { tenantId: hit.tenantId, actor: `user:${hit.user.id}`, actorName: hit.user.name, kind: 'user', role: hit.user.role as any, permissions: rolePermissions(hit.user.role as any) };
    } });
    resolverOn = true;
  }
  const tenant = await seedTenant(tenantCode);
  const app = Fastify({ logger: process.env.LOG_LEVEL === 'debug' });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerRequestContext(app);
  registerErrorHandler(app);
  await app.register(authPlugin);
  app.get('/health', { config: { public: true } } as any, async () => ({ ok: true }));
  mountActions(app, ACTIONS);
  // route table for the web-shell action client: action id → method + path
  const routes = Object.fromEntries(ACTIONS.filter((a: any) => a.expose?.http).map((a: any) => [a.id, { method: a.expose.http.method, path: a.expose.http.path, write: a.effect === 'write' }]));
  app.get('/app/routes', { config: { public: true } } as any, async () => routes);
  return { app, routes, tenant, db };
}
