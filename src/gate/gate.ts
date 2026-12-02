/**
 * The gate between a drafted business document and a build.
 *
 *   confirm  a person (at a terminal, see cli.ts) binds their decision to the exact bytes of the business
 *            document, the questions, the evidence and the manifest. Any later change makes it stale.
 *   check    Clone Everything's own check + screenshot conditions: blocking questions answered, every rule
 *            cites evidence (or is marked "(new requirement)"), every test names a rule, audit clean,
 *            screenshots unchanged since inspect, confirmation present and current.
 *   spec     only when check passes: Clone Everything's BusinessSpec, acceptance checklist, build report,
 *            and the final trace (rule / test → evidence → screenshot region).
 * No flag skips a condition. Simulated approval exists for synthetic fixtures only and is labelled as such.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { checkDoc, toSpec, acceptanceChecklist, buildReportSkeleton } from 'clone-everything';
import { sourceChanges } from '../inspect/inspect.ts';
import type { Manifest } from '../inspect/inspect.ts';
import type { EvidenceFile, AuditReport } from '../evidence/extract.ts';
import { BLOCKING } from '../draft/draft.ts';
import type { Impact } from '../draft/draft.ts';
import { VERSION } from '../version.ts';

export interface GateFinding { level: 'error' | 'warn' | 'info'; code: string; message: string; line?: number }
export interface GateResult { ready: boolean; app: string; findings: GateFinding[]; questions: { total: number; answered: number; blocking: number }; confirmation: { present: boolean; current: boolean; simulated: boolean; by?: string } }
export interface Confirmation {
  schema: 's2a_confirmation@1';
  tool: string;
  by: string;
  at: string;
  method: 'terminal' | 'simulated-fixture';
  simulated: boolean;
  statement: string;
  hashes: Record<'businessDoc' | 'questions' | 'evidence' | 'manifest', string>;
}

const FILES = { businessDoc: 'business-doc.md', questions: 'questions.md', evidence: 'screenshot-evidence.json', manifest: 'manifest.json' } as const;
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex');
const read = (dir: string, f: string) => readFileSync(join(dir, f), 'utf8');
export const hashes = (dir: string) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, sha(readFileSync(join(dir, f)))])) as Confirmation['hashes'];
/** Short code a person types to confirm: the first 6 hex of the business document hash. */
export const confirmCode = (dir: string): string => hashes(dir).businessDoc.slice(0, 6);

/** Rows of questions.md: | Q1 | money | question | EV-… | answer | */
export function parseQuestions(md: string): Array<{ id: string; impact: Impact; ask: string; answer: string; line: number }> {
  const out: Array<{ id: string; impact: Impact; ask: string; answer: string; line: number }> = [];
  md.split(/\r?\n/).forEach((l, i) => {
    const m = /^\|\s*(Q\d+)\s*\|\s*([\w-]+)\s*\|(.*)\|\s*$/.exec(l);
    if (!m) return;
    const cells = m[3].split(/(?<!\\)\|/).map((c) => c.trim());
    out.push({ id: m[1], impact: m[2] as Impact, ask: cells[0] ?? '', answer: cells.length >= 3 ? cells[cells.length - 1] : '', line: i + 1 });
  });
  return out;
}

/** Write confirmation.json. The CLI only calls this after a person typed the code at a terminal. */
export function confirm(dir: string, opts: { by: string; simulated?: boolean; at?: string }): Confirmation {
  const manifest: Manifest = JSON.parse(read(dir, 'manifest.json'));
  if (opts.simulated && manifest.data !== 'synthetic') throw new Error('simulated approval is only for synthetic fixtures (capture notes "Data: synthetic")');
  if (!opts.by.trim()) throw new Error('confirm needs the name of the person who confirms');
  for (const f of Object.values(FILES)) if (!existsSync(join(dir, f))) throw new Error(`${f} is missing: run extract and draft first`);
  const c: Confirmation = {
    schema: 's2a_confirmation@1', tool: `screenshot-to-anything ${VERSION}`, by: opts.by.trim().slice(0, 120), at: opts.simulated && opts.at ? opts.at : new Date().toISOString(),
    method: opts.simulated ? 'simulated-fixture' : 'terminal', simulated: !!opts.simulated,
    statement: opts.simulated
      ? 'SIMULATED approval written by a test fixture on synthetic data. Not a person\'s decision.'
      : 'I read business-doc.md and questions.md. The rules, answers and scope are what my business needs. The screenshots are mine to use.',
    hashes: hashes(dir),
  };
  writeFileSync(join(dir, 'confirmation.json'), JSON.stringify(c, null, 2) + '\n');
  return c;
}

const RULE = /^\s*-\s*(BR-\d+)\s*:(.*)$/;
const TEST = /^\s*-\s*(AT-\d+)\s*:(.*)$/;

