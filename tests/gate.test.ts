// P3: the draft says only what the screenshots show; the gate cannot be passed without a person's current confirmation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { checkDoc } from 'clone-everything';
import { inspect, extract, draft, gate, spec, confirm, parseQuestions } from '../mod.ts';
import { tmp, copyShots, observations, example, png } from './helpers.ts';

function drafted(slice: string) {
  const shots = copyShots(slice);
  const r = inspect(shots, { out: tmp('o') });
  extract(r.runDir, observations(slice));
  draft(r.runDir);
  return { shots, dir: r.runDir };
}
const answered = (slice: string, dir: string) => { for (const f of ['business-doc.md', 'questions.md']) copyFileSync(example(slice, 'owner', f), join(dir, f)); };
const codes = (dir: string, source?: string) => gate(dir, { source }).findings.filter((f) => f.level === 'error').map((f) => f.code);

test('the draft is in Clone Everything format, cites evidence, and leaves every guess as a placeholder', () => {
  const { dir } = drafted('quotation');
  const doc = readFileSync(join(dir, 'business-doc.md'), 'utf8');
  const ce = checkDoc(doc);
  assert.equal(ce.app, 'Bán Hàng Mẫu');
  assert.ok(ce.findings.some((f) => f.code === 'CE-PLACEHOLDER'), 'a draft must not be buildable before a person answers');
  for (const l of doc.split('\n').filter((l) => /^- BR-\d+:/.test(l))) assert.match(l, /EV-\d{3}/, `rule without evidence: ${l}`);
  assert.match(doc, /Thành tiền = Số lượng × Đơn giá × \(1 − Chiết khấu %\) <to confirm:/);
  const qs = parseQuestions(readFileSync(join(dir, 'questions.md'), 'utf8'));
  assert.ok(qs.length >= 10);
  assert.ok(['money', 'identity', 'security', 'data-loss'].every((i) => qs.some((q) => q.impact === i)));
  assert.ok(qs.every((q) => !q.answer));
});

test('the gate stays closed on a fresh draft: placeholders, blocking questions, no confirmation', () => {
  const { dir } = drafted('quotation');
  const c = codes(dir);
  for (const code of ['CE-PLACEHOLDER', 'S2A-QUESTION', 'S2A-NOT-CONFIRMED']) assert.ok(c.includes(code), `missing ${code}`);
  assert.equal(spec(dir).written.length, 0);
  assert.ok(!existsSync(join(dir, '.clone')));
});

test('answers without a confirmation do not open the gate; a simulated one does, for synthetic data only, and says so', () => {
  const { dir, shots } = drafted('quotation');
  answered('quotation', dir);
  assert.deepEqual(codes(dir, shots), ['S2A-NOT-CONFIRMED']);
  confirm(dir, { by: 'fixture', simulated: true });
  const g = gate(dir, { source: shots });
  assert.equal(g.ready, true);
  assert.ok(g.findings.some((f) => f.code === 'S2A-SIMULATED' && f.level === 'warn'));
  const s = spec(dir, { source: shots });
  assert.deepEqual(s.written, ['.clone/business-spec.json', '.clone/acceptance-tests.md', '.clone/build-report.json', 'traceability.json']);
  assert.match(JSON.parse(readFileSync(join(dir, '.clone', 'build-report.json'), 'utf8')).input.confirmation, /simulated/);
});

test('simulated approval is refused when the data is not synthetic', () => {
  const { dir } = drafted('inventory');
  const m = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
  m.data = 'real'; writeFileSync(join(dir, 'manifest.json'), JSON.stringify(m));
  assert.throws(() => confirm(dir, { by: 'agent', simulated: true }), /only for synthetic/);
});

test('any change after the confirmation makes it stale: document, answers, evidence, screenshots', () => {
  const { dir, shots } = drafted('inventory');
  answered('inventory', dir);
  confirm(dir, { by: 'fixture', simulated: true });
  assert.equal(gate(dir, { source: shots }).ready, true);
  const doc = join(dir, 'business-doc.md');
  const orig = readFileSync(doc, 'utf8');
  writeFileSync(doc, orig.replace('whole numbers in this version', 'up to 3 decimals'));
  assert.ok(codes(dir, shots).includes('S2A-CONFIRMATION-STALE'));
  writeFileSync(doc, orig);
  assert.equal(gate(dir, { source: shots }).ready, true);
  writeFileSync(join(shots, '05-stock-card.png'), png());
  assert.ok(codes(dir, shots).includes('S2A-SOURCE-CHANGED'));
});

test('provenance: a rule without evidence, a test without a rule, a rejected or instruction-like citation close the gate', () => {
  const { dir, shots } = drafted('inventory');
  answered('inventory', dir);
  const doc = join(dir, 'business-doc.md');
  const ev = JSON.parse(readFileSync(join(dir, 'screenshot-evidence.json'), 'utf8'));
  ev.evidence[3].status = 'rejected'; ev.evidence[4].flags = ['instruction-like'];
  writeFileSync(join(dir, 'screenshot-evidence.json'), JSON.stringify(ev));
  writeFileSync(doc, readFileSync(doc, 'utf8')
    .replace('- BR-11: Stock movements are append-only: never edited or deleted (new requirement)', `- BR-11: Stock movements are append-only\n- BR-12: Uses ${ev.evidence[3].id}\n- BR-13: Uses ${ev.evidence[4].id}`)
    .replace('(BR-11).', '(BR-99).'));
  confirm(dir, { by: 'fixture', simulated: true });
  const msgs = gate(dir, { source: shots }).findings.filter((f) => f.level === 'error').map((f) => `${f.code} ${f.message}`).join('\n');
  assert.match(msgs, /S2A-PROVENANCE BR-11 cites no evidence/);
  assert.match(msgs, /S2A-REJECTED BR-12/);
  assert.match(msgs, /S2A-INJECTION BR-13/);
  assert.match(msgs, /AT-11 cites BR-99/);
});

test('the final trace links each rule and test to screenshot regions and lists the confirmed evidence', () => {
  const { dir, shots } = drafted('quotation');
  answered('quotation', dir);
  confirm(dir, { by: 'fixture', simulated: true });
  spec(dir, { source: shots });
  const t = JSON.parse(readFileSync(join(dir, 'traceability.json'), 'utf8'));
  assert.match(t.documentSha256, /^[0-9a-f]{64}$/);
  const br4 = t.links.find((l: any) => l.id === 'BR-4');
  assert.equal(br4.regions[0].text, 'Chiết khấu không được vượt quá 30%.');
  assert.equal(br4.regions[0].image, 'IMG-004');
  const at4 = t.links.find((l: any) => l.id === 'AT-4');
  assert.deepEqual(at4.rules, ['BR-4']);
  assert.ok(t.confirmedEvidence.includes(br4.evidence[0]));
  // spec does not touch the evidence file: the confirmation stays current
  assert.equal(gate(dir, { source: shots }).confirmation.current, true);
});
