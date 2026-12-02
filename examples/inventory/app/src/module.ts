/**
 * The stock module on the OpenSilk core, as confirmed in ../spec/business-doc.md.
 *   defineEntity + defineScreen  Items, Goods receipts, Goods issues (list / form / detail) and the Stock card (read-only, over a SQL view)
 *   registerValidator            on hand and status are never typed (BR-6), posted documents are locked (BR-2)
 *   defineAction                 lines (BR-8) and posting (BR-2, BR-3, BR-9): permission, Idempotency-Key, transaction, evidence, outbox event
 * Movements point to the item's identity (item_id), never to its code (BR-10), and are append-only (BR-11).
 */
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction } from '@bizcity/platform/core/actions';
import type { ActionContext, AnyActionDef } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { registerModulePermissions } from '@bizcity/platform/core/auth';
import { defineEntity, field, registerValidator, logActivity } from '@bizcity/platform/entity/entity';
import { defineScreen } from '@bizcity/platform/entity/screen';
import { checkQty, checkIssue, assertDraft, assertHasLines, RuleError, MSG } from './domain.ts';
import type { DocKind } from './domain.ts';

export const MODULE = 'stock';
export const ROLES = { clerk: 'store_clerk', manager: 'store_manager' } as const;
registerModulePermissions(MODULE, [
  { key: 'stock:read', label: 'See items, documents and the stock card', roles: [ROLES.clerk, ROLES.manager] },
  { key: 'stock:write', label: 'Create and post goods receipts and issues', roles: [ROLES.clerk, ROLES.manager] },
  { key: 'stock:items', label: 'Maintain the item list', roles: [ROLES.manager] },
]);

const WAREHOUSE = { values: ['main'] as const, labels: { main: 'Main' } };
const STATUS = { values: ['draft', 'posted'] as const, labels: { draft: 'Draft', posted: 'Posted' } };

export const Item = defineEntity({
  key: 'stock.item', label: 'Item', class: 'config', storage: { table: 'stock_items' }, lifecycle: 'archive',
  permissions: { read: 'stock:read', write: 'stock:items' }, path: '/api/v1/stock/items',
  fields: {
    code: field.code('Item code', { upper: true, unique: true, max: 40 }),
    name: field.text('Name', { max: 200, search: true }),
    unit: field.text('Unit', { max: 20, default: 'pcs' }),
    warehouse: field.enum('Warehouse', WAREHOUSE.values, { default: 'main', valueLabels: WAREHOUSE.labels }),
    on_hand: field.number('On hand', { default: 0, scale: 0 }),
  },
});
const docFields = (no: string, pattern: RegExp, example: string, extra: Record<string, ReturnType<typeof field.text>>) => ({
  code: field.code(no, { upper: true, unique: true, pattern, patternMessage: `${no} looks like ${example} (4 to 8 digits)` }),
  doc_date: field.date('Date'),
  warehouse: field.enum('Warehouse', WAREHOUSE.values, { default: 'main', valueLabels: WAREHOUSE.labels }),
  ...extra,
  status: field.enum('Status', STATUS.values, { default: 'draft', valueLabels: STATUS.labels }),
  posted_by: field.text('Posted by', { max: 200, default: '' }),
});
export const Receipt = defineEntity({
  key: 'stock.receipt', label: 'Goods receipt', class: 'record', storage: { table: 'stock_receipts' }, lifecycle: 'archive',
  permissions: { read: 'stock:read', write: 'stock:write' }, path: '/api/v1/stock/receipts',
  fields: docFields('Receipt no.', /^GR-[0-9]{4,8}$/, 'GR-0001', { supplier: field.text('Supplier', { max: 200, default: '', search: true }) }),
});
export const Issue = defineEntity({
  key: 'stock.issue', label: 'Goods issue', class: 'record', storage: { table: 'stock_issues' }, lifecycle: 'archive',
  permissions: { read: 'stock:read', write: 'stock:write' }, path: '/api/v1/stock/issues',
  fields: docFields('Issue no.', /^GI-[0-9]{4,8}$/, 'GI-0001', { reason: field.text('Reason', { max: 200, default: '', search: true }) }),
});
export const StockCard = defineEntity({
  key: 'stock.card', label: 'Stock card', class: 'replica', storage: { table: 'stock_card' },
  permissions: { read: 'stock:read' }, path: '/api/v1/stock/card',
  fields: {
    item_code: field.text('Item code', { search: true }),
    move_date: field.date('Date', { sort: true }),
    document: field.text('Document'),
    qty_in: field.number('In', { scale: 0 }),
    qty_out: field.number('Out', { scale: 0 }),
    balance: field.number('Balance', { scale: 0 }),
  },
});

