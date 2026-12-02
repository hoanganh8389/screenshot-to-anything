/**
 * Capture notes: what the person who took the screenshots says about them. Optional, markdown, one table:
 *
 *   # Capture notes
 *   App: Sales desk
 *   Data: synthetic            (synthetic | sanitized | real)
 *   | File | Screen | State | Role | Action | Next | Note |
 *   | 01-list.png | Quotations | list | Salesperson | | | |
 *   | 03-detail.png | Quotation | detail | Salesperson | Send to customer | 05-sent.png | same quotation BG-0001 |
 *
 * A row with Action and Next is an explicit transition (the person saw it happen). Anything the reader infers
 * from the pictures alone is a hypothesis and is kept apart from these.
 */
export const STATES = ['list', 'create', 'edit', 'detail', 'error', 'empty', 'loading', 'after-action', 'report', 'other'] as const;
export type CaptureState = (typeof STATES)[number];
export type DataKind = 'synthetic' | 'sanitized' | 'real' | 'unknown';

export interface NoteRow { file: string; screen?: string; state?: CaptureState; role?: string; action?: string; next?: string; note?: string; line: number }
export interface CaptureNotes { app?: string; data: DataKind; rows: NoteRow[]; problems: Array<{ line: number; message: string }> }

const HEAD: Record<string, keyof NoteRow> = {
  file: 'file', 'tệp': 'file', 'ảnh': 'file', screen: 'screen', 'màn': 'screen', 'màn hình': 'screen', state: 'state', 'trạng thái': 'state',
  role: 'role', 'vai trò': 'role', 'người dùng': 'role', action: 'action', 'thao tác': 'action', next: 'next', 'kết quả': 'next', 'màn sau': 'next', note: 'note', notes: 'note', 'ghi chú': 'note',
};
const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export function parseNotes(md: string): CaptureNotes {
  const out: CaptureNotes = { data: 'unknown', rows: [], problems: [] };
  let cols: Array<keyof NoteRow | null> | null = null;
  md.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    const kv = /^\s*(app|ứng dụng|data|dữ liệu)\s*:\s*(.+?)\s*$/i.exec(raw);
    if (kv && !raw.trim().startsWith('|')) {
      const k = kv[1].toLowerCase();
      if (k === 'app' || k === 'ứng dụng') out.app = kv[2];
      else {
        const v = kv[2].toLowerCase();
        out.data = /synthetic|mẫu|giả lập/.test(v) ? 'synthetic' : /sanitized|đã che|đã làm sạch/.test(v) ? 'sanitized' : /real|thật/.test(v) ? 'real' : 'unknown';
      }
      return;
    }
    if (!raw.trim().startsWith('|')) { cols = null; return; }
    const c = cells(raw);
    if (c.every((x) => /^:?-{2,}:?$/.test(x))) return;
    if (!cols) { cols = c.map((h) => HEAD[h.toLowerCase()] ?? null); if (!cols.includes('file')) { out.problems.push({ line, message: 'table without a File column' }); cols = null; } return; }
    const row: NoteRow = { file: '', line };
    cols.forEach((k, j) => { if (k && k !== 'line' && c[j]) (row as any)[k] = c[j]; });
    if (!row.file) return;
    if (row.state && !(STATES as readonly string[]).includes(row.state)) { out.problems.push({ line, message: `unknown state "${row.state}" (use ${STATES.join(', ')})` }); delete row.state; }
    if ((row.action && !row.next) || (!row.action && row.next)) out.problems.push({ line, message: `${row.file}: Action and Next go together (an explicit transition needs both)` });
    out.rows.push(row);
  });
  return out;
}

export const NOTES_TEMPLATE: string = `# Capture notes

App: <name of the software you use>
Data: synthetic

<!-- Data: synthetic (made-up demo data) | sanitized (real screens, private data masked) | real (do not publish).
     One row per screenshot, in the order you took them. State: list, create, edit, detail, error, empty, loading,
     after-action, report, other. Write Action + Next only when you saw it happen: "pressed Send, got 05-sent.png". -->

| File | Screen | State | Role | Action | Next | Note |
| --- | --- | --- | --- | --- | --- | --- |
| 01-list.png | Orders | list | Sales | | | |
| 02-new.png | New order | create | Sales | Save | 03-detail.png | |
| 03-detail.png | Order | detail | Sales | | | same order as 02, synthetic number DEMO-1 |
`;
