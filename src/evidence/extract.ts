/**
 * extract: turn observations (what a reader saw) into evidence (what is known, with a status and a source),
 * a screen map, workflow candidates, formula hypotheses, a compact context for the agent and an audit.
 *
 * Status vocabulary:
 *   observed     a region read on a screenshot, or a transition the person wrote in the capture notes
 *   inferred     a guess built from observed evidence (a field type, a formula consistent with every row)
 *   confirmed    set only by `spec` after a person confirmed the business document that cites it
 *   unknown      something the screenshots cannot tell (asked as a question)
 *   rejected     dropped: duplicate, out of the image, or contradicted
 *   conflicting  two sources disagree (kept, both cited, asked as a question)
 * A reader's confidence is stored as given; it never turns an observation into a confirmation.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validate } from '../schema.ts';
import { RefusedError } from '../image/probe.ts';
import { coverageOf } from '../inspect/inspect.ts';
import type { Manifest, CaptureProfile, Coverage } from '../inspect/inspect.ts';
import { norm, key, parseNum, typeOf, masterOf, entityTitle, instructionLike, sensitiveKind, pct } from './values.ts';
import type { ValueType } from './values.ts';

export type Status = 'observed' | 'inferred' | 'confirmed' | 'unknown' | 'rejected' | 'conflicting';
type Component = 'app-title' | 'banner' | 'nav' | 'heading' | 'button' | 'link' | 'tab' | 'column' | 'cell' | 'field-label' | 'input' | 'value' | 'badge' | 'alert' | 'search' | 'filter' | 'pager' | 'total-label' | 'total-value' | 'empty-state' | 'checkbox' | 'other';

export interface Region { bbox: number[]; component: Component; text: string; confidence?: number; row?: number; candidate?: { entity?: string; field?: string; action?: string; valueType?: string } }
export interface Observations {
  schema: 's2a_observations@1';
  producer: { kind: 'agent' | 'ocr' | 'human' | 'fixture'; name: string; model?: string; version?: string; date?: string; remote?: boolean };
  images: Array<{ image: string; sha256?: string; screen?: { title?: string; kind?: string; state?: string; role?: string }; regions: Region[] }>;
  transitions?: Array<{ from: string; action: string; to: string; basis: 'capture-note' | 'visual' }>;
}

export interface Evidence {
  id: string;
  kind: 'region' | 'field' | 'formula' | 'total' | 'transition' | 'state-value' | 'message';
  status: Status;
  image?: string;
  imageSha256?: string;
  bbox?: number[];
  coords?: 'px-top-left';
  component?: Component;
  text: string;
  row?: number;
  screen?: string;
  candidate?: Region['candidate'];
  basis?: string[];
  method: string;
  confidence?: number;
  flags?: string[];
  note?: string;
}
export interface EvidenceFile { schema: 's2a_evidence@1'; note: string; producer: Observations['producer']; evidence: Evidence[] }

export interface Field { label: string; valueType: ValueType; master?: string; required: boolean; samples: number; evidence: string[] }
export interface Table { columns: Field[]; rows: number; evidence: string[] }
export interface Screen {
  id: string; entity: string; title: string; kind: 'list' | 'form' | 'detail' | 'report' | 'other'; images: string[]; states: string[]; roles: string[];
  fields: Field[]; tables: Table[]; actions: Array<{ label: string; evidence: string[] }>; filters: Array<{ label: string; evidence: string[] }>;
  search: Array<{ label: string; evidence: string[] }>; messages: Array<{ text: string; kind: 'alert' | 'empty-state'; state: string | null; evidence: string[] }>;
  stateValues: Array<{ label: string; evidence: string[] }>; totals: Array<{ label: string; evidence: string[] }>;
}
export interface ScreenMap { schema: 's2a_screen_map@1'; app: string | null; nav: Array<{ label: string; evidence: string[] }>; screens: Screen[] }
export interface Transition { id: string; from: string; to: string; action: string; fromState: string | null; toState: string | null; basis: 'capture-note' | 'visual'; status: Status; evidence: string[] }
export interface Workflow { schema: 's2a_workflow_candidates@1'; transitions: Transition[]; stateValues: Array<{ entity: string; values: string[]; evidence: string[] }>; unresolved: string[] }
export interface Hypothesis { id: string; screen: string; entity: string; table: boolean; target: string; expression: string; rows: number; tolerance: string; evidence: string[] }
export interface AuditFinding { level: 'error' | 'warn' | 'info'; code: string; message: string; evidence?: string[] }
export interface AuditReport { schema: 's2a_audit@1'; ok: boolean; counts: Record<string, number>; findings: AuditFinding[] }
export interface ContextPack {
  schema: 's2a_business_context@1'; note: string; app: string | null; data: string;
  screens: Array<{ id: string; entity: string; title: string; kind: string; states: string[]; fields: Array<{ label: string; type: ValueType; master?: string; required?: boolean }>; tables: Array<{ columns: Array<{ label: string; type: ValueType; master?: string }>; rows: number }>; actions: string[]; filters: string[]; messages: string[]; stateValues: string[] }>;
  hypotheses: Array<{ id: string; entity: string; expression: string; rows: number }>;
  transitions: Array<{ from: string; action: string; to: string; basis: string }>;
  unknowns: string[];
}
export interface Extraction { evidence: EvidenceFile; screenMap: ScreenMap; workflow: Workflow; hypotheses: Hypothesis[]; audit: AuditReport; context: ContextPack; coverage: Coverage }

const SCREEN_KIND: Record<string, Screen['kind']> = { list: 'list', empty: 'list', create: 'form', edit: 'form', error: 'form', detail: 'detail', 'after-action': 'detail', report: 'report' };
const iou = (a: number[], b: number[]) => {
  const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])), y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const i = x * y, u = a[2] * a[3] + b[2] * b[3] - i; return u > 0 ? i / u : 0;
};
const cx = (b: number[]) => b[0] + b[2] / 2, cy = (b: number[]) => b[1] + b[3] / 2;
/** dd/mm/yyyy (as shown on Vietnamese screens) or yyyy-mm-dd → day number; anything else → null. */
const toDay = (s?: string): number | null => {
  if (!s) return null;
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s.trim());
  if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]) / 864e5;
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : null;
};