const current = async (tx: unknown, table: 'stock_items' | 'stock_receipts' | 'stock_issues', tenantId: string, id: unknown) =>
  (await sql<Record<string, any>>`SELECT * FROM ${sql.table(table)} WHERE tenant_id = ${tenantId} AND id = ${String(id)}`.execute(tx as any)).rows[0];
registerValidator('stock.item', { app: MODULE, id: 'stock.on-hand', on: ['create', 'update', 'import'], async check(v, ctx) {
  if (ctx.op !== 'update') return v.on_hand !== undefined && Number(v.on_hand) !== 0 ? { field: 'on_hand', message: MSG.onHand } : undefined;
  const now = await current(ctx.tx, 'stock_items', ctx.tenantId, v.id);
  if (now && Number(v.on_hand) !== Number(now.on_hand)) return { field: 'on_hand', message: MSG.onHand };
} });
for (const [key, table] of [['stock.receipt', 'stock_receipts'], ['stock.issue', 'stock_issues']] as const) {
  registerValidator(key, { app: MODULE, id: 'stock.doc-rules', on: ['create', 'update', 'import'], async check(v, ctx) {
    if (ctx.op !== 'update') return (v.status && v.status !== 'draft') || (v.posted_by && v.posted_by !== '') ? { field: 'status', message: MSG.newDraft } : undefined;
    const now = await current(ctx.tx, table, ctx.tenantId, v.id);
    if (!now) return;
    if (now.status !== 'draft') return MSG.locked;
    if ((v.status ?? now.status) !== now.status || (v.posted_by ?? now.posted_by) !== now.posted_by) return { field: 'status', message: MSG.status };
  } });
}

// ---- lines and posting ----
const rule = <T>(fn: () => T): T => { try { return fn(); } catch (e) { if (e instanceof RuleError) throw Errors.validation(e.message, e.field ? { fields: { [e.field]: e.message } } : undefined); throw e; } };
const TABLE: Record<DocKind, 'stock_receipts' | 'stock_issues'> = { receipt: 'stock_receipts', issue: 'stock_issues' };
const kindIn = z.enum(['receipt', 'issue']);
const linesOut = z.object({ kind: kindIn, doc: z.string(), status: z.string(), lines: z.array(z.object({ lineNo: z.number(), itemCode: z.string(), itemName: z.string(), unit: z.string(), qty: z.number() })) });

async function doc(ctx: ActionContext, kind: DocKind, id: string, lock = false) {
  const d = (await sql<{ id: string; code: string; status: string; doc_date: string }>`
    SELECT id::text, code, status, to_char(doc_date, 'YYYY-MM-DD') doc_date FROM ${sql.table(TABLE[kind])}
    WHERE tenant_id = ${ctx.tenant.id} AND id = ${id} AND archived_at IS NULL ${lock ? sql`FOR UPDATE` : sql``}`.execute(ctx.data.tx)).rows[0];
  if (!d) throw Errors.notFound(`${kind} ${id}`);
  return d;
}
async function lines(ctx: ActionContext, kind: DocKind, id: string) {
  const d = await doc(ctx, kind, id);
  const rows = (await sql<{ line_no: number; code: string; name: string; unit: string; qty: string; item_id: string }>`
    SELECT l.line_no, i.code, i.name, i.unit, l.qty::text, l.item_id FROM stock_doc_lines l JOIN stock_items i ON i.tenant_id = l.tenant_id AND i.item_id = l.item_id
    WHERE l.doc_kind = ${kind} AND l.doc_id = ${id} ORDER BY l.line_no`.execute(ctx.data.tx)).rows;
  return { kind, doc: d.id, status: d.status, lines: rows.map((r) => ({ lineNo: r.line_no, itemCode: r.code, itemName: r.name, unit: r.unit, qty: Number(r.qty) })), raw: rows, header: d };
}
const strip = ({ raw: _r, header: _h, ...o }: Awaited<ReturnType<typeof lines>>) => o;

