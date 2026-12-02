/**
 * draft: write a Clone Everything business document from the evidence, the questions only a person can
 * answer, a first trace (BR / AT → evidence → screenshot) and a presentation-only UI spec.
 *
 * Only what the screenshots show is written as fact. Every guess (a formula consistent with the rows, the
 * rule behind an error message, a state change that was not captured) carries "<to confirm: …>", which
 * Clone Everything's check reports as a placeholder: nothing is built until a person rewrites it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Extraction, Screen, Field, Evidence, Hypothesis } from '../evidence/extract.ts';
import type { Manifest } from '../inspect/inspect.ts';
import { key, masterOf, parseNum } from '../evidence/values.ts';

export type Impact = 'money' | 'identity' | 'security' | 'data-loss' | 'workflow' | 'ui';
export const BLOCKING: readonly Impact[] = ['money', 'identity', 'security', 'data-loss'];
export interface Question { id: string; impact: Impact; ask: string; evidence: string[] }
export interface TraceLink { id: string; kind: 'rule' | 'test' | 'record' | 'workflow' | 'report'; evidence: string[]; images: string[]; screens: string[]; line: number }
export interface Traceability { schema: 's2a_traceability@1'; note: string; document: 'business-doc.md'; documentSha256?: string; links: TraceLink[] }
export interface UiSpec {
  schema: 's2a_ui_spec@1'; note: string;
  menu: string[];
  screens: Array<{ id: string; entity: string; kind: string; title: string; columns: string[]; fields: Array<{ label: string; required: boolean }>; filters: string[]; search: string[]; actions: string[]; tables: Array<{ columns: string[] }>; messages: string[]; images: string[] }>;
}
export interface Draft { markdown: string; questions: Question[]; questionsMd: string; trace: Traceability; ui: UiSpec }

const SKIP_COL = /^(stt|#|no\.?|tt|số tt)$/i;
const VI = /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i;
const lineName = (entity: string) => (VI.test(entity) ? `Dòng ${entity.toLowerCase()}` : `${entity} line`);
const DELETE = /^(xóa|xoá|delete|remove|huỷ|hủy bỏ)$/i;
const cite = (ids: string[]) => (ids.length ? ` (${[...new Set(ids)].slice(0, 4).join(', ')})` : '');

function fieldRef(f: Field): string {
  const m = f.master ?? masterOf(f.label);
  return m ? `${f.label} (${m})` : f.label;
}

export function draftBusinessDoc(x: Pick<Extraction, 'screenMap' | 'workflow' | 'hypotheses' | 'evidence'>, opts: { title?: string; data?: Manifest['data'] } = {}): Draft {
  const screens = x.screenMap.screens;
  const synthetic = opts.data === 'synthetic';
  const ev = new Map(x.evidence.evidence.map((e) => [e.id, e] as const));
  const lines: string[] = [];
  const links: TraceLink[] = [];
  const questions: Question[] = [];
  const ask = (impact: Impact, q: string, evidence: string[] = []) => { if (!questions.some((x) => x.ask === q)) questions.push({ id: `Q${questions.length + 1}`, impact, ask: q, evidence: [...new Set(evidence)].slice(0, 6) }); };
  const push = (s = '') => { lines.push(s); return lines.length; };
  const where = (ids: string[]) => {
    const all = ids.flatMap((id) => { const e = ev.get(id); return e ? [e, ...(e.basis ?? []).map((b) => ev.get(b)).filter(Boolean) as Evidence[]] : []; });
    return { images: [...new Set(all.map((e) => e.image).filter(Boolean) as string[])], screens: [...new Set(all.map((e) => e.screen).filter(Boolean) as string[])] };
  };
  const link = (id: string, kind: TraceLink['kind'], evidence: string[], line: number) => links.push({ id, kind, evidence: [...new Set(evidence)], ...where(evidence), line });

  // records: screens grouped by entity; master-data screens become references
  const entities = new Map<string, Screen[]>();
  for (const s of screens) entities.set(key(s.entity), [...(entities.get(key(s.entity)) ?? []), s]);
  const masters = new Set<string>();
  const records: Array<{ name: string; fields: Field[]; evidence: string[]; child?: boolean }> = [];
  for (const group of entities.values()) {
    const name = group[0].entity;
    const isMaster = masterOf(name);
    const fields: Field[] = [];
    const addF = (f: Field) => { if (SKIP_COL.test(f.label)) return; if (!fields.some((g) => key(g.label) === key(f.label))) fields.push(f); };
    for (const s of group) {
      if (s.kind === 'report') continue;
      if (s.kind === 'list') s.tables[0]?.columns.forEach(addF);
      s.fields.forEach(addF);
      for (const f of [...s.fields, ...s.tables.flatMap((t) => t.columns)]) { const m = f.master ?? masterOf(f.label); if (m) masters.add(m); }
    }
    if (isMaster && group.every((s) => s.kind === 'list' || s.kind === 'report')) { masters.add(isMaster); continue; }
    if (group.every((s) => s.kind === 'report')) continue;
    records.push({ name, fields, evidence: fields.flatMap((f) => f.evidence.slice(0, 1)) });
    const child = group.filter((s) => s.kind !== 'list').flatMap((s) => s.tables)[0];
    if (child) records.push({ name: lineName(name), fields: child.columns.filter((c) => !SKIP_COL.test(c.label)), evidence: child.evidence.slice(0, 4), child: true });
  }

  const title = opts.title ?? x.screenMap.app?.replace(/\s*\(.*\)\s*$/, '') ?? records[0]?.name ?? 'App';
  push(`# App: ${title}`);
  push();
  push('<!-- Drafted by screenshot-to-anything from screenshots. Facts come from the screenshots; each rule names its');
  push('     evidence (EV-n in screenshot-evidence.json). Replace every "<to confirm: …>" with what is true for your');
  push('     business, answer questions.md, then run: s2a confirm <run folder> (a person, at a terminal). -->');
  push();
  push('## Purpose');
  push();
  push(`<to confirm: who uses this app and which problem it removes. Screens seen: ${screens.map((s) => `${s.entity} (${s.kind})`).join(', ')}.>`);
  push();
  push('## Users and roles');
  push();
  push('<!-- "their own …" = sees only own records; "their branch" = branch scope; otherwise everything. -->');
  const roles = [...new Set(screens.flatMap((s) => s.roles))];
  if (roles.length) for (const r of roles) push(`- ${r}: <to confirm: what ${r} can do, and on whose records>`);
  else push('- <to confirm: role>: <to confirm: what this role can do, and on whose records>');
  push();
  push('## Master data');
  push();
  push('<!-- Shared lists OpenSilk Core owns. Reference them, never recreate them. -->');
  for (const m of masters) push(`- ${m}`);
  if (!masters.size) push('- none seen on the screenshots');
  push();
  push('## Records');
  push();
  for (const r of records) {
    const at = push(`- ${r.name}: ${r.fields.map(fieldRef).join(', ')}${r.child ? `, belongs to ${records.find((p) => !p.child && lineName(p.name) === r.name)?.name ?? 'its parent'}` : ''}`);
    link(r.name, 'record', r.fields.flatMap((f) => f.evidence.slice(0, 1)), at);
  }
  push();

  // workflow
  push('## Workflow');
  push();
  push('<!-- From the capture notes (seen happening) and the status badges. Lines with "to confirm" were not captured. -->');
  const wfEntity = (img: string) => screens.find((s) => s.images.includes(img))?.entity;
  const wfLines: string[] = [];
  // the status shown on the screenshot where a button appears: the state the action starts from
  const badgeOn = (img?: string) => x.evidence.evidence.find((e) => e.image === img && e.component === 'badge' && e.row === undefined && e.status !== 'rejected')?.text;
  const covered = new Set<string>();
  for (const t of x.workflow.transitions) {
    if (!t.toState) continue;
    const ent = wfEntity(t.from) ?? wfEntity(t.to);
    const from = t.fromState ?? 'new';
    const l = `- ${ent}: ${from} -> ${t.toState} [action: ${t.action}]${t.status === 'inferred' ? ' <to confirm: guessed from the pictures, not seen happening>' : ''}`;
    covered.add(key(t.action));
    if (!wfLines.includes(l)) { wfLines.push(l); link(`${ent}: ${from} -> ${t.toState}`, 'workflow', t.evidence, push(l)); }
  }
  for (const sv of x.workflow.stateValues) {
    const sc = screens.filter((s) => key(s.entity) === key(sv.entity));
    const reached = new Set(x.workflow.transitions.flatMap((t) => [t.fromState, t.toState]).filter(Boolean).map((s) => key(s!)));
    for (const v of sv.values.filter((v) => !reached.has(key(v)))) {
      const btn = sc.flatMap((s) => s.actions).find((a) => key(a.label).includes(key(v)));
      const from = btn && badgeOn(ev.get(btn.evidence[btn.evidence.length - 1])?.image);
      if (btn && from) { covered.add(key(btn.label)); const l = `- ${sv.entity}: ${from} -> ${v} [action: ${btn.label}] <to confirm: "${v}" is a status and "${btn.label}" a button on a "${from}" record, the change itself was not captured>`; link(`${sv.entity}: ${from} -> ${v}`, 'workflow', [...sv.evidence, ...btn.evidence], push(l)); }
      ask('workflow', `${sv.entity}: how does a record become "${v}", and from which status?`, [...sv.evidence, ...(btn?.evidence ?? [])]);
    }
  }
  if (!wfLines.length && !x.workflow.stateValues.length) push('- <to confirm: does a record change status? none was captured>');
  push();

  // business rules
  push('## Business rules');
  push();
  const rules: Array<{ id: string; text: string; evidence: string[]; example?: string }> = [];
  const rule = (text: string, evidence: string[], example?: string) => { const id = `BR-${rules.length + 1}`; rules.push({ id, text, evidence, example }); return id; };
  for (const h of x.hypotheses) {
    const sample = (() => {
      if (!synthetic || !h.table) return undefined;
      const e = ev.get(h.id);
      const sc = screens.find((s) => s.id === h.screen);
      const t = sc?.tables[0];
      if (!e || !t) return undefined;
      const rowIds = new Map<number, Record<string, string>>();
      for (const c of t.columns) for (const id of c.evidence) { const r = ev.get(id); if (r?.row && r.row > 0 && r.image === sc!.images[0]) { const m = rowIds.get(r.row) ?? {}; m[c.label] = r.text; rowIds.set(r.row, m); } }
      const inputs = t.columns.filter((c) => h.expression.includes(c.label) && c.label !== h.target && !h.expression.startsWith(`${c.label} =`));
      const first = [...rowIds.values()].find((r) => r[h.target] !== undefined && inputs.every((c) => r[c.label] !== undefined && parseNum(r[c.label]) !== null));
      if (!first || !inputs.length) return undefined;
      return `Given a ${lineName(h.entity).toLowerCase()} with ${inputs.map((c) => `${c.label} ${first[c.label]}`).join(', ')}, when it is saved, then ${h.target} is ${first[h.target]}`;
    })();
    const targetType = screens.find((s) => s.id === h.screen)?.tables[0]?.columns.find((c) => c.label === h.target)?.valueType;
    if (h.table && targetType === 'money') {
      const id = rule(`${h.expression} <to confirm: rounding, tax and currency; it holds on the ${h.rows} rows seen>`, [h.id], sample);
      ask('money', `${id}: is "${h.expression}" the rule? How is it rounded (whole units, 2 decimals), and is tax included?`, [h.id, ...h.evidence.slice(0, 2)]);
    } else if (h.table && targetType === 'date') {
      const id = rule(`${h.expression} <to confirm: a default the user may change, or always computed; it holds on the ${h.rows} rows seen>`, [h.id], sample);
      ask('workflow', `${id}: is "${h.expression}" a default people can change, or always computed?`, [h.id, ...h.evidence.slice(0, 2)]);
    } else if (h.table) {
      const id = rule(`${h.expression} <to confirm: is it computed this way, in which unit, and can it go below zero; it holds on the ${h.rows} rows seen>`, [h.id], sample);
      ask('money', `${id}: is "${h.expression}" how it is computed? In which unit, and may it go below zero?`, [h.id, ...h.evidence.slice(0, 2)]);
    } else {
      const id = rule(`${h.expression} <to confirm: before or after tax and discounts>`, [h.id]);
      ask('money', `${id}: is the total exactly the sum of the lines, or are tax, shipping or discounts added?`, [h.id]);
    }
  }
  for (const s of screens) for (const m of s.messages) {
    if (m.kind !== 'alert') continue;
    if (m.state === 'error') {
      // the values typed on THIS screenshot, named by the column they sit under
      const img = ev.get(m.evidence[0])?.image;
      const cols = s.tables[0]?.columns ?? [];
      const typed = x.evidence.evidence.filter((e) => e.image === img && e.component === 'input' && e.row !== undefined && e.status !== 'rejected')
        .map((e) => { const c = cols.find((c) => c.evidence.includes(e.id)); return c ? `${c.label} ${e.text}` : e.text; });
      const id = rule(`The app refuses the save and shows "${m.text}" <to confirm: the exact rule behind this message: which field, which limit, is the limit allowed>`, m.evidence);
      const isMoney = /%|\d/.test(m.text);
      ask(isMoney ? 'money' : 'workflow', `${id}: the screenshot shows "${m.text}". What exactly is checked, and is the limit itself allowed?`, m.evidence);
      if (synthetic && typed.length) rules[rules.length - 1].example = `Given a ${s.entity.toLowerCase()} being edited, when the user saves the values shown on the screenshot (${typed.join(', ')}), then the app refuses with "${m.text}"`;
    } else if (m.state === 'after-action') {
      const id = rule(`After the action, the app shows "${m.text}" <to confirm: what changes, and what can no longer be edited and by whom>`, m.evidence);
      ask('data-loss', `${id}: after this action, what is locked? Can anyone still change or cancel it?`, m.evidence);
    }
  }
  for (const s of screens.filter((s) => s.kind === 'form')) {
    const req = s.fields.filter((f) => f.required);
    if (req.length) rule(`${req.map((f) => f.label).join(', ')} must be filled in to save a ${s.entity.toLowerCase()} (marked * on the form)`, req.flatMap((f) => f.evidence.slice(0, 1)), synthetic ? `Given a new ${s.entity.toLowerCase()} without ${req[0].label}, when the user saves it, then the app refuses and names ${req[0].label}` : undefined);
  }
  if (!rules.length) rule('<to confirm: no rule could be read from the screenshots; write the rules the app must enforce>', []);
  for (const r of rules) link(r.id, 'rule', r.evidence, push(`- ${r.id}: ${r.text}${cite(r.evidence)}`));
  push();

  // reports
  push('## Reports');
  push();
  const reports = screens.filter((s) => s.kind === 'report');
  for (const s of reports) link(s.entity, 'report', s.tables[0]?.evidence ?? [], push(`- ${s.entity}: ${s.tables[0]?.columns.map((c) => c.label).join(', ') ?? s.title}`));
  if (!reports.length) push('- none captured');
  push();
  push('## Integrations');
  push();
  push('- none seen on the screenshots');
  push();
  push('## Acceptance tests');
  push();
  rules.forEach((r, i) => {
    const t = r.example ? `- AT-${i + 1}: ${r.example} (${r.id}).` : `- AT-${i + 1}: Given <to confirm: a concrete example>, when <to confirm: the action>, then <to confirm: the expected result> (${r.id}).`;
    link(`AT-${i + 1}`, 'test', r.evidence, push(t));
  });
  push();
  push('## Out of scope');
  push();
  const stem = (s: string) => key(s).replace(/(es|s)$/, '');
  const captured = new Set(screens.map((s) => stem(s.entity)));
  const extra = x.screenMap.nav.filter((n) => ![...captured].some((c) => c === stem(n.label) || c.includes(stem(n.label)) || stem(n.label).includes(c)));
  for (const n of extra) push(`- ${n.label} <to confirm: in the menu but not captured; out of scope for this version, or capture it>`);
  push('- Copying the look, logo or name of the software in the screenshots');
  push();

  // questions that do not come from a rule
  for (const s of screens) for (const f of [...s.fields, ...(s.kind === 'list' ? s.tables[0]?.columns ?? [] : [])]) {
    if (f.valueType === 'code') ask('identity', `${s.entity} · ${f.label}: is it unique? Typed by people or generated, and in which format?`, f.evidence.slice(0, 2));
    if (f.valueType === 'ref' && (f.master ?? masterOf(f.label))) ask('identity', `${s.entity} · ${f.label}: is it the shared ${f.master ?? masterOf(f.label)} list, or free text?`, f.evidence.slice(0, 2));
    if (s.kind === 'list' && (f.valueType === 'money' || f.valueType === 'number') && !x.hypotheses.some((h) => h.target === f.label)) ask('money', `${s.entity} · ${f.label}: typed by people, or computed from other records (which ones)?`, f.evidence.slice(0, 2));
  }
  // a money column shown on a form but never typed there (no input under it) comes from somewhere: ask where
  for (const s of screens.filter((s) => s.kind === 'form')) for (const c of s.tables[0]?.columns ?? []) {
    if (c.valueType !== 'money' || x.hypotheses.some((h) => h.target === c.label)) continue;
    const typed = c.evidence.some((id) => ev.get(id)?.component === 'input');
    if (!typed) ask('money', `${s.entity} · ${c.label} is shown on the form but not typed there: where does it come from (a price list, another record), and can people change it?`, c.evidence.slice(0, 3));
  }
  const moneyFields = screens.flatMap((s) => [...s.fields, ...s.tables.flatMap((t) => t.columns)]).filter((f) => f.valueType === 'money');
  if (moneyFields.length) ask('money', `Which currency, and how many decimals are kept for ${[...new Set(moneyFields.map((f) => f.label))].slice(0, 4).join(', ')}?`, moneyFields.flatMap((f) => f.evidence.slice(0, 1)));
  for (const [, group] of entities) {
    const e = group[0].entity;
    if (masterOf(e) && group.every((s) => s.kind === 'list')) continue;
    if (group.every((s) => s.kind === 'report')) { ask('security', `${e}: who may see it (everyone, their branch, managers only)?`, group.flatMap((s) => s.images.slice(0, 1))); continue; }
    ask('security', `${e}: who can see and change which records (their own, their branch, everything)? Who can ${[...new Set(group.flatMap((s) => s.actions.map((a) => a.label)))].slice(0, 4).join(', ') || 'act on them'}?`, group.flatMap((s) => s.actions.flatMap((a) => a.evidence.slice(0, 1))));
    const del = group.flatMap((s) => s.actions).find((a) => DELETE.test(a.label));
    if (del) ask('data-loss', `${e}: what does "${del.label}" do: delete for good, or archive? In which statuses is it allowed?`, del.evidence);
  }
  for (const s of screens.filter((s) => s.kind === 'detail')) for (const a of s.actions) {
    if (covered.has(key(a.label)) || DELETE.test(a.label)) continue;
    ask('workflow', `${s.entity}: what happens when "${a.label}" is pressed? It was not captured.`, a.evidence);
  }
  for (const n of extra) ask('ui', `"${n.label}" is in the menu but was not captured: in scope or not?`, n.evidence);

  const qmd = [
    '# Questions',
    '',
    '<!-- Answer in the last column. money, identity, security and data-loss questions block the build until answered.',
    '     An answer can be "out of scope" when you also list it under ## Out of scope. Evidence: screenshot-evidence.json. -->',
    '',
    '| Id | Impact | Question | Evidence | Answer |',
    '| --- | --- | --- | --- | --- |',
    ...questions.map((q) => `| ${q.id} | ${q.impact} | ${q.ask.replace(/\|/g, '\\|')} | ${q.evidence.join(' ')} | |`),
    '',
  ].join('\n');

  const ui: UiSpec = {
    schema: 's2a_ui_spec@1',
    note: 'Presentation only (labels, order, filters, buttons as seen). It never adds records or rules: the confirmed business document and its BusinessSpec stay the source of truth. Build screens with OpenSilk screen primitives; do not copy the look, logo or name of the source software.',
    menu: x.screenMap.nav.map((n) => n.label),
    screens: screens.map((s) => {
      const fe = (f: Field) => ev.get(f.evidence[0])?.bbox ?? [0, 0, 0, 0];
      return {
        id: s.id, entity: s.entity, kind: s.kind, title: s.title,
        columns: s.kind === 'list' ? (s.tables[0]?.columns.map((c) => c.label) ?? []) : [],
        fields: [...s.fields].sort((a, b) => fe(a)[1] - fe(b)[1] || fe(a)[0] - fe(b)[0]).map((f) => ({ label: f.label, required: f.required })),
        filters: s.filters.map((f) => f.label), search: s.search.map((f) => f.label), actions: s.actions.map((a) => a.label),
        tables: s.kind === 'list' ? [] : s.tables.map((t) => ({ columns: t.columns.map((c) => c.label) })), messages: s.messages.map((m) => m.text), images: s.images,
      };
    }),
  };
  const trace: Traceability = { schema: 's2a_traceability@1', note: 'Draft trace: BR / AT / record / workflow lines of business-doc.md → evidence → screenshots. spec rewrites it from the confirmed document.', document: 'business-doc.md', links };
  return { markdown: lines.join('\n') + '\n', questions, questionsMd: qmd, trace, ui };
}

/** Read the run folder written by extract and write business-doc.md, questions.md, traceability.json, ui-spec.json. */
export function draft(runDir: string, opts: { title?: string } = {}): Draft {
  const r = (f: string) => JSON.parse(readFileSync(join(runDir, f), 'utf8'));
  const manifest: Manifest = r('manifest.json');
  const x = { screenMap: r('screen-map.json'), workflow: r('workflow-candidates.json'), evidence: r('screenshot-evidence.json'), hypotheses: [] as Hypothesis[] };
  x.hypotheses = x.evidence.evidence.filter((e: Evidence) => e.kind === 'formula').map((e: Evidence) => ({ id: e.id, screen: e.screen!, entity: x.screenMap.screens.find((s: Screen) => s.id === e.screen)?.entity ?? '', table: e.method === 'extract:row-check', target: e.text.split(' = ')[0], expression: e.text, rows: Number(/\((\d+)\)|(\d+) rows|\((\d+) rows\)|seen \((\d+)\)/.exec(e.note ?? '')?.slice(1).find(Boolean) ?? 0), tolerance: '±0.5', evidence: e.basis ?? [] }));
  const d = draftBusinessDoc(x, { ...opts, data: manifest.data });
  writeFileSync(join(runDir, 'business-doc.md'), d.markdown);
  writeFileSync(join(runDir, 'questions.md'), d.questionsMd);
  writeFileSync(join(runDir, 'traceability.json'), JSON.stringify(d.trace, null, 2) + '\n');
  writeFileSync(join(runDir, 'ui-spec.json'), JSON.stringify(d.ui, null, 2) + '\n');
  return d;
}
