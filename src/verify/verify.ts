/**
 * verify: check a built app against what the screenshots showed and what the person confirmed, inside a
 * declared scope. It does not test the app itself; it reads evidence the app's real runs produced:
 *
 *   1. screen coverage  every label the screenshots showed (list columns, form fields, buttons, filters) is in the
 *                       app's own screen metadata (core.meta.screens), or mapped / excluded with a written reason;
 *   2. acceptance       every AT-n of the confirmed document has at least one PASSING test named after it in the
 *                       JUnit reports of the app's real test runs (node --test, Playwright); skipped is never passed;
 *   3. provenance       the run was confirmed and specified from the current document.
 *
 * VERIFIED: all required checks pass inside the scope. PARTIAL: only non-critical items are excluded or missing,
 * each listed. BLOCKED: a required check fails or evidence is missing. Screenshots alone never prove that the
 * source software and the new app behave the same; the report says what was and was not compared.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { key } from '../evidence/values.ts';
import { gate } from '../gate/gate.ts';
import type { UiSpec } from '../draft/draft.ts';
import { VERSION } from '../version.ts';

export type VerifyStatus = 'VERIFIED' | 'PARTIAL' | 'BLOCKED';
export interface VerifyMap { schema: 's2a_verify_map@1'; items: Array<{ label: string; maps?: string; excluded?: string }> }
export interface CoverageItem { screen: string; kind: 'column' | 'field' | 'action' | 'filter' | 'search' | 'menu'; label: string; required: boolean; result: 'matched' | 'mapped' | 'excluded' | 'missing'; to?: string; reason?: string }
export interface TestCase { name: string; suite: string; result: 'passed' | 'failed' | 'skipped'; file: string }
export interface VerificationReport {
  schema: 's2a_verification_report@1';
  status: VerifyStatus;
  scope: string;
  tool: string;
  environment: { node: string; platform: string; date: string };
  inputs: { app: string; screens: number; testReports: string[]; documentSha256: string | null; confirmation: string };
  coverage: { total: number; matched: number; mapped: number; excluded: number; missing: number; requiredMissing: number; items: CoverageItem[] };
  acceptance: { tests: number; passed: number; failed: number; skipped: number; required: string[]; covered: string[]; notCovered: string[]; failing: string[] };
  reasons: string[];
  notCompared: string[];
}

/** Minimal JUnit XML reader (node --test --test-reporter=junit, Playwright junit reporter). */
export function parseJUnit(xml: string, file = ''): TestCase[] {
  const out: TestCase[] = [];
  const dec = (s: string) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const re = /<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g;
  for (const m of xml.matchAll(re)) {
    const attr = (n: string) => dec(new RegExp(`\\b${n}="([^"]*)"`).exec(m[1])?.[1] ?? '');
    const body = m[3] ?? '';
    const result = /<(failure|error)\b/.test(body) ? 'failed' : /<skipped\b/.test(body) ? 'skipped' : 'passed';
    out.push({ name: attr('name'), suite: attr('classname'), result, file });
  }
  return out;
}

export interface VerifyOptions { screens: { screens: Array<Record<string, any>> }; app: string; testReports: string[]; map?: VerifyMap; source?: string }

