// Server for the end-to-end tests: a fresh database, the dev server, the items seen on the screenshots.
import { freshDatabase } from '../helpers.ts';
const dbh = await freshDatabase('stock_e2e');
process.env.DATABASE_URL = dbh.url; process.env.DEV = '1';
const { startServer } = await import('../../src/server.ts');
const { tenant } = await startServer({ port: Number(process.env.PORT ?? 4420), tenantCode: 'e2e', log: () => {} });
const base = `http://127.0.0.1:${process.env.PORT ?? 4420}`;
for (const [code, name, unit] of [['P-100', 'Printer paper A4', 'box'], ['P-200', 'Toner cartridge', 'pcs'], ['P-300', 'Stapler', 'pcs']] as const) {
  await fetch(`${base}/api/v1/stock/items`, { method: 'POST', headers: { 'x-api-key': tenant.manager.key, 'idempotency-key': crypto.randomUUID(), 'content-type': 'application/json' }, body: JSON.stringify({ code, name, unit }) });
}
console.log(`e2e server ready on ${base}`);
const stop = async () => { await dbh.drop().catch(() => {}); process.exit(0); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
