// The stock app on a real PostgreSQL, through HTTP like the web page: one test per acceptance test of
// ../spec/business-doc.md (names start with the AT id: s2a verify reads them), plus negative security tests.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { freshDatabase, caller } from './helpers.ts';
import type { Call } from './helpers.ts';

const dbh = await freshDatabase('stock_t');
process.env.DATABASE_URL = dbh.url;
const { buildApp, seedTenant } = await import('../src/app.ts');
const { db, closeDb } = await import('@bizcity/platform/db/client') as any;
const { sql } = await import('kysely');

let app: any, call: Call, C: string, M: string, other: string;
let seq = 100;
before(async () => {
  const built = await buildApp({ tenantCode: 'a' });
  app = built.app; call = caller(app); C = built.tenant.clerk.key; M = built.tenant.manager.key;
  other = (await seedTenant('b')).manager.key;
});
after(async () => { await app?.close(); await closeDb?.(); await dbh.drop(); });

const item = async (code: string, name = `Item ${code}`, unit = 'pcs') => { const r = await call(M, 'POST', '/api/v1/stock/items', { code, name, unit }); assert.equal(r.status, 200, JSON.stringify(r.error)); return r.data; };
const newDoc = async (kind: 'receipt' | 'issue', date: string, key = C) => {
  const prefix = kind === 'receipt' ? 'GR' : 'GI';
  const r = await call(key, 'POST', `/api/v1/stock/${kind}s`, { code: `${prefix}-${String(++seq).padStart(4, '0')}`, doc_date: date, warehouse: 'main' });
  assert.equal(r.status, 200, JSON.stringify(r.error)); return r.data;
};
const line = (kind: string, doc: string, itemCode: string, qty: unknown, key = C) => call(key, 'POST', `/api/v1/stock/lines/${kind}/${doc}`, { itemCode, qty });
const posted = async (kind: 'receipt' | 'issue', date: string, itemCode: string, qty: number) => {
  const d = await newDoc(kind, date); await line(kind, d.id, itemCode, qty);
  const r = await call(C, 'POST', `/api/v1/stock/${kind}s/${d.id}/post`, {}); return { doc: d, r };
};
const onHand = async (code: string) => (await call(C, 'GET', `/api/v1/stock/items?q=${code}`)).data.data.find((i: any) => i.code === code).on_hand;
const card = async (code: string) => (await sql<{ balance: string; move_date: string }>`SELECT balance::text, to_char(move_date, 'YYYY-MM-DD') move_date FROM stock_card WHERE item_code = ${code} ORDER BY move_date, id`.execute(db)).rows;

test('AT-1: the stock card of P-100 shows balances 10, 2, 12, 32 in date order', async () => {
  await item('P-100', 'Printer paper A4', 'box');
  await posted('receipt', '2026-11-20', 'P-100', 10);
  await posted('issue', '2026-11-25', 'P-100', 8);
  await posted('receipt', '2026-11-28', 'P-100', 10);
  await posted('receipt', '2026-12-02', 'P-100', 20);
  assert.deepEqual((await card('P-100')).map((r) => Number(r.balance)), [10, 2, 12, 32]);
  // also through the core list action of the read-only Stock card entity
  const list = await call(C, 'GET', '/api/v1/stock/card?q=P-100');
  assert.equal(list.status, 200); assert.equal(list.data.data.length, 4);
});

test('AT-2: posting a receipt adds to on hand, writes a movement and locks the receipt', async () => {
  await item('P-102', 'Envelope', 'box');
  await posted('receipt', '2026-12-01', 'P-102', 12);
  const { doc, r } = await posted('receipt', '2026-12-02', 'P-102', 20);
  assert.equal(r.status, 200); assert.equal(r.data.movements, 1);
  assert.equal(await onHand('P-102'), 32);
  const add = await line('receipt', doc.id, 'P-102', 1);
  assert.equal(add.status, 400); assert.equal(add.error.message, 'Posted receipts and issues cannot be edited.');
  assert.match((await call(C, 'PATCH', `/api/v1/stock/receipts/${doc.id}`, { supplier: 'X' })).error.message, /cannot be edited/);
});

test('AT-3: an issue above stock on hand is refused with the screenshot message, nothing posted', async () => {
  await item('P-200', 'Toner cartridge');
  await posted('receipt', '2026-12-01', 'P-200', 5);
  const { doc, r } = await posted('issue', '2026-12-02', 'P-200', 8);
  assert.equal(r.status, 400); assert.equal(r.error.message, 'Quantity exceeds stock on hand (5) for P-200.');
  assert.equal(await onHand('P-200'), 5);
  assert.equal((await call(C, 'GET', `/api/v1/stock/issues/${doc.id}`)).data.status, 'draft');
  const ok = await posted('issue', '2026-12-02', 'P-200', 5);
  assert.equal(ok.r.status, 200); assert.equal(await onHand('P-200'), 0);
});

test('AT-4: a goods receipt without Date is refused and names it', async () => {
  const r = await call(C, 'POST', '/api/v1/stock/receipts', { code: 'GR-9004', warehouse: 'main' });
  assert.equal(r.status, 400); assert.match(JSON.stringify(r.error), /doc_date|Date/);
});

test('AT-5: a goods issue without Issue no. is refused and names it', async () => {
  const r = await call(C, 'POST', '/api/v1/stock/issues', { doc_date: '2026-12-02', warehouse: 'main' });
  assert.equal(r.status, 400); assert.match(JSON.stringify(r.error), /code|Issue no/);
});

