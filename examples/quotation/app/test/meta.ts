// Write the app's own screen metadata (core.meta.screens, as the most privileged sample user sees it) to
// .reports/screens.json, from a fresh database. s2a verify compares it with what the screenshots showed.
import { writeFileSync, mkdirSync } from 'node:fs';
import { freshDatabase, caller } from './helpers.ts';
const dbh = await freshDatabase('meta');
process.env.DATABASE_URL = dbh.url;
const { buildApp } = await import('../src/app.ts');
const { closeDb } = await import('@bizcity/platform/db/client') as any;
const { app, tenant } = await buildApp({ tenantCode: 'meta' });
const r = await caller(app)(tenant.manager.key, 'GET', '/api/v1/meta/screens');
mkdirSync(new URL('../.reports/', import.meta.url), { recursive: true });
writeFileSync(new URL('../.reports/screens.json', import.meta.url), JSON.stringify(r.data, null, 1) + '\n');
console.log(`wrote .reports/screens.json (${r.data.screens.length} screens)`);
await app.close(); await closeDb(); await dbh.drop();
