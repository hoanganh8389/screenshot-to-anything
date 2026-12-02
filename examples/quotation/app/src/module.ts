/**
 * The quotation module on the OpenSilk core: what the person confirmed in ../spec/business-doc.md, written with
 * the core's declarative framework.
 *   defineEntity + defineScreen  Bảng giá, Báo giá: API, list / form / detail, search, filters, archive, export, activity log
 *   registerValidator            BR-1, BR-5, BR-7 and the "computed, never typed" fields, with the screenshot's own messages
 *   defineAction                 lines (BR-2, BR-3, BR-4, BR-9) and workflow (BR-8, BR-11): permission, Idempotency-Key, transaction, evidence, outbox event
 * Nothing here writes a ledger, posts money or copies the source software's look.
 */
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction } from '@bizcity/platform/core/actions';
import type { ActionContext, AnyActionDef } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { registerModulePermissions } from '@bizcity/platform/core/auth';
import { defineEntity, field, registerValidator, logActivity } from '@bizcity/platform/entity/entity';
import { defineScreen } from '@bizcity/platform/entity/screen';
import { lineAmount, quotationTotal, priceOf, checkTransition, assertEditable, validUntil, RuleError, MSG, STATUS_LABELS } from './domain.ts';
import type { Status } from './domain.ts';

export const MODULE = 'quote';
export const ROLES = { sales: 'sales', manager: 'sales_manager' } as const;
registerModulePermissions(MODULE, [
  { key: 'quote:read', label: 'Xem báo giá và Bảng giá', roles: [ROLES.sales, ROLES.manager] },
  { key: 'quote:write', label: 'Lập, sửa, gửi báo giá', roles: [ROLES.sales, ROLES.manager] },
  { key: 'quote:price-list', label: 'Sửa Bảng giá (BR-12)', roles: [ROLES.manager] },
]);

export const PriceItem = defineEntity({
  key: 'quote.price-item', label: 'Mặt hàng', class: 'config', storage: { table: 'quote_price_items' }, lifecycle: 'archive',
  permissions: { read: 'quote:read', write: 'quote:price-list' }, path: '/api/v1/quote/price-items',
  fields: {
    code: field.code('Mã hàng', { unique: true, max: 40 }),
    name: field.text('Tên hàng', { max: 200, search: true }),
    unit_price: field.money('Đơn giá', { min: 0, scale: 0 }),
  },
});

export const Quotation = defineEntity({
  key: 'quote.quotation', label: 'Báo giá', class: 'record', storage: { table: 'quotations' }, lifecycle: 'archive',
  permissions: { read: 'quote:read', write: 'quote:write' }, path: '/api/v1/quote/quotations',
  fields: {
    code: field.code('Số báo giá', { upper: true, unique: true, pattern: /^BG-[0-9]{4,8}$/, patternMessage: 'Số báo giá dạng BG-0001 (BG- và 4 đến 8 chữ số)' }),
    customer: field.text('Khách hàng', { max: 200, search: true }),
    quote_date: field.date('Ngày báo giá'),
    valid_until: field.date('Hiệu lực đến', { optional: true }),
    total: field.money('Tổng tiền', { default: 0, scale: 0 }),
    status: field.enum('Trạng thái', ['nhap', 'da-gui', 'thang', 'thua'], { default: 'nhap', valueLabels: STATUS_LABELS }),
  },
});

const cur = async (tx: unknown, tenantId: string, id: unknown) => (await sql<{ status: Status; total: string; quote_date: string }>`
  SELECT status, total::text, to_char(quote_date, 'YYYY-MM-DD') quote_date FROM quotations WHERE tenant_id = ${tenantId} AND id = ${String(id)}`.execute(tx as any)).rows[0];
const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'string' ? v.slice(0, 10) : undefined);
const sameMoney = (a: unknown, b: unknown) => Number(a ?? 0) === Number(b ?? 0);

registerValidator('quote.quotation', {
  app: MODULE, id: 'quote.rules', on: ['create', 'update', 'import'],
  async check(v, ctx) {
    const qd = iso(v.quote_date), vu = iso(v.valid_until);
    if (qd && vu && vu < qd) return { field: 'valid_until', message: MSG.validUntil };
    if (ctx.op !== 'update') {
      if (v.status && v.status !== 'nhap') return { field: 'status', message: 'Báo giá mới luôn ở trạng thái Nháp.' };
      if (!sameMoney(v.total, 0)) return { field: 'total', message: MSG.total };
      return;
    }
    const now = await cur(ctx.tx, ctx.tenantId, v.id);
    if (!now) return;
    if (now.status !== 'nhap') return MSG.locked;
    if (v.status !== undefined && v.status !== now.status) return { field: 'status', message: MSG.status };
    if (!sameMoney(v.total, now.total)) return { field: 'total', message: MSG.total };
  },
});