export const listLines = defineAction({
  id: 'stock.line.list', title: 'Lines', permission: 'stock:read', effect: 'read', idempotency: 'natural',
  input: z.object({ kind: kindIn, doc: z.string().regex(/^\d+$/) }), output: linesOut,
  expose: { http: { method: 'GET', path: '/api/v1/stock/lines/:kind/:doc' }, mcp: true },
  handler: async (ctx, i) => strip(await lines(ctx, i.kind, i.doc)),
});
export const addLine = defineAction({
  id: 'stock.line.add', title: 'Add line', permission: 'stock:write', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ kind: kindIn, doc: z.string().regex(/^\d+$/), itemCode: z.string().min(1).max(40), qty: z.union([z.number(), z.string()]) }), output: linesOut,
  expose: { http: { method: 'POST', path: '/api/v1/stock/lines/:kind/:doc' }, mcp: true },
  evidence: { objectType: 'stock.document', objectId: (i) => `${i.kind}:${i.doc}` },
  async handler(ctx, i) {
    const d = await doc(ctx, i.kind, i.doc, true);
    rule(() => assertDraft(d.status));
    const qty = rule(() => checkQty(i.qty));
    const item = (await sql<{ item_id: string }>`SELECT item_id FROM stock_items WHERE tenant_id = ${ctx.tenant.id} AND code = ${i.itemCode.toUpperCase()} AND archived_at IS NULL`.execute(ctx.data.tx)).rows[0];
    if (!item) throw Errors.validation(MSG.unknownItem(i.itemCode), { fields: { itemCode: MSG.unknownItem(i.itemCode) } });
    const next = Number((await sql<{ n: number }>`SELECT coalesce(max(line_no), 0) + 1 n FROM stock_doc_lines WHERE doc_kind = ${i.kind} AND doc_id = ${i.doc}`.execute(ctx.data.tx)).rows[0].n);
    await sql`INSERT INTO stock_doc_lines (tenant_id, doc_kind, doc_id, line_no, item_id, qty, created_by) VALUES (${ctx.tenant.id}, ${i.kind}, ${i.doc}, ${next}, ${item.item_id}, ${qty}, ${ctx.actor.id})`.execute(ctx.data.tx);
    await logActivity(ctx.data.tx, ctx.tenant.id, `stock.${i.kind}`, i.doc, 'update', ctx.actor.id, { data: { line: next, item: i.itemCode, qty } });
    return strip(await lines(ctx, i.kind, i.doc));
  },
});
export const removeLine = defineAction({
  id: 'stock.line.remove', title: 'Remove line', permission: 'stock:write', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
  input: z.object({ kind: kindIn, doc: z.string().regex(/^\d+$/), lineNo: z.coerce.number().int().positive() }), output: linesOut,
  expose: { http: { method: 'DELETE', path: '/api/v1/stock/lines/:kind/:doc/:lineNo' }, mcp: true },
  evidence: { objectType: 'stock.document', objectId: (i) => `${i.kind}:${i.doc}` },
  async handler(ctx, i) {
    const d = await doc(ctx, i.kind, i.doc, true);
    rule(() => assertDraft(d.status));
    const r = await sql`DELETE FROM stock_doc_lines WHERE doc_kind = ${i.kind} AND doc_id = ${i.doc} AND line_no = ${i.lineNo}`.execute(ctx.data.tx);
    if (!Number(r.numAffectedRows ?? 0)) throw Errors.notFound(`line ${i.lineNo}`);
    return strip(await lines(ctx, i.kind, i.doc));
  },
});

