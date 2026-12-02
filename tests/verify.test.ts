// P5: verify reads real results; skipped is never passed; status follows the declared scope.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import { verify, parseJUnit } from '../mod.ts';
import { tmp, example } from './helpers.ts';

const NODE_JUNIT = `<?xml version="1.0" encoding="utf-8"?>
<testsuites>
  <testcase name="AT-1: ok" time="0.1" classname="test"/>
  <testcase name="AT-2: failing" time="0.1" classname="test"><failure message="boom" type="testCodeFailure">x</failure></testcase>
  <testcase name="AT-3: skipped" time="0" classname="test"><skipped type="skipped" message="no db"/></testcase>
  <testsuite name="AT-4 &amp; friends"><testcase name="works" classname="AT-4 suite" time="0.1"></testcase></testsuite>
</testsuites>`;

test('parseJUnit reads node --test and Playwright JUnit, failures and skips included', () => {
  const t = parseJUnit(NODE_JUNIT);
  assert.deepEqual(t.map((x) => [x.name, x.result]), [['AT-1: ok', 'passed'], ['AT-2: failing', 'failed'], ['AT-3: skipped', 'skipped'], ['works', 'passed']]);
  assert.equal(t[3].suite, 'AT-4 suite');
});

function slice(name: string) {
  const d = join(tmp('v'), 'spec'); cpSync(example(name, 'spec'), d, { recursive: true });
  const app = example(name, 'app');
  return { d, screens: JSON.parse(readFileSync(join(app, '.reports', 'screens.json'), 'utf8')), map: JSON.parse(readFileSync(join(app, 'verify-map.json'), 'utf8')), tests: [join(app, '.reports', 'node.xml'), join(app, '.reports', 'e2e.xml')], shots: example(name, 'screenshots') };
}

test('the recorded runs of both examples are VERIFIED', () => {
  for (const name of ['quotation', 'inventory']) {
    const s = slice(name);
    const r = verify(s.d, { screens: s.screens, app: name, testReports: s.tests, map: s.map, source: s.shots });
    assert.equal(r.status, 'VERIFIED', `${name}: ${r.reasons.join('; ')}`);
    assert.equal(r.coverage.requiredMissing, 0);
    assert.deepEqual(r.acceptance.notCovered, []);
    assert.match(r.inputs.confirmation, /simulated/);
  }
});

test('a failing or skipped acceptance test, or a missing report, is BLOCKED', () => {
  const s = slice('quotation');
  const bad = join(tmp('j'), 'bad.xml');
  writeFileSync(bad, readFileSync(s.tests[0], 'utf8').replace(/(<testcase name="AT-4[^"]*"[^>]*?)(\/>|>)/, '$1><skipped message="db down"/></testcase><testcase name="ignored" classname="x">'));
  const r = verify(s.d, { screens: s.screens, app: 'q', testReports: [bad, s.tests[1]], map: s.map });
  // AT-4 also has a passing e2e test: skipped in node + passed in e2e is still not "every run passed"
  assert.equal(r.status, 'BLOCKED');
  assert.ok(r.acceptance.notCovered.includes('AT-4'));
  assert.equal(verify(s.d, { screens: s.screens, app: 'q', testReports: [], map: s.map }).status, 'BLOCKED');
});

test('a label the screenshots showed and the app lacks is BLOCKED unless mapped or excluded with a reason', () => {
  const s = slice('quotation');
  const screens = JSON.parse(JSON.stringify(s.screens));
  const list = screens.screens.find((x: any) => x.key === 'quote.quotation').list;
  list.columns = list.columns.filter((c: any) => c.label !== 'Hiệu lực đến');
  const formFields = screens.screens.find((x: any) => x.key === 'quote.quotation').form.fields;
  screens.screens.find((x: any) => x.key === 'quote.quotation').form.fields = formFields.filter((f: any) => f.label !== 'Hiệu lực đến');
  const r = verify(s.d, { screens, app: 'q', testReports: s.tests, map: s.map });
  assert.equal(r.status, 'BLOCKED');
  assert.ok(r.coverage.items.some((i) => i.label === 'Hiệu lực đến' && i.result === 'missing'));
  const map = { ...s.map, items: [...s.map.items, { label: 'Hiệu lực đến', excluded: 'owner moved it to a later version' }] };
  const p = verify(s.d, { screens, app: 'q', testReports: s.tests, map });
  assert.equal(p.status, 'PARTIAL');
  assert.ok(p.reasons.some((x) => /excluded: .*Hiệu lực đến/.test(x)));
});

test('a document changed after spec blocks verification', () => {
  const s = slice('inventory');
  const doc = join(s.d, 'business-doc.md');
  writeFileSync(doc, readFileSync(doc, 'utf8') + '\n');
  const r = verify(s.d, { screens: s.screens, app: 'i', testReports: s.tests, map: s.map });
  assert.equal(r.status, 'BLOCKED');
  assert.ok(r.reasons.some((x) => /gate is not open|changed after spec/.test(x)));
});