export const PriceListScreen = defineScreen({
  entity: 'quote.price-item', label: 'Bảng giá', views: ['list', 'form', 'detail'], searchable: ['code', 'name'],
  actions: ['create', 'update', 'archive'], export: true, import: true, activities: true, menu: { group: 'quote', label: 'Bảng giá', order: 20 },
});

// ---- lines and workflow: actions with the business rules of domain.ts ----
const rule = <T>(fn: () => T): T => { try { return fn(); } catch (e) { if (e instanceof RuleError) throw Errors.validation(e.message, e.field ? { fields: { [e.field]: e.message } } : undefined); throw e; } };
const allow = async (ctx: ActionContext, key: 'quote.workflow' | 'quote.lines') => { await sql`SELECT set_config(${key}, 'on', true)`.execute(ctx.data.tx); };
const lineOut = z.object({ lineNo: z.number(), itemCode: z.string(), itemName: z.string(), qty: z.string(), unitPrice: z.string(), discount: z.string(), amount: z.string() });
const linesOut = z.object({ quotation: z.string(), status: z.string(), total: z.string(), lines: z.array(lineOut) });

async function header(ctx: ActionContext, id: string, lock = false) {
  const h = (await sql<{ id: string; code: string; status: Status; total: string }>`
    SELECT id::text, code, status, total::text FROM quotations WHERE tenant_id = ${ctx.tenant.id} AND id = ${id} AND archived_at IS NULL ${lock ? sql`FOR UPDATE` : sql``}`.execute(ctx.data.tx)).rows[0];
  if (!h) throw Errors.notFound(`báo giá ${id}`);
  return h;
}
async function lines(ctx: ActionContext, id: string) {
  const h = await header(ctx, id);
  const rows = (await sql<{ line_no: number; item_code: string; item_name: string; qty: string; unit_price: string; discount: string; amount: string }>`
    SELECT line_no, item_code, item_name, trim(trailing '.' from trim(trailing '0' from qty::text)) qty, unit_price::text, trim(trailing '.' from trim(trailing '0' from discount::text)) discount, amount::text
    FROM quote_lines WHERE quotation_id = ${id} ORDER BY line_no`.execute(ctx.data.tx)).rows;
  return { quotation: h.id, status: h.status, total: h.total, lines: rows.map((r) => ({ lineNo: r.line_no, itemCode: r.item_code, itemName: r.item_name, qty: r.qty, unitPrice: r.unit_price, discount: r.discount || '0', amount: r.amount })) };
}
async function retotal(ctx: ActionContext, id: string) {
  const amounts = (await sql<{ amount: string }>`SELECT amount::text FROM quote_lines WHERE quotation_id = ${id}`.execute(ctx.data.tx)).rows.map((r) => r.amount);
  await sql`UPDATE quotations SET total = ${quotationTotal(amounts)}::numeric, updated_at = now() WHERE id = ${id}`.execute(ctx.data.tx);
}

export const listLines = defineAction({
  id: 'quote.line.list', title: 'Dòng báo giá', permission: 'quote:read', effect: 'read', idempotency: 'natural',
  input: z.object({ quotation: z.string().regex(/^\d+$/) }), output: linesOut,
  expose: { http: { method: 'GET', path: '/api/v1/quote/quotations/:quotation/lines' }, mcp: true },
  handler: (ctx, i) => lines(ctx, i.quotation),
});

const decimal = z.union([z.number(), z.string().regex(/^\d+(\.\d+)?$/)]).transform(String);
export const addLine = defineAction({
  id: 'quote.line.add', title: 'Thêm dòng', permission: 'quote:write', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ quotation: z.string().regex(/^\d+$/), itemCode: z.string().min(1).max(40), qty: decimal, discount: decimal.default('0') }), output: linesOut,
  expose: { http: { method: 'POST', path: '/api/v1/quote/quotations/:quotation/lines' }, mcp: true },
  evidence: { objectType: 'quote.quotation', objectId: (i) => i.quotation },
  async handler(ctx, i) {
    const h = await header(ctx, i.quotation, true);
    rule(() => assertEditable(h.status));
    const item = (await sql<{ item_id: string; name: string; unit_price: string }>`
      SELECT item_id, name, unit_price::text FROM quote_price_items WHERE tenant_id = ${ctx.tenant.id} AND code = ${i.itemCode} AND archived_at IS NULL`.execute(ctx.data.tx)).rows[0];
    const price = rule(() => priceOf(i.itemCode, item?.unit_price));
    const amount = rule(() => lineAmount(i.qty, price, i.discount));
    const next = Number((await sql<{ n: number }>`SELECT coalesce(max(line_no), 0) + 1 n FROM quote_lines WHERE quotation_id = ${i.quotation}`.execute(ctx.data.tx)).rows[0].n);
    await allow(ctx, 'quote.lines');
    await sql`INSERT INTO quote_lines (tenant_id, quotation_id, line_no, item_id, item_code, item_name, qty, unit_price, discount, amount, created_by)
      VALUES (${ctx.tenant.id}, ${i.quotation}, ${next}, ${item!.item_id}, ${i.itemCode}, ${item!.name}, ${i.qty}::numeric, ${price}::numeric, ${i.discount}::numeric, ${amount}::numeric, ${ctx.actor.id})`.execute(ctx.data.tx);
    await retotal(ctx, i.quotation);
    await logActivity(ctx.data.tx, ctx.tenant.id, 'quote.quotation', i.quotation, 'update', ctx.actor.id, { data: { line: next, item: i.itemCode, amount } });
    return lines(ctx, i.quotation);
  },
});