export function gate(dir: string, opts: { source?: string } = {}): GateResult {
  const findings: GateFinding[] = [];
  const none = { ready: false, app: '', findings, questions: { total: 0, answered: 0, blocking: 0 }, confirmation: { present: false, current: false, simulated: false } };
  for (const f of [...Object.values(FILES), 'audit-report.json']) if (!existsSync(join(dir, f))) findings.push({ level: 'error', code: 'S2A-MISSING', message: `${f} is missing in the run folder: run inspect, extract and draft first` });
  if (findings.length) return none;
  const doc = read(dir, FILES.businessDoc);
  const ce = checkDoc(doc);
  for (const f of ce.findings) findings.push({ level: f.level, code: f.code, message: f.message, ...(f.line ? { line: f.line } : {}) });

  const qs = parseQuestions(read(dir, FILES.questions));
  let blocking = 0;
  for (const q of qs) {
    if (q.answer) continue;
    const critical = (BLOCKING as readonly string[]).includes(q.impact);
    if (critical) blocking++;
    findings.push({ level: critical ? 'error' : 'warn', code: 'S2A-QUESTION', message: `${q.id} (${q.impact}) is not answered: ${q.ask.slice(0, 160)}`, line: q.line });
  }

  const evidence: EvidenceFile = JSON.parse(read(dir, FILES.evidence));
  const ev = new Map(evidence.evidence.map((e) => [e.id, e] as const));
  const rules = new Set<string>();
  doc.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')).split(/\r?\n/).forEach((l, i) => {
    const r = RULE.exec(l);
    if (r) {
      rules.add(r[1]);
      const ids = [...r[2].matchAll(/EV-\d{3,}/g)].map((m) => m[0]);
      if (!ids.length && !/\(new requirement\)/i.test(r[2])) findings.push({ level: 'error', code: 'S2A-PROVENANCE', message: `${r[1]} cites no evidence (EV-n) and is not marked "(new requirement)"`, line: i + 1 });
      for (const id of ids) {
        const e = ev.get(id);
        if (!e) findings.push({ level: 'error', code: 'S2A-PROVENANCE', message: `${r[1]} cites ${id}, which is not in screenshot-evidence.json`, line: i + 1 });
        else if (e.status === 'rejected') findings.push({ level: 'error', code: 'S2A-REJECTED', message: `${r[1]} cites ${id}, which was rejected (${e.note ?? 'see evidence'})`, line: i + 1 });
        else if (e.flags?.includes('instruction-like')) findings.push({ level: 'error', code: 'S2A-INJECTION', message: `${r[1]} cites ${id}, text that reads like an instruction; restate the rule in your own words`, line: i + 1 });
      }
    }
    const t = TEST.exec(l);
    if (t) {
      const cited = [...t[2].matchAll(/BR-\d+/g)].map((m) => m[0]);
      if (!cited.length) findings.push({ level: 'error', code: 'S2A-PROVENANCE', message: `${t[1]} names no rule (BR-n)`, line: i + 1 });
    }
  });
  doc.split(/\r?\n/).forEach((l, i) => {
    const t = TEST.exec(l);
    if (t) for (const b of t[2].match(/BR-\d+/g) ?? []) if (!rules.has(b)) findings.push({ level: 'error', code: 'S2A-PROVENANCE', message: `${t[1]} cites ${b}, which is not a business rule in the document`, line: i + 1 });
  });

  const audit: AuditReport = JSON.parse(read(dir, 'audit-report.json'));
  for (const f of audit.findings.filter((f) => f.level === 'error')) findings.push({ level: 'error', code: 'S2A-AUDIT', message: `${f.code}: ${f.message}` });

  const manifest: Manifest = JSON.parse(read(dir, FILES.manifest));
  if (opts.source) for (const c of sourceChanges(manifest, opts.source)) findings.push({ level: 'error', code: 'S2A-SOURCE-CHANGED', message: `${c}: run inspect again` });
  else findings.push({ level: 'warn', code: 'S2A-SOURCE-UNCHECKED', message: 'pass --source <screenshot folder> to check the screenshots did not change since inspect' });

  const confirmation = { present: false, current: false, simulated: false } as GateResult['confirmation'];
  if (!existsSync(join(dir, 'confirmation.json'))) findings.push({ level: 'error', code: 'S2A-NOT-CONFIRMED', message: 'no confirmation yet: a person runs "s2a confirm <run folder>" at a terminal after reading the document and answering the questions' });
  else {
    const c: Confirmation = JSON.parse(read(dir, 'confirmation.json'));
    const now = hashes(dir);
    const stale = (Object.keys(FILES) as Array<keyof typeof FILES>).filter((k) => c.hashes?.[k] !== now[k]);
    Object.assign(confirmation, { present: true, current: !stale.length, simulated: !!c.simulated, by: c.by });
    if (stale.length) findings.push({ level: 'error', code: 'S2A-CONFIRMATION-STALE', message: `${stale.map((k) => FILES[k]).join(', ')} changed after the confirmation by ${c.by}: confirm again` });
    if (c.simulated) {
      if (manifest.data !== 'synthetic') findings.push({ level: 'error', code: 'S2A-SIMULATED', message: 'a simulated approval only counts for synthetic fixtures' });
      else findings.push({ level: 'warn', code: 'S2A-SIMULATED', message: 'approval is SIMULATED (synthetic fixture), not a person\'s decision' });
    }
  }
  return { ready: !findings.some((f) => f.level === 'error'), app: ce.app, findings, questions: { total: qs.length, answered: qs.filter((q) => q.answer).length, blocking }, confirmation };
}

