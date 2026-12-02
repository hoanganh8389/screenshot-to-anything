/**
 * Benchmark of the deterministic steps and of the recorded reading runs, on the synthetic fixtures.
 *   node benchmarks/run.ts            → benchmarks/results/<date>.json + a summary
 * Reading scores re-score the committed outputs of research/poc (blind agent, tesseract.js) against the DOM gold labels.
 * Nothing here calls a model. Token and time figures of the agent run are the ones recorded when it ran (see BENCHMARKS.md).
 */
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { inspect, extract, draft, parseQuestions } from '../mod.ts';
// @ts-ignore plain JS scorer shared with the PoC
import { score, scoreOcr } from '../research/poc/score.mjs';

const root = new URL('../', import.meta.url);
const read = (p: string) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const expected = read('tests/fixtures/gold/expected-questions.json');
const EXPECTED_SCREENS: Record<string, string[][]> = {
  quotation: [['IMG-001', 'IMG-006'], ['IMG-002', 'IMG-004'], ['IMG-003', 'IMG-005']],
  inventory: [['IMG-001'], ['IMG-002'], ['IMG-003'], ['IMG-004'], ['IMG-005']],
};
const out: any = { schema: 's2a_benchmark@1', date: new Date().toISOString().slice(0, 10), node: process.version, fixtures: 'synthetic (tests/fixtures/source/screens.mjs)', slices: [] };
for (const slice of ['quotation', 'inventory']) {
  const gold = read(`tests/fixtures/gold/${slice}.json`);
  const agent = score(gold, read(`research/poc/out/agent-${slice}.json`)).totals;
  const ocr = scoreOcr(gold, read(`research/poc/out/tesseract-${slice}.json`)).totals;
  const shots = new URL(`examples/${slice}/screenshots/`, root).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const t0 = performance.now();
  const r = inspect(shots, { out: mkdtempSync(join(tmpdir(), 's2a-bench-')) });
  const t1 = performance.now();
  const x = extract(r.runDir, read(`examples/${slice}/observations.json`));
  const t2 = performance.now();
  const d = draft(r.runDir);
  const t3 = performance.now();
  const got = x.screenMap.screens.map((s) => [...s.images].sort().join('+'));
  const want = EXPECTED_SCREENS[slice].map((g) => g.join('+'));
  const screensRight = want.filter((w) => got.includes(w)).length;
  const qs = parseQuestions(d.questionsMd);
  const text = [d.markdown, ...qs.map((q) => q.ask)].join('\n');
  const exp = expected[slice] as Array<{ id: string; impact: string; match: string }>;
  const found = exp.filter((e) => new RegExp(e.match, 'u').test(text));
  const owner = readFileSync(new URL(`examples/${slice}/owner/business-doc.md`, root), 'utf8');
  const kept = x.hypotheses.filter((h) => owner.includes(h.id));
  out.slices.push({
    slice, images: r.manifest.images.length,
    reading: {
      agent: { textRecall: agent.textRecall, groundedRecall: agent.groundedRecall, precision: agent.precision, componentAccuracy: agent.componentAccuracy, stateAccuracy: agent.stateAccuracy, goldElements: agent.gold },
      tesseract: { textRecall: ocr.textRecall, groundedRecall: ocr.groundedRecall, wordPrecision: ocr.wordPrecision, goldElements: ocr.gold },
    },
    screens: { expected: want.length, found: got.length, exact: screensRight },
    hypotheses: { proposed: x.hypotheses.length, keptByOwner: kept.length, dropped: x.hypotheses.length - kept.length, list: x.hypotheses.map((h) => h.expression) },
    questions: { total: qs.length, blocking: qs.filter((q) => ['money', 'identity', 'security', 'data-loss'].includes(q.impact)).length, expectedCritical: exp.length, recalled: found.length, missed: exp.filter((e) => !found.includes(e)).map((e) => e.id) },
    timeMs: { inspect: Math.round(t1 - t0), extract: Math.round(t2 - t1), draft: Math.round(t3 - t2) },
  });
}
mkdirSync(new URL('benchmarks/results/', root), { recursive: true });
writeFileSync(new URL(`benchmarks/results/${out.date}.json`, root), JSON.stringify(out, null, 2) + '\n');
for (const s of out.slices) console.log(`${s.slice}: agent text recall ${s.reading.agent.textRecall} (grounded ${s.reading.agent.groundedRecall}, precision ${s.reading.agent.precision}) · tesseract ${s.reading.tesseract.textRecall} · screens ${s.screens.exact}/${s.screens.expected} · hypotheses ${s.hypotheses.keptByOwner}/${s.hypotheses.proposed} kept · critical questions ${s.questions.recalled}/${s.questions.expectedCritical} (missed: ${s.questions.missed.join(', ') || '-'}) · ${s.timeMs.inspect}+${s.timeMs.extract}+${s.timeMs.draft} ms`);
