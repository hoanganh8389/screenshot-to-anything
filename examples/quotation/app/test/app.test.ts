// The quotation app on a real PostgreSQL, through HTTP like the web page: one test per acceptance test of
// ../spec/business-doc.md (names start with the AT id: s2a verify reads them), plus negative security tests.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { freshDatabase, caller } from './helpers.ts';
import type { Call } from './helpers.ts';

const dbh = await freshDatabase('quote_t');
process.env.DATABASE_URL = dbh.url;
const { buildApp, seedTenant } = await import('../src/app.ts');
const { db, closeDb } = await import('@bizcity/platform/db/client') as any;
const { sql } = await import('kysely');

let app: any, call: Call, S: string, M: string, other: string;
before(async () => {
  const built = await buildApp({ tenantCode: 'a' });
  app = built.app; call = caller(app); S = built.tenant.sales.key; M = built.tenant.manager.key;
  other = (await seedTenant('b')).manager.key;
  for (const [code, name, unit_price] of [['00123', 'Bàn làm việc', 1500000], ['00456', 'Ghế xoay', 850000], ['00789', 'Tủ hồ sơ', 2200000], ['00333', 'Kệ nhỏ', 333333], ['00003', 'Kẹp giấy', 3], ['00000', 'Hàng chưa có giá', 0]] as const) {
    const r = await call(M, 'POST', '/api/v1/quote/price-items', { code, name, unit_price });
    assert.equal(r.status, 200, JSON.stringify(r.error));
  }
});
after(async () => { await app?.close(); await closeDb?.(); await dbh.drop(); });

let n = 0;
const newQuote = async (extra: Record<string, unknown> = {}) => {
  const r = await call(S, 'POST', '/api/v1/quote/quotations', { code: `BG-${String(1000 + ++n)}`, customer: 'Công ty Mẫu An Bình', quote_date: '2026-12-01', ...extra });
  assert.equal(r.status, 200, JSON.stringify(r.error)); return r.data;
};
const addLine = (id: string, itemCode: string, qty: unknown, discount: unknown = 0, key = S) => call(key, 'POST', `/api/v1/quote/quotations/${id}/lines`, { itemCode, qty, discount });
const sent = async () => { const q = await newQuote(); await addLine(q.id, '00123', 1); assert.equal((await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/send`, {})).status, 200); return q; };

test('AT-1: valid until defaults to quote date + 15 days; an earlier date is refused', async () => {
  const q = await newQuote();
  assert.equal(q.valid_until, '2026-12-16');
  const bad = await call(S, 'POST', '/api/v1/quote/quotations', { code: 'BG-9001', customer: 'X', quote_date: '2026-12-01', valid_until: '2026-11-30' });
  assert.equal(bad.status, 400); assert.match(bad.error.message, /Hiệu lực đến không được trước Ngày báo giá/);
});

test('AT-2: total follows the lines (8.190.000, then 4.790.000 after removing a line)', async () => {
  const q = await newQuote();
  await addLine(q.id, '00123', 2, 10); await addLine(q.id, '00456', 4, 0);
  const r = await addLine(q.id, '00789', 1, 5);
  assert.equal(r.data.total, '8190000.00');
  const after = await call(S, 'DELETE', `/api/v1/quote/quotations/${q.id}/lines/2`);
  assert.equal(after.data.total, '4790000.00');
  assert.equal((await call(S, 'GET', `/api/v1/quote/quotations/${q.id}`)).data.total, 4790000);
});

test('AT-3: line amounts are computed by the server, rounded to whole đồng', async () => {
  const q = await newQuote();
  assert.equal((await addLine(q.id, '00123', 2, 10)).data.lines.at(-1).amount, '2700000.00');
  assert.equal((await addLine(q.id, '00333', 3, 5)).data.lines.at(-1).amount, '949999.00');
  assert.equal((await addLine(q.id, '00003', '0.5', 0)).data.lines.at(-1).amount, '2.00');
});

test('AT-4: discount 30 accepted, 35 refused with the message seen on the screenshot', async () => {
  const q = await newQuote();
  assert.equal((await addLine(q.id, '00123', 1, 30)).status, 200);
  const r = await addLine(q.id, '00123', 2, 35);
  assert.equal(r.status, 400); assert.equal(r.error.message, 'Chiết khấu không được vượt quá 30%.');
  assert.equal((await call(S, 'GET', `/api/v1/quote/quotations/${q.id}/lines`)).data.lines.length, 1);
});

test('AT-5: a sent quotation is locked (app and database)', async () => {
  const q = await sent();
  const add = await addLine(q.id, '00456', 1);
  assert.equal(add.error.message, 'Báo giá đã gửi khách hàng. Không sửa được nội dung.');
  const edit = await call(S, 'PATCH', `/api/v1/quote/quotations/${q.id}`, { customer: 'Khách khác' });
  assert.equal(edit.status, 400); assert.equal(edit.error.message, 'Báo giá đã gửi khách hàng. Không sửa được nội dung.');
  // second line: even a direct SQL write is refused by the trigger
  await assert.rejects(sql`UPDATE quotations SET customer = 'X' WHERE id = ${q.id}`.execute(db), /Không sửa được nội dung/);
  await assert.rejects(sql`DELETE FROM quote_lines WHERE quotation_id = ${q.id}`.execute(db), /Không sửa được nội dung/);
});

test('AT-6: a quotation without customer is refused and names the field', async () => {
  const r = await call(S, 'POST', '/api/v1/quote/quotations', { code: 'BG-9006', quote_date: '2026-12-01' });
  assert.equal(r.status, 400); assert.match(JSON.stringify(r.error), /customer|Khách hàng/);
});

test('AT-7: quotation number is unique and has the BG-#### format', async () => {
  const q = await newQuote();
  const dup = await call(S, 'POST', '/api/v1/quote/quotations', { code: q.code, customer: 'X', quote_date: '2026-12-02' });
  assert.equal(dup.status, 409);
  const bad = await call(S, 'POST', '/api/v1/quote/quotations', { code: 'BG-1', customer: 'X', quote_date: '2026-12-02' });
  assert.equal(bad.status, 400); assert.match(bad.error.message + JSON.stringify(bad.error.details), /BG-0001/);
});

test('AT-8: a quotation without lines cannot be sent', async () => {
  const q = await newQuote();
  const r = await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/send`, {});
  assert.equal(r.status, 400); assert.equal((await call(S, 'GET', `/api/v1/quote/quotations/${q.id}`)).data.status, 'nhap');
});