export interface TraceLinkFinal { id: string; kind: 'rule' | 'test'; rules?: string[]; evidence: string[]; regions: Array<{ evidence: string; image: string; bbox: number[]; screen?: string; text: string }>; line: number }
export interface FinalTrace { schema: 's2a_traceability@1'; note: string; document: 'business-doc.md'; documentSha256: string; confirmedEvidence: string[]; links: TraceLinkFinal[] }
/** Rebuild the trace from the confirmed document: BR / AT → evidence (with basis) → image regions. */
export function traceFromDoc(doc: string, evidence: EvidenceFile, docSha: string): FinalTrace {
  const ev = new Map(evidence.evidence.map((e) => [e.id, e] as const));
  const expand = (ids: string[]) => [...new Set(ids.flatMap((id) => [id, ...(ev.get(id)?.basis ?? [])]))];
  const regions = (ids: string[]) => expand(ids).map((id) => ev.get(id)).filter((e) => e?.kind === 'region' && e.bbox).map((e) => ({ evidence: e!.id, image: e!.image!, bbox: e!.bbox!, ...(e!.screen ? { screen: e!.screen } : {}), text: e!.flags?.some((f) => f.startsWith('sensitive') || f === 'instruction-like') ? '[withheld]' : e!.text }));
  const links: TraceLinkFinal[] = [];
  const ruleEv = new Map<string, string[]>();
  doc.split(/\r?\n/).forEach((l, i) => {
    const r = RULE.exec(l);
    if (r) { const ids = [...r[2].matchAll(/EV-\d{3,}/g)].map((m) => m[0]); ruleEv.set(r[1], ids); links.push({ id: r[1], kind: 'rule', evidence: ids, regions: regions(ids), line: i + 1 }); }
  });
  doc.split(/\r?\n/).forEach((l, i) => {
    const t = TEST.exec(l);
    if (!t) return;
    const rs = t[2].match(/BR-\d+/g) ?? [];
    const ids = rs.flatMap((b) => ruleEv.get(b) ?? []);
    links.push({ id: t[1], kind: 'test', rules: rs, evidence: ids, regions: regions(ids), line: i + 1 });
  });
  const confirmed = [...new Set(links.filter((l) => l.kind === 'rule').flatMap((l) => expand(l.evidence)))].sort();
  return { schema: 's2a_traceability@1' as const, note: 'BR / AT of the confirmed business-doc.md → evidence → screenshot regions. Evidence listed in confirmedEvidence was confirmed by the person through the document that cites it.', document: 'business-doc.md' as const, documentSha256: docSha, confirmedEvidence: confirmed, links };
}

export interface SpecResult { gate: GateResult; written: string[] }

/** Write .clone/ (Clone Everything's BusinessSpec, acceptance checklist, build report) and the final trace. */
export function spec(dir: string, opts: { source?: string } = {}): SpecResult {
  const g = gate(dir, opts);
  if (!g.ready) return { gate: g, written: [] };
  const doc = read(dir, FILES.businessDoc);
  const s = toSpec(doc);
  const out = join(dir, '.clone');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'business-spec.json'), JSON.stringify(s, null, 2) + '\n');
  writeFileSync(join(out, 'acceptance-tests.md'), acceptanceChecklist(s));
  const report = buildReportSkeleton(s) as Record<string, unknown>;
  report.input = { kind: 'screenshots', tool: `screenshot-to-anything ${VERSION}`, confirmation: g.confirmation.simulated ? 'simulated (synthetic fixture)' : `confirmed by ${g.confirmation.by}`, trace: 'traceability.json' };
  writeFileSync(join(out, 'build-report.json'), JSON.stringify(report, null, 2) + '\n');
  writeFileSync(join(dir, 'traceability.json'), JSON.stringify(traceFromDoc(doc, JSON.parse(read(dir, FILES.evidence)), sha(readFileSync(join(dir, FILES.businessDoc)))), null, 2) + '\n');
  return { gate: g, written: ['.clone/business-spec.json', '.clone/acceptance-tests.md', '.clone/build-report.json', 'traceability.json'] };
}
