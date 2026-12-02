// Server for the end-to-end tests: a fresh database, the dev server, the price list seen on the screenshots.
import { freshDatabase } from '../helpers.ts';
const dbh = await freshDatabase('quote_e2e');
process.env.DATABASE_URL = dbh.url; process.env.DEV = '1';
const { startServer } = await import('../../src/server.ts');
const { tenant } = await startServer({ port: Number(process.env.PORT ?? 4320), tenantCode: 'e2e', log: () => {} });
const base = `http://127.0.0.1:${process.env.PORT ?? 4320}`;
for (const [code, name, unit_price] of [['00123', 'Bàn làm việc', 1500000], ['00456', 'Ghế xoay', 850000], ['00789', 'Tủ hồ sơ', 2200000]] as const) {
  await fetch(`${base}/api/v1/quote/price-items`, { method: 'POST', headers: { 'x-api-key': tenant.manager.key, 'idempotency-key': crypto.randomUUID(), 'content-type': 'application/json' }, body: JSON.stringify({ code, name, unit_price }) });
}
console.log(`e2e server ready on ${base}`);
const stop = async () => { await dbh.drop().catch(() => {}); process.exit(0); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