function post(kind: DocKind, title: string) {
  return defineAction({
    id: `stock.${kind}.post`, title, permission: 'stock:write', effect: 'write', idempotency: 'required', sideEffects: ['documents'],
    input: z.object({ id: z.string().regex(/^\d+$/) }), output: z.object({ id: z.string(), status: z.string(), movements: z.number() }),
    expose: { http: { method: 'POST', path: `/api/v1/stock/${kind}s/:id/post` }, mcp: true },
    evidence: { objectType: `stock.${kind}`, objectId: (i) => i.id },
    async handler(ctx, i) {
      const d = await doc(ctx, kind, i.id, true);
      rule(() => assertDraft(d.status));
      const ls = (await lines(ctx, kind, i.id)).raw;
      rule(() => assertHasLines(ls.length));
      const ids = [...new Set(ls.map((l) => l.item_id))].sort();
      // lock the items in a fixed order: two issues of the same item cannot both pass the stock check
      const held = (await sql<{ item_id: string; on_hand: string }>`SELECT item_id, on_hand::text FROM stock_items WHERE tenant_id = ${ctx.tenant.id} AND item_id = ANY(${ids}) ORDER BY item_id FOR UPDATE`.execute(ctx.data.tx)).rows;
      if (kind === 'issue') rule(() => checkIssue(ls.map((l) => ({ itemId: l.item_id, code: l.code, qty: Number(l.qty) })), new Map(held.map((h) => [h.item_id, Number(h.on_hand)]))));
      await sql`SELECT set_config('stock.posting', 'on', true)`.execute(ctx.data.tx);
      for (const l of ls) {
        await sql`INSERT INTO stock_movements (tenant_id, item_id, move_date, doc_kind, doc_id, doc_code, qty_in, qty_out, created_by)
          VALUES (${ctx.tenant.id}, ${l.item_id}, ${d.doc_date}::date, ${kind}, ${i.id}, ${d.code}, ${kind === 'receipt' ? l.qty : 0}, ${kind === 'issue' ? l.qty : 0}, ${ctx.actor.id})`.execute(ctx.data.tx);
        await sql`UPDATE stock_items SET on_hand = on_hand ${kind === 'receipt' ? sql`+` : sql`-`} ${l.qty}::numeric, updated_at = now() WHERE tenant_id = ${ctx.tenant.id} AND item_id = ${l.item_id}`.execute(ctx.data.tx);
      }
      await sql`UPDATE ${sql.table(TABLE[kind])} SET status = 'posted', posted_by = ${ctx.actor.name || ctx.actor.id}, updated_at = now() WHERE id = ${i.id}`.execute(ctx.data.tx);
      await logActivity(ctx.data.tx, ctx.tenant.id, `stock.${kind}`, i.id, 'update', ctx.actor.id, { data: { status: 'posted', lines: ls.length } });
      await ctx.events.emit(`stock.${kind}.posted`, { code: d.code, lines: ls.map((l) => ({ itemId: l.item_id, qty: Number(l.qty) })) }, { subject: `stock.${kind}:${i.id}` });
      return { id: i.id, status: 'posted', movements: ls.length };
    },
  });
}
export const postReceipt = post('receipt', 'Post receipt');
export const postIssue = post('issue', 'Post issue');

export const ItemsScreen = defineScreen({ entity: 'stock.item', label: 'Items', views: ['list', 'form', 'detail'], searchable: ['code', 'name'], columns: ['code', 'name', 'unit', 'warehouse', 'on_hand'], actions: ['create', 'update', 'archive'], export: true, import: true, activities: true, menu: { group: 'stock', label: 'Items', order: 10 } });
export const ReceiptsScreen = defineScreen({ entity: 'stock.receipt', label: 'Receipts', views: ['list', 'form', 'detail'], searchable: ['code', 'supplier'], filters: ['status', 'doc_date'], columns: ['code', 'doc_date', 'warehouse', 'supplier', 'status', 'posted_by'], actions: ['create', 'update', 'archive', postReceipt], export: true, activities: true, menu: { group: 'stock', label: 'Receipts', order: 20 } });
export const IssuesScreen = defineScreen({ entity: 'stock.issue', label: 'Issues', views: ['list', 'form', 'detail'], searchable: ['code', 'reason'], filters: ['status', 'doc_date'], columns: ['code', 'doc_date', 'warehouse', 'reason', 'status', 'posted_by'], actions: ['create', 'update', 'archive', postIssue], export: true, activities: true, menu: { group: 'stock', label: 'Issues', order: 30 } });
export const StockCardScreen = defineScreen({ entity: 'stock.card', label: 'Stock card', views: ['list'], searchable: ['item_code'], filters: ['item_code', 'move_date'], columns: ['item_code', 'move_date', 'document', 'qty_in', 'qty_out', 'balance'], export: true, menu: { group: 'stock', label: 'Stock card', order: 40 } });

export const MODULE_ACTIONS: AnyActionDef[] = [...Object.values(Item.actions), ...Object.values(Receipt.actions), ...Object.values(Issue.actions), ...Object.values(StockCard.actions), listLines, addLine, removeLine, postReceipt, postIssue] as AnyActionDef[];