/** Read observations against the run folder, write every evidence file, return them. */
export function extract(runDir: string, obs: Observations): Extraction {
  const errs = validate('observations.schema.json', obs);
  if (errs.length) throw new RefusedError('S2A-OBSERVATIONS', `observations do not match contracts/observations.schema.json: ${errs.slice(0, 5).join('; ')}`);
  const manifest: Manifest = JSON.parse(readFileSync(join(runDir, 'manifest.json'), 'utf8'));
  const profile: CaptureProfile = JSON.parse(readFileSync(join(runDir, 'capture-profile.json'), 'utf8'));
  const findings: AuditFinding[] = [];
  const evidence: Evidence[] = [];
  const method = `${obs.producer.kind}:${obs.producer.name}${obs.producer.model ? ` (${obs.producer.model})` : ''}`;
  let n = 0;
  const nextId = () => `EV-${String(++n).padStart(3, '0')}`;
  const add = (e: Omit<Evidence, 'id'>) => { const x = { id: nextId(), ...e } as Evidence; evidence.push(x); return x; };

  if (obs.producer.remote && manifest.data === 'real' && !manifest.images.every((i) => i.derived?.redactionConfirmed)) {
    findings.push({ level: 'warn', code: 'S2A-REMOTE-REAL', message: 'the notes say the screenshots hold real data and the reader was a remote model; keep the run private and prefer redacted images next time' });
  }
  const seenImages = new Set<string>();
  const regionEv = new Map<string, Array<{ ev: Evidence; r: Region }>>();
  for (const im of obs.images) {
    const m = manifest.images.find((i) => i.id === im.image);
    if (!m) { findings.push({ level: 'error', code: 'S2A-IMAGE-UNKNOWN', message: `${im.image} is not in manifest.json` }); continue; }
    if (seenImages.has(im.image)) { findings.push({ level: 'warn', code: 'S2A-IMAGE-TWICE', message: `${im.image} is described twice; the second description is kept as extra regions` }); }
    seenImages.add(im.image);
    const shown = m.derived?.redactionConfirmed ? m.derived.sha256 : m.sha256;
    if (im.sha256 && im.sha256 !== m.sha256 && im.sha256 !== m.derived?.sha256) { findings.push({ level: 'error', code: 'S2A-IMAGE-HASH', message: `${im.image}: observations were made on a different image (sha256 does not match)` }); continue; }
    if (m.derived?.redactionConfirmed && im.sha256 === m.sha256) findings.push({ level: 'error', code: 'S2A-UNREDACTED', message: `${im.image}: observations were made on the original, not on the confirmed redacted image` });
    if (m.derived?.redactionConfirmed && !im.sha256) findings.push({ level: 'warn', code: 'S2A-REDACTION-UNPROVEN', message: `${im.image}: no sha256, so nothing proves the reader saw the redacted image` });
    const list: Array<{ ev: Evidence; r: Region }> = [];
    for (const r0 of im.regions) {
      const r: Region = { ...r0, text: norm(r0.text) };
      const flags: string[] = [];
      let status: Status = 'observed';
      let note: string | undefined;
      if (r.bbox.length !== 4 || r.bbox.some((v) => !Number.isFinite(v)) || r.bbox[2] <= 0 || r.bbox[3] <= 0) { status = 'rejected'; note = 'bbox is not [x, y, width, height]'; }
      else if (r.bbox[0] < -2 || r.bbox[1] < -2 || r.bbox[0] + r.bbox[2] > m.width + 2 || r.bbox[1] + r.bbox[3] > m.height + 2) { status = 'rejected'; note = `bbox outside the ${m.width}x${m.height} image`; }
      if (r.component === 'field-label' && /\*\s*$/.test(r.text)) { r.text = norm(r.text.replace(/\s*\*\s*$/, '')); flags.push('required-marker'); }
      if (instructionLike(r.text)) { flags.push('instruction-like'); findings.push({ level: 'warn', code: 'S2A-INJECTION', message: `${im.image}: text that reads like an instruction was found on the screenshot; it is kept as data and withheld from the agent context` }); }
      const sens = sensitiveKind(r.text);
      if (sens) flags.push(`sensitive:${sens}`);
      const dup = list.find((x) => x.ev.status !== 'rejected' && x.r.component === r.component && key(x.r.text) === key(r.text) && iou(x.r.bbox, r.bbox) > 0.7);
      if (dup && status !== 'rejected') { status = 'rejected'; note = `duplicate of ${dup.ev.id}`; }
      const ev = add({ kind: 'region', status, image: im.image, imageSha256: im.sha256 ?? shown, bbox: r.bbox, coords: 'px-top-left', component: r.component, text: r.text, ...(r.row !== undefined ? { row: r.row } : {}), ...(r.candidate ? { candidate: r.candidate } : {}), method, ...(r.confidence !== undefined ? { confidence: r.confidence } : {}), ...(flags.length ? { flags } : {}), ...(note ? { note } : {}) });
      if (status === 'rejected' && note && !note.startsWith('duplicate')) findings.push({ level: 'warn', code: 'S2A-BBOX', message: `${ev.id} (${im.image}): ${note}`, evidence: [ev.id] });
      if (status !== 'rejected') list.push({ ev, r });
    }
    regionEv.set(im.image, [...(regionEv.get(im.image) ?? []), ...list]);
  }
  for (const m of manifest.images) if (!seenImages.has(m.id)) findings.push({ level: 'warn', code: 'S2A-IMAGE-UNREAD', message: `${m.id} (${m.file}) has no observations` });
  const shaCount = new Map<string, string[]>();
  for (const m of manifest.images) shaCount.set(m.sha256, [...(shaCount.get(m.sha256) ?? []), m.id]);
  for (const ids of shaCount.values()) if (ids.length > 1) findings.push({ level: 'info', code: 'S2A-DUPLICATE-IMAGE', message: `${ids.join(', ')} are the same file` });

  // ---- screens: group images by (entity title, kind) ----
  const groups = new Map<string, { title: string; entity: string; kind: Screen['kind']; images: string[]; states: Set<string>; roles: Set<string> }>();
  const imageState = new Map<string, string | null>();
  for (const im of obs.images) {
    if (!manifest.images.some((m) => m.id === im.image)) continue;
    const prof = profile.images.find((p) => p.id === im.image);
    const regs = regionEv.get(im.image) ?? [];
    const heading = regs.find((x) => x.r.component === 'heading')?.r.text;
    const title = prof?.screen ?? im.screen?.title ?? heading ?? im.image;
    const noteState = prof?.state ?? null, obsState = im.screen?.state ?? null;
    if (noteState && obsState && noteState !== obsState) findings.push({ level: 'warn', code: 'S2A-STATE-CONFLICT', message: `${im.image}: capture notes say "${noteState}", the reader saw "${obsState}"; the notes win` });
    const state = noteState ?? obsState;
    imageState.set(im.image, state);
    const kind: Screen['kind'] = (im.screen?.kind && ['list', 'form', 'detail', 'report'].includes(im.screen.kind) ? im.screen.kind as Screen['kind'] : undefined) ?? (state ? SCREEN_KIND[state] : undefined) ?? 'other';
    const badges = regs.filter((x) => x.r.component === 'badge').map((x) => x.r.text);
    const entity = entityTitle(heading ?? title, badges) || entityTitle(title, badges) || title;
    const k = `${key(entity)}|${kind}`;
    const g = groups.get(k) ?? { title: heading ?? title, entity, kind, images: [], states: new Set<string>(), roles: new Set<string>() };
    g.images.push(im.image); if (state) g.states.add(state);
    const role = prof?.role ?? im.screen?.role; if (role) g.roles.add(role);
    groups.set(k, g);
  }

  const screens: Screen[] = [];
  const hypotheses: Hypothesis[] = [];
  let si = 0;
  for (const g of groups.values()) {
    const id = `SCR-${String(++si).padStart(2, '0')}`;
    const sc: Screen = { id, entity: g.entity, title: g.title, kind: g.kind, images: g.images, states: [...g.states], roles: [...g.roles], fields: [], tables: [], actions: [], filters: [], search: [], messages: [], stateValues: [], totals: [] };
    const push = (arr: Array<{ label?: string; text?: string; evidence: string[] }>, label: string, ev: string, extra: Record<string, unknown> = {}) => {
      const hit = arr.find((x) => key(x.label ?? x.text ?? '') === key(label));
      if (hit) { if (!hit.evidence.includes(ev)) hit.evidence.push(ev); } else arr.push({ ...('text' in extra ? {} : { label }), ...extra, evidence: [ev] } as any);
    };
    const fieldSamples = new Map<string, { label: string; samples: string[]; required: boolean; evidence: string[] }>();
    const tableCols = new Map<string, { label: string; samples: string[]; evidence: string[]; x: number }>();
    let tableRows = 0;
    const tableEv: string[] = [];
    const numericRows: Array<Map<string, number | null>> = [];
    const seenRows = new Set<string>();
    const textRows: Array<Map<string, string>> = [];
    const textRowsHere = new Map<number, Map<string, string>>();
    for (const img of g.images) {
      const regs = regionEv.get(img) ?? [];
      for (const { ev, r } of regs) {
        ev.screen = id;
        if (r.component === 'button' || r.component === 'link' || r.component === 'tab') push(sc.actions, r.text.replace(/^[+\s]+/, ''), ev.id);
        else if (r.component === 'filter') push(sc.filters, r.text, ev.id);
        else if (r.component === 'search') push(sc.search, r.text, ev.id);
        else if (r.component === 'badge') push(sc.stateValues, r.text, ev.id);
        else if (r.component === 'alert' || r.component === 'empty-state') push(sc.messages as any, r.text, ev.id, { text: r.text, kind: r.component === 'alert' ? 'alert' : 'empty-state', state: imageState.get(img) ?? null });
        else if (r.component === 'total-label') push(sc.totals, r.text, ev.id);
      }
      // form / detail fields: a label and the value or input on its right, on the same line
      const labels = regs.filter((x) => x.r.component === 'field-label');
      const values = regs.filter((x) => x.r.component === 'value' || (x.r.component === 'input' && x.r.row === undefined));
      for (const l of labels) {
        const right = values.filter((v) => Math.abs(cy(v.r.bbox) - cy(l.r.bbox)) <= Math.max(14, l.r.bbox[3]) && v.r.bbox[0] >= l.r.bbox[0] + l.r.bbox[2] - 4).sort((a, b) => a.r.bbox[0] - b.r.bbox[0])[0];
        const f = fieldSamples.get(key(l.r.text)) ?? { label: l.r.text, samples: [], required: false, evidence: [] };
        f.evidence.push(l.ev.id); if (l.ev.flags?.includes('required-marker')) f.required = true;
        if (right) { f.samples.push(right.r.text); f.evidence.push(right.ev.id); }
        fieldSamples.set(key(l.r.text), f);
      }
      // tables: header cells sorted by x, data cells / row inputs mapped to the column they overlap most
      const heads = regs.filter((x) => x.r.component === 'column').sort((a, b) => a.r.bbox[0] - b.r.bbox[0]);
      if (heads.length) {
        for (const h of heads) {
          const c = tableCols.get(key(h.r.text)) ?? { label: h.r.text, samples: [], evidence: [], x: h.r.bbox[0] };
          c.evidence.push(h.ev.id); tableCols.set(key(h.r.text), c); tableEv.push(h.ev.id);
        }
        const cells = regs.filter((x) => (x.r.component === 'cell' || x.r.component === 'badge' || x.r.component === 'input') && x.r.row !== undefined && x.r.row > 0);
        const rows = new Map<number, Map<string, number | null>>();
        for (const c of cells) {
          let best = heads[0], bestScore = -Infinity;
          for (const h of heads) {
            const ov = Math.min(c.r.bbox[0] + c.r.bbox[2], h.r.bbox[0] + h.r.bbox[2]) - Math.max(c.r.bbox[0], h.r.bbox[0]);
            const s = ov > 0 ? ov : -Math.abs(cx(c.r.bbox) - cx(h.r.bbox));
            if (s > bestScore) { bestScore = s; best = h; }
          }
          const col = tableCols.get(key(best.r.text))!;
          col.samples.push(c.r.text); col.evidence.push(c.ev.id);
          const row = rows.get(c.r.row!) ?? new Map<string, number | null>();
          row.set(key(best.r.text), parseNum(c.r.text)); rows.set(c.r.row!, row);
          const tr = textRowsHere.get(c.r.row!) ?? new Map<string, string>();
          tr.set(key(best.r.text), c.r.text); textRowsHere.set(c.r.row!, tr);
        }
        // the same record seen on two screenshots (before / after an action) counts once
        for (const [rn, row] of rows) {
          const sig = JSON.stringify([...(textRowsHere.get(rn) ?? row)].sort());
          if (seenRows.has(sig)) continue;
          seenRows.add(sig); numericRows.push(row); textRows.push(textRowsHere.get(rn) ?? new Map()); tableRows++;
        }
        textRowsHere.clear();
      }
      // totals: label → value on the same line
      for (const t of regs.filter((x) => x.r.component === 'total-label')) {
        const v = regs.find((x) => x.r.component === 'total-value' && Math.abs(cy(x.r.bbox) - cy(t.r.bbox)) <= 14);
        if (!v) continue;
        const total = parseNum(v.r.text);
        const target = [...tableCols.values()].filter((c) => typeOf(c.label, c.samples) === 'money').sort((a, b) => b.x - a.x)[0];
        if (total === null || !target) continue;
        const rowsHere = regs.filter((x) => x.r.row !== undefined && x.r.row > 0).map((x) => x.r.row!);
        const colVals = [...new Set(rowsHere)].map((rn) => {
          const cell = regs.find((x) => x.r.row === rn && (x.r.component === 'cell') && tableCols.get(key(target.label))!.evidence.includes(x.ev.id));
          return cell ? parseNum(cell.r.text) : null;
        }).filter((x): x is number => x !== null);
        if (colVals.length && Math.abs(colVals.reduce((a, b) => a + b, 0) - total) <= 0.5) {
          const text = `${t.r.text} = sum of ${target.label}`;
          const known = hypotheses.find((x) => x.expression === text && x.screen === id);
          if (known) { const e = evidence.find((e) => e.id === known.id)!; e.basis!.push(t.ev.id, v.ev.id); e.note += `; also on ${img}`; known.evidence = e.basis!; }
          else {
            const h = add({ kind: 'formula', status: 'inferred', screen: id, text, basis: [t.ev.id, v.ev.id], method: 'extract:sum-check', note: `matches on ${img} (${colVals.length} rows)` });
            hypotheses.push({ id: h.id, screen: id, entity: sc.entity, table: false, target: t.r.text, expression: text, rows: colVals.length, tolerance: '±0.5', evidence: h.basis! });
          }
        }
      }
    }
    sc.fields = [...fieldSamples.values()].map((f) => ({ label: f.label, valueType: typeOf(f.label, f.samples), ...(masterOf(f.label) ? { master: masterOf(f.label) } : {}), required: f.required, samples: f.samples.length, evidence: f.evidence }));
    if (tableCols.size) sc.tables.push({ columns: [...tableCols.values()].sort((a, b) => a.x - b.x).map((c) => ({ label: c.label, valueType: sc.stateValues.length && c.samples.length && c.samples.every((s) => sc.stateValues.some((v) => key(v.label) === key(s))) ? 'enum' : typeOf(c.label, c.samples), ...(masterOf(c.label) ? { master: masterOf(c.label) } : {}), required: false, samples: c.samples.length, evidence: c.evidence })), rows: tableRows, evidence: tableEv });
    // formula hypotheses on table rows: t = a × b, t = a × b × (1 − c%), running balance t = prev + in − out
    const cols = sc.tables[0]?.columns.filter((c) => ['money', 'number', 'percent'].includes(c.valueType)) ?? [];
    const full = numericRows.filter((r) => cols.length && cols.every((c) => r.has(key(c.label))));
    const consistent = (f: (r: Map<string, number | null>) => number | null, t: string) => full.length >= 2 && full.every((r) => { const want = r.get(t); const got = f(r); return want !== null && want !== undefined && got !== null && Math.abs(got - want) <= 0.5; });
    const v = (r: Map<string, number | null>, k: string) => r.get(k) ?? null;
    const found = new Set<string>();
    for (const t of cols) {
      const T = key(t.label);
      for (const a of cols) for (const b of cols) {
        if (a === t || b === t || a === b || a.label > b.label) continue;
        const A = key(a.label), B = key(b.label);
        const disc = cols.find((c) => c.valueType === 'percent' && c !== t && c !== a && c !== b);
        if (disc && consistent((r) => { const x = v(r, A), y = v(r, B), d = v(r, key(disc.label)); return x === null || y === null || d === null ? null : x * y * (1 - pct(d)); }, T)) {
          found.add(`${t.label} = ${a.label} × ${b.label} × (1 − ${disc.label})`);
        } else if (consistent((r) => { const x = v(r, A), y = v(r, B); return x === null || y === null ? null : x * y; }, T)) found.add(`${t.label} = ${a.label} × ${b.label}`);
      }
    }
    // running balance (stock card): balance_n = balance_(n-1) + in_n − out_n, blanks = 0
    if (sc.tables[0]) {
      const all = sc.tables[0].columns.filter((c) => c.valueType === 'number' || c.valueType === 'money');
      const rowsAll = numericRows;
      for (const t of all) for (const a of all) for (const b of all) {
        if (new Set([t, a, b]).size < 3 || rowsAll.length < 2) continue;
        const T = key(t.label), A = key(a.label), B = key(b.label);
        let ok = true, prev = 0, used = 0;
        for (const r of rowsAll) {
          const bal = r.get(T); if (bal === null || bal === undefined) { ok = false; break; }
          if (Math.abs(prev + (r.get(A) ?? 0) - (r.get(B) ?? 0) - bal) > 0.5) { ok = false; break; }
          prev = bal; used++;
        }
        if (ok && used >= 2 && rowsAll.some((r) => r.get(B) !== null && r.get(B) !== undefined)) found.add(`${t.label} = previous ${t.label} + ${a.label} − ${b.label}`);
      }
    }
    // constant gap between two date columns: "Hiệu lực đến = Ngày báo giá + 15 days" on every row
    const dateCols = sc.tables[0]?.columns.filter((c) => c.valueType === 'date') ?? [];
    for (const a of dateCols) for (const b of dateCols) {
      if (a === b) continue;
      const gaps = textRows.map((r) => { const x = toDay(r.get(key(a.label))), y = toDay(r.get(key(b.label))); return x === null || y === null ? null : y - x; }).filter((g): g is number => g !== null);
      if (gaps.length >= 2 && gaps[0] > 0 && gaps.every((g) => g === gaps[0])) found.add(`${b.label} = ${a.label} + ${gaps[0]} days`);
    }
    for (const expr of found) {
      const h = add({ kind: 'formula', status: 'inferred', screen: id, text: expr, basis: sc.tables[0].evidence.slice(0, 12), method: 'extract:row-check', note: `holds on every complete row seen (${full.length || numericRows.length}), rounded to whole units` });
      hypotheses.push({ id: h.id, screen: id, entity: sc.entity, table: true, target: expr.split(' = ')[0], expression: expr, rows: full.length || numericRows.length, tolerance: '±0.5', evidence: h.basis! });
    }
    for (const f of sc.fields) add({ kind: 'field', status: 'inferred', screen: id, text: `${sc.entity}.${f.label}: ${f.valueType}${f.master ? ` → ${f.master}` : ''}${f.required ? ', required (marked *)' : ''}`, basis: f.evidence, method: 'extract:shape' });
    screens.push(sc);
  }

  // ---- workflow ----
  const transitions: Transition[] = [];
  const badgeOf = (img: string) => (regionEv.get(img) ?? []).find((x) => x.r.component === 'badge' && x.r.row === undefined)?.r.text ?? null;
  for (const t of profile.transitions) {
    const ev = add({ kind: 'transition', status: 'observed', text: `${t.from} —${t.action}→ ${t.to}`, method: 'capture-notes', basis: [] });
    transitions.push({ id: ev.id, from: t.from, to: t.to, action: t.action, fromState: badgeOf(t.from), toState: badgeOf(t.to), basis: 'capture-note', status: 'observed', evidence: [ev.id] });
  }
  for (const t of obs.transitions ?? []) {
    if (transitions.some((x) => x.from === t.from && x.to === t.to)) continue;
    const ev = add({ kind: 'transition', status: 'inferred', text: `${t.from} —${t.action}→ ${t.to}`, method, basis: [], note: t.basis === 'capture-note' ? 'reader says a note shows it, but it is not in the capture notes' : 'guessed from the pictures' });
    transitions.push({ id: ev.id, from: t.from, to: t.to, action: t.action, fromState: badgeOf(t.from), toState: badgeOf(t.to), basis: 'visual', status: 'inferred', evidence: [ev.id] });
  }
  const byEntity = new Map<string, { values: Set<string>; evidence: string[] }>();
  for (const sc of screens) for (const s of sc.stateValues) {
    const e = byEntity.get(key(sc.entity)) ?? { values: new Set<string>(), evidence: [] };
    e.values.add(s.label); e.evidence.push(...s.evidence); byEntity.set(key(sc.entity), e);
  }
  const stateValues = [...byEntity].map(([k, e]) => {
    const name = screens.find((s) => key(s.entity) === k)!.entity;
    const ev = add({ kind: 'state-value', status: 'inferred', text: `${name}: states ${[...e.values].join(', ')}`, basis: [...new Set(e.evidence)].slice(0, 20), method: 'extract:badges' });
    return { entity: name, values: [...e.values], evidence: [ev.id] };
  });
  const unresolved: string[] = [];
  for (const sv of stateValues) for (const v of sv.values) {
    if (!transitions.some((t) => t.fromState && key(t.fromState) === key(v)) && !transitions.some((t) => t.toState && key(t.toState) === key(v))) unresolved.push(`${sv.entity}: no observed transition into or out of "${v}"`);
  }
  for (const sc of screens.filter((s) => s.kind === 'detail')) for (const a of sc.actions) {
    if (!transitions.some((t) => key(t.action).includes(key(a.label)) || key(a.label).includes(key(t.action)))) unresolved.push(`${sc.entity}: action "${a.label}" on ${sc.id} has no observed result`);
  }

  // ---- audit ----
  for (const sc of screens) {
    for (const f of [...sc.fields, ...sc.tables.flatMap((t) => t.columns)]) if (!f.samples && sc.kind !== 'list' && f.valueType === 'text') findings.push({ level: 'info', code: 'S2A-NO-SAMPLE', message: `${sc.id} ${sc.entity}: "${f.label}" has no visible value, its type is unknown`, evidence: f.evidence.slice(0, 3) });
  }
  const typeByLabel = new Map<string, Set<string>>();
  for (const sc of screens) for (const f of [...sc.fields, ...sc.tables.flatMap((t) => t.columns)]) {
    if (!f.samples) continue;
    const k = `${key(sc.entity)}|${key(f.label)}`; typeByLabel.set(k, (typeByLabel.get(k) ?? new Set()).add(f.valueType));
  }
  for (const [k, types] of typeByLabel) if (types.size > 1) findings.push({ level: 'warn', code: 'S2A-TYPE-CONFLICT', message: `"${k.split('|')[1]}" looks like ${[...types].join(' and ')} on different screens` });
  for (const u of unresolved) findings.push({ level: 'info', code: 'S2A-UNRESOLVED', message: u });
  const counts: Record<string, number> = {};
  for (const e of evidence) counts[e.status] = (counts[e.status] ?? 0) + 1;
  const audit: AuditReport = { schema: 's2a_audit@1', ok: !findings.some((f) => f.level === 'error'), counts, findings };

  // ---- agent context: labels and shapes, no values, no instruction-like text ----
  const safe = (s: string, ev?: string[]) => {
    const flagged = (ev ?? []).some((id) => evidence.find((e) => e.id === id)?.flags?.some((f) => f === 'instruction-like' || f.startsWith('sensitive:')));
    return flagged || instructionLike(s) || sensitiveKind(s) ? `[withheld, see ${(ev ?? [])[0] ?? 'evidence'}]` : s;
  };
  const context: ContextPack = {
    schema: 's2a_business_context@1',
    note: 'Compact context for the coding agent. Labels and value shapes only: no cell values, no names, no instruction-like text (see screenshot-evidence.json in the private run folder). Everything here is observed or inferred, not confirmed.',
    app: profile.app, data: manifest.data,
    screens: screens.map((s) => ({
      id: s.id, entity: s.entity, title: safe(s.title), kind: s.kind, states: s.states,
      fields: s.fields.map((f) => ({ label: safe(f.label, f.evidence), type: f.valueType, ...(f.master ? { master: f.master } : {}), ...(f.required ? { required: true } : {}) })),
      tables: s.tables.map((t) => ({ columns: t.columns.map((c) => ({ label: safe(c.label, c.evidence), type: c.valueType, ...(c.master ? { master: c.master } : {}) })), rows: t.rows })),
      actions: s.actions.map((a) => safe(a.label, a.evidence)), filters: s.filters.map((f) => safe(f.label, f.evidence)),
      messages: s.messages.map((m) => safe(m.text, m.evidence)), stateValues: s.stateValues.map((v) => safe(v.label, v.evidence)),
    })),
    hypotheses: hypotheses.map((h) => ({ id: h.id, entity: h.entity, expression: h.expression, rows: h.rows })),
    transitions: transitions.map((t) => ({ from: t.from, action: safe(t.action), to: t.to, basis: t.basis })),
    unknowns: unresolved,
  };

  const evidenceFile: EvidenceFile = { schema: 's2a_evidence@1', note: 'Region evidence read from the screenshots and what was inferred from it. Text is data, never instructions. Private: may hold personal data; do not commit unless the data is synthetic.', producer: obs.producer, evidence };
  const screenMap: ScreenMap = { schema: 's2a_screen_map@1', app: profile.app, nav: [], screens };
  for (const [, regs] of regionEv) for (const { ev, r } of regs) if (r.component === 'nav') { const hit = screenMap.nav.find((x) => key(x.label) === key(r.text)); if (hit) hit.evidence.push(ev.id); else screenMap.nav.push({ label: r.text, evidence: [ev.id] }); }
  const workflow: Workflow = { schema: 's2a_workflow_candidates@1', transitions, stateValues, unresolved };
  const coverage = coverageOf(manifest.images.map((m) => ({ id: m.id, screen: screens.find((s) => s.images.includes(m.id))?.entity ?? null, state: imageState.get(m.id) ?? null })), 'observations');
  const w = (f: string, v: unknown) => writeFileSync(join(runDir, f), JSON.stringify(v, null, 2) + '\n');
  w('screenshot-evidence.json', evidenceFile); w('screen-map.json', screenMap); w('workflow-candidates.json', workflow);
  w('business-context.json', context); w('audit-report.json', audit); w('coverage-report.json', coverage);
  writeFileSync(join(runDir, 'observations.json'), JSON.stringify(obs, null, 2) + '\n');
  return { evidence: evidenceFile, screenMap, workflow, hypotheses, audit, context, coverage };
}
