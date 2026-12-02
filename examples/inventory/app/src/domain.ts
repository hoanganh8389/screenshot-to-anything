/**
 * Business rules of the stock app, as confirmed in ../spec/business-doc.md. Pure functions, checked by the unit
 * tests against the numbers seen on the screenshots. Quantities are whole numbers in this version (BR-8).
 */
export type DocKind = 'receipt' | 'issue';
export const MSG = {
  exceeds: (onHand: number, code: string) => `Quantity exceeds stock on hand (${onHand}) for ${code}.`,
  locked: 'Posted receipts and issues cannot be edited.',
  noLines: 'A document needs at least one line before it is posted.',
  qty: 'Quantity is a whole number greater than 0.',
  onHand: 'On hand comes from posted receipts and issues; nobody types it.',
  status: 'Status changes only by Post receipt or Post issue.',
  newDraft: 'A new document is always a draft.',
  unknownItem: (code: string) => `Item ${code} is not in the item list.`,
} as const;

export class RuleError extends Error {
  rule: string; field?: string;
  constructor(rule: string, message: string, field?: string) { super(message); this.rule = rule; this.field = field; }
}

/** BR-8: a line quantity is a whole number > 0 (text or number in, number out). */
export function checkQty(qty: unknown): number {
  const s = typeof qty === 'number' ? String(qty) : String(qty ?? '').trim();
  if (!/^\d+$/.test(s) || Number(s) <= 0 || !Number.isSafeInteger(Number(s))) throw new RuleError('BR-8', MSG.qty, 'qty');
  return Number(s);
}

/** BR-2 / BR-3: only a draft changes; posting needs a line. */
export function assertDraft(status: string): void { if (status !== 'draft') throw new RuleError('BR-2', MSG.locked); }
export function assertHasLines(n: number): void { if (n < 1) throw new RuleError('BR-2', MSG.noLines); }

/**
 * BR-3: an issue is refused when, for some item, the quantity issued is more than on hand. Several lines of the
 * same item are added up first. Returns nothing when the issue may be posted.
 */
export function checkIssue(lines: Array<{ itemId: string; code: string; qty: number }>, onHand: ReadonlyMap<string, number>): void {
  const want = new Map<string, { code: string; qty: number }>();
  for (const l of lines) { const w = want.get(l.itemId) ?? { code: l.code, qty: 0 }; w.qty += l.qty; want.set(l.itemId, w); }
  for (const [itemId, w] of want) {
    const have = onHand.get(itemId) ?? 0;
    if (w.qty > have) throw new RuleError('BR-3', MSG.exceeds(have, w.code), 'qty');
  }
}

/** BR-1: running balance of the stock card, movements in date order (then entry order). */
export function balances(moves: Array<{ qtyIn: number; qtyOut: number }>): number[] {
  let b = 0;
  return moves.map((m) => (b += m.qtyIn - m.qtyOut));
}
