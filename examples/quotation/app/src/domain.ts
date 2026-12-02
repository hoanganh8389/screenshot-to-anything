/**
 * Business rules of the quotation app, as confirmed in ../spec/business-doc.md. Pure functions, no database:
 * the actions call them, the unit tests check them against the numbers seen on the screenshots.
 * Money is exact: decimal strings → BigInt, never floating point. VND has no decimals (BR-3).
 */
export type Status = 'nhap' | 'da-gui' | 'thang' | 'thua';
export const STATUS_LABELS: Record<Status, string> = { nhap: 'Nháp', 'da-gui': 'Đã gửi', thang: 'Thắng', thua: 'Thua' };

export const MSG = {
  discount: 'Chiết khấu không được vượt quá 30%.',
  locked: 'Báo giá đã gửi khách hàng. Không sửa được nội dung.',
  noLines: 'Báo giá chưa có dòng nào nên chưa gửi được.',
  noPrice: (code: string) => `Mặt hàng ${code} chưa có trong Bảng giá hoặc chưa có giá.`,
  winLose: 'Chỉ đánh dấu thắng hoặc thua được báo giá Đã gửi.',
  archive: 'Chỉ lưu trữ được báo giá Nháp.',
  validUntil: 'Hiệu lực đến không được trước Ngày báo giá.',
  status: 'Trạng thái chỉ đổi bằng nút Gửi khách hàng, Đánh dấu thắng hoặc Đánh dấu thua.',
  total: 'Tổng tiền do app tính từ các dòng, không gõ tay.',
} as const;

export class RuleError extends Error {
  rule: string; field?: string;
  constructor(rule: string, message: string, field?: string) { super(message); this.rule = rule; this.field = field; }
}

const SCALE = 10n ** 6n;
/** Decimal string or number → BigInt scaled by 10^6. */
export function toScaled(v: string | number): bigint {
  const s = typeof v === 'number' ? v.toFixed(6) : v.trim();
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) throw new RuleError('INPUT', `"${v}" is not a number`);
  const n = BigInt(m[2]) * SCALE + BigInt((m[3] ?? '').padEnd(6, '0').slice(0, 6) || '0');
  return m[1] ? -n : n;
}
/** Round to whole đồng, half away from zero. */
function roundToUnit(n: bigint, scale: bigint): string {
  const neg = n < 0n, a = neg ? -n : n;
  let q = a / scale;
  if ((a % scale) * 2n >= scale) q += 1n;
  return (neg && q ? '-' : '') + q.toString();
}

/** BR-4 (EV-122): discount percent from 0 to 30, 30 allowed. */
export function checkDiscount(discount: string | number): void {
  const d = toScaled(discount);
  if (d < 0n || d > 30n * SCALE) throw new RuleError('BR-4', MSG.discount, 'discount');
}

/** BR-3 (EV-207): amount = qty × unit price × (1 − discount / 100), rounded to whole đồng. */
export function lineAmount(qty: string | number, unitPrice: string | number, discount: string | number): string {
  checkDiscount(discount);
  const q = toScaled(qty), p = toScaled(unitPrice), d = toScaled(discount);
  if (q <= 0n) throw new RuleError('INPUT', 'Số lượng phải lớn hơn 0.', 'qty');
  // q·p·(100·SCALE − d) / 100 carries SCALE^3 · 100
  return roundToUnit(q * p * (100n * SCALE - d), SCALE * SCALE * SCALE * 100n);
}

/** BR-2 (EV-206): total = sum of line amounts. */
export function quotationTotal(amounts: Array<string | number>): string {
  return roundToUnit(amounts.reduce((s: bigint, a) => s + toScaled(a), 0n), SCALE);
}

/** BR-1 (EV-201): valid until defaults to quote date + 15 days and may not be before the quote date. */
export const DEFAULT_VALIDITY_DAYS = 15;
export function validUntil(quoteDate: string, given?: string | null): string {
  const d = new Date(`${quoteDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new RuleError('INPUT', `"${quoteDate}" is not a date`, 'quote_date');
  if (given) { if (given < quoteDate) throw new RuleError('BR-1', MSG.validUntil, 'valid_until'); return given; }
  d.setUTCDate(d.getUTCDate() + DEFAULT_VALIDITY_DAYS);
  return d.toISOString().slice(0, 10);
}

/** BR-9: the unit price comes from the price list; no price or price 0 → refused. */
export function priceOf(itemCode: string, price: string | null | undefined): string {
  if (price === null || price === undefined || toScaled(price) <= 0n) throw new RuleError('BR-9', MSG.noPrice(itemCode), 'itemCode');
  return price;
}

/** BR-5: only a draft can change. */
export function assertEditable(status: Status): void {
  if (status !== 'nhap') throw new RuleError('BR-5', MSG.locked);
}

/** Workflow with guards BR-8 (send needs a line) and BR-11 (won / lost only from sent). */
export const TRANSITIONS: Record<'send' | 'win' | 'lose', { from: Status; to: Status }> = { send: { from: 'nhap', to: 'da-gui' }, win: { from: 'da-gui', to: 'thang' }, lose: { from: 'da-gui', to: 'thua' } };
export function checkTransition(verb: keyof typeof TRANSITIONS, from: Status, lineCount: number): Status {
  const t = TRANSITIONS[verb];
  if (verb === 'send') { if (from !== 'nhap') throw new RuleError('BR-5', MSG.locked); if (lineCount < 1) throw new RuleError('BR-8', MSG.noLines); }
  else if (from !== 'da-gui') throw new RuleError('BR-11', MSG.winLose);
  return t.to;
}