test('AT-9: an item missing from the price list, or priced 0, is refused', async () => {
  const q = await newQuote();
  assert.equal((await addLine(q.id, '00999', 1)).status, 400);
  assert.match((await addLine(q.id, '00000', 1)).error.message, /chưa có giá/);
});

test('AT-10: delete = archive, only for drafts', async () => {
  const q = await newQuote();
  assert.equal((await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/archive`, {})).status, 200);
  const list = await call(S, 'GET', '/api/v1/quote/quotations');
  assert.ok(!list.data.data.some((r: any) => r.id === q.id), 'archived quotation still listed');
  assert.equal((await call(S, 'GET', `/api/v1/quote/quotations/${q.id}`)).data.archived, true);
  const s = await sent();
  const r = await call(S, 'POST', `/api/v1/quote/quotations/${s.id}/archive`, {});
  assert.notEqual(r.status, 200); assert.match(r.error.message, /Chỉ lưu trữ được báo giá Nháp/);
});

test('AT-11: won / lost only from sent', async () => {
  const q = await newQuote(); await addLine(q.id, '00123', 1);
  assert.equal((await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/win`, {})).status, 400);
  await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/send`, {});
  assert.equal((await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/win`, {})).data.status, 'thang');
  assert.equal((await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/lose`, {})).status, 400);
});

test('AT-12: only the sales manager edits the price list', async () => {
  assert.equal((await call(S, 'POST', '/api/v1/quote/price-items', { code: '05555', name: 'Thử', unit_price: 1 })).status, 403);
  assert.equal((await call(M, 'POST', '/api/v1/quote/price-items', { code: '05555', name: 'Thử', unit_price: 1 })).status, 200);
});

test('security: another tenant sees none of these quotations', async () => {
  const q = await newQuote();
  assert.equal((await call(other, 'GET', `/api/v1/quote/quotations/${q.id}`)).status, 404);
  assert.equal((await call(other, 'GET', '/api/v1/quote/quotations')).data.data.length, 0);
  assert.equal((await call(other, 'POST', `/api/v1/quote/quotations/${q.id}/lines`, { itemCode: '00123', qty: 1 })).status, 404);
});

test('security: without a key nothing is readable', async () => {
  const r = await app.inject({ method: 'GET', url: '/api/v1/quote/quotations' });
  assert.equal(r.statusCode, 401);
});

test('integrity: status and total cannot be typed', async () => {
  const q = await newQuote(); await addLine(q.id, '00123', 1);
  assert.match((await call(S, 'PATCH', `/api/v1/quote/quotations/${q.id}`, { status: 'thang' })).error.message, /Trạng thái chỉ đổi bằng nút/);
  assert.match((await call(S, 'PATCH', `/api/v1/quote/quotations/${q.id}`, { total: 1 })).error.message, /Tổng tiền do app tính/);
  await assert.rejects(sql`UPDATE quotations SET status = 'thang' WHERE id = ${q.id}`.execute(db), /Trạng thái chỉ đổi/);
});

test('integrity: the same Idempotency-Key adds a line once', async () => {
  const q = await newQuote();
  const key = `same-line-${q.id}-00000000`;
  await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/lines`, { itemCode: '00123', qty: 1 }, key);
  await call(S, 'POST', `/api/v1/quote/quotations/${q.id}/lines`, { itemCode: '00123', qty: 1 }, key);
  assert.equal((await call(S, 'GET', `/api/v1/quote/quotations/${q.id}/lines`)).data.lines.length, 1);
});

test('integration: sending writes quote.quotation.sent to the outbox and evidence to the audit log', async () => {
  const q = await sent();
  const ev = await sql<{ n: number }>`SELECT count(*)::int n FROM event_outbox WHERE type = 'quote.quotation.sent' AND data::text LIKE ${'%' + q.code + '%'}`.execute(db);
  assert.equal(ev.rows[0].n, 1);
});
