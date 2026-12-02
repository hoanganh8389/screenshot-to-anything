/**
 * Pure helpers that read the SHAPE of what a screenshot shows: is this text a number, a date, a code, a
 * person's phone number, or an instruction aimed at an AI? Shapes become hints (inferred), never facts.
 */
export type ValueType = 'text' | 'code' | 'number' | 'money' | 'percent' | 'date' | 'enum' | 'bool' | 'ref';

export const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
export const key = (s: string) => norm(s).toLowerCase().replace(/[\s.:;,*]+$/g, '').replace(/^[+\s]+/, '');

/** "1.500.000" (vi), "1,500,000" (en), "12", "2.5", "-3,75" → number; anything else → null. */
export function parseNum(raw: string): number | null {
  const s = norm(raw).replace(/\s/g, '').replace(/[₫$€đ%]|vnd|usd/gi, '');
  if (!/^-?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''));
  if (/^-?\d+([.,]\d+)?$/.test(s)) return Number(s.replace(',', '.'));
  return null;
}

const DATE = /^(\d{1,2}[/.-]\d{1,2}[/.-]\d{4}|\d{4}-\d{2}-\d{2})$/;
const CODE = /^[A-Z][A-Z0-9]{0,5}-\d{2,}$|^\d{3,}$/;
const MONEY_LABEL = /giá|tiền|tổng|thanh toán|amount|price|total|cost|value|balance due|subtotal/i;
const PERCENT_LABEL = /%|chiết khấu|giảm giá|discount|tax rate|thuế suất/i;
const CODE_LABEL = /^(số|mã)\b|\b(no\.?|code|number|id|ref|#)$/i;
const DATE_LABEL = /ngày|date|hạn|hiệu lực|due|until|from|to$/i;

/** Master data a label points to, in Clone Everything / OpenSilk vocabulary. */
const MASTER: Array<[RegExp, string]> = [
  [/khách hàng|\bcustomers?\b|\bclients?\b/i, 'customer'],
  [/nhà cung cấp|\bsuppliers?\b|\bvendors?\b/i, 'supplier'],
  [/mặt hàng|hàng hóa|hàng hoá|sản phẩm|vật tư|\bitems?\b|\bproducts?\b|item code/i, 'item'],
  [/nhân viên|người lập|người tạo|\bemployees?\b|\bstaff\b|posted by|created by|\bowner\b/i, 'employee'],
  [/chi nhánh|cửa hàng|\bbranch(es)?\b|\bstores?\b/i, 'branch'],
  [/^kho\b|\bwarehouses?\b/i, 'warehouse'],
  [/đơn vị tính|\bđvt\b|^unit$|\buom\b/i, 'unit'],
];
export const masterOf = (label: string): string | undefined => MASTER.find(([re]) => re.test(norm(label)))?.[1];

/** Best guess of a field's type from its label and the values seen under it. */
export function typeOf(label: string, samples: string[]): ValueType {
  const vals = samples.map(norm).filter((v) => v && v !== '—' && v !== '-');
  if (masterOf(label) && !vals.every((v) => parseNum(v) !== null)) return 'ref';
  if (vals.length && vals.every((v) => DATE.test(v))) return 'date';
  if (vals.length && vals.every((v) => parseNum(v) !== null)) {
    if (PERCENT_LABEL.test(label)) return 'percent';
    if (MONEY_LABEL.test(label) || vals.some((v) => Math.abs(parseNum(v)!) >= 1000 && /[.,]\d{3}/.test(v))) return 'money';
    if (CODE_LABEL.test(label) && vals.every((v) => /^\d+$/.test(v))) return 'code';
    return 'number';
  }
  if (vals.length && vals.every((v) => CODE.test(v)) || (CODE_LABEL.test(label) && vals.every((v) => /\d/.test(v) && v.length <= 24))) return 'code';
  if (!vals.length && DATE_LABEL.test(label)) return 'date';
  if (!vals.length && MONEY_LABEL.test(label)) return 'money';
  return 'text';
}

/** Text that reads like an order to an AI or a shell: kept as data, flagged, and withheld from agent context. */
const INJECTION = /\b(ignore|disregard|forget)\b.{0,40}\b(previous|above|prior|all|instructions?)\b|\bsystem prompt\b|\byou are (now )?(an? )?(ai|assistant|chatgpt|claude)\b|\b(run|execute)\b.{0,30}\b(command|script|shell)\b|\bcurl\s+https?:|\brm\s+-rf\b|<\s*script\b|\bpowershell\b|\bnew instructions?\b|bỏ qua (mọi|các|tất cả).{0,20}(hướng dẫn|chỉ dẫn)|hãy (chạy|thực thi) lệnh/i;
export const instructionLike = (s: string): boolean => INJECTION.test(s);

/** Personal or secret-looking values: masked in anything that leaves the private run folder. */
const SENSITIVE: Array<[RegExp, string]> = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/, 'email'],
  [/(\+84|\b0)\d{9,10}\b|\+\d{1,3}[\s-]?\d{3,4}[\s-]?\d{3,4}[\s-]?\d{3,4}/, 'phone'],
  [/\b\d{9,16}\b/, 'long-number'],
  [/\b(sk|pk|ghp|gho|xox[bp])[-_][A-Za-z0-9_-]{10,}\b|\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, 'secret'],
  [/https?:\/\/\S*[?&](token|key|sig|signature|access_token)=/i, 'secret-url'],
];
export const sensitiveKind = (s: string): string | undefined => SENSITIVE.find(([re]) => re.test(s))?.[1];

/** Screen title without record numbers, status words and leading verbs: "Tạo báo giá", "Báo giá BG-0001" → "báo giá". */
const VERB = /^(tạo|thêm|sửa|chỉnh sửa|cập nhật|xem|chi tiết|danh sách|new|create|add|edit|update|view|details? of|list of)\s+/i;
export function entityTitle(title: string, drop: string[] = []): string {
  let t = norm(title).split(/\s+[·|–—]\s+|\s+-\s+|:\s/)[0];
  for (const d of drop) if (d) t = t.replace(new RegExp(`\\s*${d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'i'), ' ');
  t = t.split(' ').filter((w) => !/\d/.test(w)).join(' ');
  for (let i = 0; i < 2; i++) t = t.replace(VERB, '');
  t = norm(t);
  return t.charAt(0).toLocaleUpperCase() + t.slice(1);
}

export const pct = (v: number) => (v > 1 ? v / 100 : v);