export function verify(runDir: string, opts: VerifyOptions): VerificationReport {
  const reasons: string[] = [];
  const doc = existsSync(join(runDir, 'business-doc.md')) ? readFileSync(join(runDir, 'business-doc.md')) : null;
  const trace = existsSync(join(runDir, 'traceability.json')) ? JSON.parse(readFileSync(join(runDir, 'traceability.json'), 'utf8')) : null;
  const docSha = doc ? createHash('sha256').update(doc).digest('hex') : null;
  const g = gate(runDir, { source: opts.source });
  if (!g.ready) reasons.push(`gate is not open (${g.findings.filter((f) => f.level === 'error').map((f) => f.code).join(', ')})`);
  if (!trace?.documentSha256) reasons.push('no spec yet: run spec after the confirmation');
  else if (trace.documentSha256 !== docSha) reasons.push('business-doc.md changed after spec: run spec again');

  // 1. screen coverage
  const ui: UiSpec = JSON.parse(readFileSync(join(runDir, 'ui-spec.json'), 'utf8'));
  const outOfScope = (doc?.toString('utf8') ?? '').split(/^## /m).find((s) => /^(out of scope|ngoài phạm vi)/i.test(s)) ?? '';
  const appLabels = new Map<string, string>();
  const addL = (l: unknown, where: string) => { if (typeof l === 'string' && l) appLabels.set(key(l), where); };
  for (const s of opts.screens.screens) {
    addL(s.label, `${s.key}`);
    for (const c of s.list?.columns ?? []) addL(c.label, `${s.key}.list`);
    for (const f of s.list?.filters ?? []) addL(f.label, `${s.key}.filter`);
    for (const f of s.form?.fields ?? []) addL(f.label, `${s.key}.form`);
    for (const a of [...(s.actions ?? []), ...(s.bulk ?? [])]) addL(a.title ?? a.label, `${s.key}.action ${a.id}`);
    if (s.menu?.label) addL(s.menu.label, 'menu');
  }
  const mapped = new Map((opts.map?.items ?? []).map((i) => [key(i.label), i] as const));
  const items: CoverageItem[] = [];
  const check = (screen: string, kind: CoverageItem['kind'], label: string, required: boolean) => {
    if (items.some((i) => i.screen === screen && i.kind === kind && key(i.label) === key(label))) return;
    // a filter shows its current value on screen ("Trạng thái: Tất cả"): compare the part before the colon
    const hit = appLabels.get(key(label)) ?? (kind === 'filter' && label.includes(':') ? appLabels.get(key(label.split(':')[0])) : undefined);
    const m = mapped.get(key(label));
    if (hit) items.push({ screen, kind, label, required, result: 'matched', to: hit });
    else if (m?.maps) items.push({ screen, kind, label, required, result: 'mapped', to: m.maps });
    else if (m?.excluded) items.push({ screen, kind, label, required, result: 'excluded', reason: m.excluded });
    else if (outOfScope.toLowerCase().includes(label.toLowerCase())) items.push({ screen, kind, label, required, result: 'excluded', reason: 'listed under Out of scope' });
    else items.push({ screen, kind, label, required, result: 'missing' });
  };
  for (const s of ui.screens) {
    s.columns.forEach((c) => check(s.id, 'column', c, true));
    s.fields.forEach((f) => check(s.id, 'field', f.label, true));
    s.tables.forEach((t) => t.columns.forEach((c) => check(s.id, 'column', c, true)));
    s.actions.forEach((a) => check(s.id, 'action', a, true));
    s.filters.forEach((f) => check(s.id, 'filter', f, false));
    s.search.forEach((f) => check(s.id, 'search', f, false));
  }
  const cnt = (r: CoverageItem['result']) => items.filter((i) => i.result === r).length;
  const requiredMissing = items.filter((i) => i.required && i.result === 'missing').length;
  if (requiredMissing) reasons.push(`${requiredMissing} required label(s) from the screenshots are not in the app and not mapped or excluded`);

  // 2. acceptance tests from real runs
  const tests = opts.testReports.flatMap((f) => (existsSync(f) ? parseJUnit(readFileSync(f, 'utf8'), f) : (reasons.push(`test report ${f} not found`), [])));
  const required = [...new Set((doc?.toString('utf8') ?? '').match(/^\s*-\s*(AT-\d+)\s*:/gm)?.map((l) => /AT-\d+/.exec(l)![0]) ?? [])];
  const covered: string[] = [], notCovered: string[] = [], failing: string[] = [];
  for (const at of required) {
    const mine = tests.filter((t) => new RegExp(`\\b${at}\\b`).test(`${t.suite} ${t.name}`));
    if (mine.some((t) => t.result === 'failed')) failing.push(at);
    else if (mine.length && mine.every((t) => t.result === 'passed')) covered.push(at);
    else notCovered.push(at);
  }
  const failed = tests.filter((t) => t.result === 'failed').length;
  const skipped = tests.filter((t) => t.result === 'skipped').length;
  if (!tests.length) reasons.push('no test results: run the app tests with a JUnit reporter and pass the files with --tests');
  if (failed) reasons.push(`${failed} test(s) failed`);
  if (notCovered.length) reasons.push(`acceptance tests without a passing run: ${notCovered.join(', ')}`);
  if (failing.length) reasons.push(`acceptance tests failing: ${failing.join(', ')}`);

  const blocked = reasons.length > 0;
  const partial = !blocked && (items.some((i) => !i.required && i.result === 'missing') || items.some((i) => i.result === 'excluded') || skipped > 0);
  if (!blocked && partial) {
    for (const i of items.filter((i) => !i.required && i.result === 'missing')) reasons.push(`not in the app (non-critical): ${i.kind} "${i.label}" on ${i.screen}`);
    for (const i of items.filter((i) => i.result === 'excluded')) reasons.push(`excluded: ${i.kind} "${i.label}" (${i.reason})`);
    if (skipped) reasons.push(`${skipped} test(s) skipped (not counted as passed)`);
  }
  const report: VerificationReport = {
    schema: 's2a_verification_report@1',
    status: blocked ? 'BLOCKED' : partial ? 'PARTIAL' : 'VERIFIED',
    scope: 'Labels the screenshots showed vs the app\'s screen metadata; acceptance tests of the confirmed business document vs the app\'s real test runs.',
    tool: `screenshot-to-anything ${VERSION}`,
    environment: { node: process.version, platform: `${process.platform}-${process.arch}`, date: new Date().toISOString() },
    inputs: { app: opts.app, screens: opts.screens.screens.length, testReports: opts.testReports.map((f) => f.replace(/\\/g, '/').split('/').slice(-3).join('/')), documentSha256: docSha, confirmation: g.confirmation.present ? (g.confirmation.simulated ? 'simulated (synthetic fixture)' : `confirmed by ${g.confirmation.by}`) : 'missing' },
    coverage: { total: items.length, matched: cnt('matched'), mapped: cnt('mapped'), excluded: cnt('excluded'), missing: cnt('missing'), requiredMissing, items },
    acceptance: { tests: tests.length, passed: tests.filter((t) => t.result === 'passed').length, failed, skipped, required, covered, notCovered, failing },
    reasons,
    notCompared: [
      'Behaviour of the source software beyond what the screenshots and capture notes show (hidden rules, background jobs, permissions not captured).',
      'Data migration and history: screenshots cannot reconstruct complete records; use an authorized export and its own reconciliation.',
      'Pixel similarity: the app uses its own OpenSilk screens on purpose; look and brand of the source are not copied.',
      'Performance and scale beyond the tests that ran.',
    ],
  };
  writeFileSync(join(runDir, 'verification-report.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}