test('AT-6: on hand comes from the movements and cannot be typed', async () => {
  const it = await item('P-106');
  await posted('receipt', '2026-11-20', 'P-106', 10); await posted('issue', '2026-11-25', 'P-106', 8); await posted('receipt', '2026-11-28', 'P-106', 10);
  assert.equal(await onHand('P-106'), 12);
  const typed = await call(M, 'PATCH', `/api/v1/stock/items/${it.id}`, { on_hand: 100 });
  assert.equal(typed.status, 400); assert.match(typed.error.message, /nobody types it/);
  assert.equal((await call(M, 'POST', '/api/v1/stock/items', { code: 'P-107', name: 'X', on_hand: 5 })).status, 400);
  await assert.rejects(sql`UPDATE stock_items SET on_hand = 99 WHERE code = 'P-106'`.execute(db), /nobody types it/);
});

test('AT-7: document numbers are unique and follow GR-#### / GI-####', async () => {
  const d = await newDoc('receipt', '2026-12-02');
  assert.equal((await call(C, 'POST', '/api/v1/stock/receipts', { code: d.code, doc_date: '2026-12-02', warehouse: 'main' })).status, 409);
  assert.equal((await call(C, 'POST', '/api/v1/stock/receipts', { code: 'GR-7', doc_date: '2026-12-02', warehouse: 'main' })).status, 400);
  assert.equal((await call(C, 'POST', '/api/v1/stock/issues', { code: 'GR-0001', doc_date: '2026-12-02', warehouse: 'main' })).status, 400);
});

test('AT-8: a line quantity of 0 or 2.5 is refused', async () => {
  await item('P-108');
  const d = await newDoc('receipt', '2026-12-02');
  for (const q of [0, '2.5', -1]) { const r = await line('receipt', d.id, 'P-108', q); assert.equal(r.status, 400); assert.equal(r.error.message, 'Quantity is a whole number greater than 0.'); }
});

test('AT-9: posting twice posts once', async () => {
  await item('P-109');
  const d = await newDoc('receipt', '2026-12-02'); await line('receipt', d.id, 'P-109', 20);
  const key = `post-twice-${d.id}-000000`;
  const a = await call(C, 'POST', `/api/v1/stock/receipts/${d.id}/post`, {}, key);
  const b = await call(C, 'POST', `/api/v1/stock/receipts/${d.id}/post`, {}, key);
  assert.equal(a.status, 200); assert.deepEqual(b.data, a.data);
  const c = await call(C, 'POST', `/api/v1/stock/receipts/${d.id}/post`, {});
  assert.equal(c.status, 400);
  assert.equal(await onHand('P-109'), 20);
  assert.equal((await card('P-109')).length, 1);
});

test('AT-10: changing an item code keeps its stock card and on hand', async () => {
  const it = await item('P-110');
  await posted('receipt', '2026-12-01', 'P-110', 7);
  assert.equal((await call(M, 'PATCH', `/api/v1/stock/items/${it.id}`, { code: 'P-111' })).status, 200);
  assert.equal(await onHand('P-111'), 7);
  assert.deepEqual((await card('P-111')).map((r) => Number(r.balance)), [7]);
  await assert.rejects(sql`UPDATE stock_items SET item_id = 'item_other' WHERE code = 'P-111'`.execute(db), /identity for life/);
});

test('AT-11: stock movements cannot be updated or deleted', async () => {
  await assert.rejects(sql`UPDATE stock_movements SET qty_in = qty_in + 1`.execute(db), /append-only/);
  await assert.rejects(sql`DELETE FROM stock_movements`.execute(db), /append-only/);
});

test('security: the clerk cannot change the item list; another tenant sees nothing', async () => {
  assert.equal((await call(C, 'POST', '/api/v1/stock/items', { code: 'P-900', name: 'X' })).status, 403);
  const d = await newDoc('receipt', '2026-12-02');
  assert.equal((await call(other, 'GET', `/api/v1/stock/receipts/${d.id}`)).status, 404);
  assert.equal((await call(other, 'GET', '/api/v1/stock/card')).data.data.length, 0);
  assert.equal((await call(other, 'POST', `/api/v1/stock/receipts/${d.id}/post`, {})).status, 404);
});

test('integrity: two issues of the last units, at the same time: one passes, one is refused', async () => {
  await item('P-120');
  await posted('receipt', '2026-12-01', 'P-120', 5);
  const a = await newDoc('issue', '2026-12-02'); await line('issue', a.id, 'P-120', 5);
  const b = await newDoc('issue', '2026-12-02'); await line('issue', b.id, 'P-120', 5);
  const [ra, rb] = await Promise.all([call(C, 'POST', `/api/v1/stock/issues/${a.id}/post`, {}), call(C, 'POST', `/api/v1/stock/issues/${b.id}/post`, {})]);
  assert.deepEqual([ra.status, rb.status].sort(), [200, 400]);
  assert.equal(await onHand('P-120'), 0);
});

test('integration: posting writes stock.receipt.posted to the outbox with the item identity', async () => {
  const it = await item('P-130');
  const { doc } = await posted('receipt', '2026-12-02', 'P-130', 3);
  const rows = (await sql<{ data: any }>`SELECT data FROM event_outbox WHERE type = 'stock.receipt.posted' AND data->>'code' = ${doc.code}`.execute(db)).rows;
  assert.equal(rows.length, 1);
  const itemId = (await sql<{ item_id: string }>`SELECT item_id FROM stock_items WHERE id = ${it.id}`.execute(db)).rows[0].item_id;
  assert.equal(rows[0].data.lines[0].itemId, itemId);
});