export const removeLine = defineAction({
  id: 'quote.line.remove', title: 'Bỏ dòng', permission: 'quote:write', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ quotation: z.string().regex(/^\d+$/), lineNo: z.coerce.number().int().positive() }), output: linesOut,
  expose: { http: { method: 'DELETE', path: '/api/v1/quote/quotations/:quotation/lines/:lineNo' }, mcp: true },
  evidence: { objectType: 'quote.quotation', objectId: (i) => i.quotation },
  async handler(ctx, i) {
    const h = await header(ctx, i.quotation, true);
    rule(() => assertEditable(h.status));
    await allow(ctx, 'quote.lines');
    const r = await sql`DELETE FROM quote_lines WHERE quotation_id = ${i.quotation} AND line_no = ${i.lineNo}`.execute(ctx.data.tx);
    if (!Number(r.numAffectedRows ?? 0)) throw Errors.notFound(`dòng ${i.lineNo}`);
    await retotal(ctx, i.quotation);
    await logActivity(ctx.data.tx, ctx.tenant.id, 'quote.quotation', i.quotation, 'update', ctx.actor.id, { data: { removedLine: i.lineNo } });
    return lines(ctx, i.quotation);
  },
});

function transition(verb: 'send' | 'win' | 'lose', title: string) {
  return defineAction({
    id: `quote.quotation.${verb}`, title, permission: 'quote:write', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
    input: z.object({ id: z.string().regex(/^\d+$/) }), output: z.object({ id: z.string(), status: z.string() }),
    expose: { http: { method: 'POST', path: `/api/v1/quote/quotations/:id/${verb}` }, mcp: true },
    evidence: { objectType: 'quote.quotation', objectId: (i) => i.id },
    async handler(ctx, i) {
      const h = await header(ctx, i.id, true);
      const n = Number((await sql<{ n: number }>`SELECT count(*)::int n FROM quote_lines WHERE quotation_id = ${i.id}`.execute(ctx.data.tx)).rows[0].n);
      const to = rule(() => checkTransition(verb, h.status, n));
      await allow(ctx, 'quote.workflow');
      await sql`UPDATE quotations SET status = ${to}, updated_at = now() WHERE id = ${i.id}`.execute(ctx.data.tx);
      await logActivity(ctx.data.tx, ctx.tenant.id, 'quote.quotation', i.id, 'update', ctx.actor.id, { data: { status: to } });
      await ctx.events.emit(`quote.quotation.${to === 'da-gui' ? 'sent' : to === 'thang' ? 'won' : 'lost'}`, { code: h.code, total: h.total }, { subject: `quote.quotation:${i.id}` });
      return { id: i.id, status: to };
    },
  });
}
export const sendQuotation = transition('send', 'Gửi khách hàng');
export const winQuotation = transition('win', 'Đánh dấu thắng');
export const loseQuotation = transition('lose', 'Đánh dấu thua');

export const QuotationScreen = defineScreen({
  entity: 'quote.quotation', label: 'Báo giá', views: ['list', 'form', 'detail'],
  searchable: ['code', 'customer'], filters: ['status', 'quote_date'], columns: ['code', 'customer', 'quote_date', 'valid_until', 'total', 'status'],
  actions: ['create', 'update', 'archive', sendQuotation, winQuotation, loseQuotation], export: true, activities: true,
  menu: { group: 'quote', label: 'Báo giá', order: 10 },
});

export const MODULE_ACTIONS: AnyActionDef[] = [...Object.values(PriceItem.actions), ...Object.values(Quotation.actions), listLines, addLine, removeLine, sendQuotation, winQuotation, loseQuotation] as AnyActionDef[];
/** Exported for the default helper `validUntil` used by tests (BR-1 default is applied by the database trigger). */
export { validUntil };
