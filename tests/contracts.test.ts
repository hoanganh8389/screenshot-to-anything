// Every file the tool writes matches its contract; the CLI keeps its exit codes; the examples rebuild to the committed spec.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { validate, inspect, extract, draft } from '../mod.ts';
import { tmp, copyShots, observations, example, root, writeFile } from './helpers.ts';
import { makeSpec } from '../examples/make-spec.ts';

const SCHEMA: Record<string, string> = {
  'manifest.json': 'manifest.schema.json', 'capture-profile.json': 'capture-profile.schema.json', 'coverage-report.json': 'coverage-report.schema.json',
  'screenshot-evidence.json': 'screenshot-evidence.schema.json', 'screen-map.json': 'screen-map.schema.json', 'workflow-candidates.json': 'workflow-candidates.schema.json',
  'business-context.json': 'business-context.schema.json', 'audit-report.json': 'audit-report.schema.json', 'traceability.json': 'traceability.schema.json',
  'ui-spec.json': 'ui-spec.schema.json', 'confirmation.json': 'confirmation.schema.json', 'verification-report.json': 'verification-report.schema.json',
  'observations.json': 'observations.schema.json',
};

test('fresh run folders and the committed example specs match the contracts', () => {
  const dirs: string[] = [];
  for (const s of ['quotation', 'inventory']) {
    const r = inspect(copyShots(s), { out: tmp('o') });
    extract(r.runDir, observations(s)); draft(r.runDir);
    dirs.push(r.runDir, example(s, 'spec'));
  }
  let checked = 0;
  for (const d of dirs) for (const f of readdirSync(d)) {
    if (!SCHEMA[f]) continue;
    assert.deepEqual(validate(SCHEMA[f], JSON.parse(readFileSync(join(d, f), 'utf8'))), [], `${d}/${f}`);
    checked++;
  }
  assert.ok(checked >= 40, `only ${checked} files checked`);
  for (const s of ['quotation', 'inventory']) assert.deepEqual(validate('verify-map.schema.json', JSON.parse(readFileSync(example(s, 'app', 'verify-map.json'), 'utf8'))), []);
});

test('the examples rebuild from their screenshots to the committed business document and evidence', () => {
  for (const s of ['quotation', 'inventory']) {
    const before = { doc: readFileSync(example(s, 'spec', 'business-doc.md'), 'utf8'), ev: readFileSync(example(s, 'spec', 'screenshot-evidence.json'), 'utf8'), spec: readFileSync(example(s, 'spec', 'clone', 'business-spec.json'), 'utf8') };
    const report = existsSync(example(s, 'spec', 'verification-report.json')) ? readFileSync(example(s, 'spec', 'verification-report.json')) : null;
    const { gate } = makeSpec(s, { quiet: true });
    assert.equal(gate.ready, true);
    assert.equal(readFileSync(example(s, 'spec', 'business-doc.md'), 'utf8'), before.doc);
    assert.equal(readFileSync(example(s, 'spec', 'screenshot-evidence.json'), 'utf8'), before.ev);
    assert.equal(readFileSync(example(s, 'spec', 'clone', 'business-spec.json'), 'utf8'), before.spec);
    if (report) writeFileSync(example(s, 'spec', 'verification-report.json'), report); // written by s2a verify, not by makeSpec: put it back
  }
});

const cli = (...args: string[]) => spawnSync(process.execPath, ['--no-warnings', join(root, 'cli.ts'), ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

test('CLI exit codes: usage 2, refused 3, not ready / needs a person 4, ok 0', () => {
  assert.equal(cli().status, 2);
  assert.equal(cli('help').status, 0);
  assert.equal(cli('inspect').status, 2);
  const junk = tmp('junk'); writeFile(junk, 'a.png', 'not an image');
  assert.equal(cli('inspect', junk, '--out', tmp('o')).status, 3);
  const out = tmp('o');
  const ins = cli('inspect', copyShots('inventory'), '--out', out);
  assert.equal(ins.status, 0, ins.stderr);
  const run = /run folder: (.+)/.exec(ins.stdout)![1].trim();
  assert.equal(cli('extract', run, '--observations', example('inventory', 'observations.json')).status, 0);
  assert.equal(cli('draft', run).status, 0);
  assert.equal(cli('draft', run).status, 2, 'draft must not overwrite answers without --force');
  const conf = cli('confirm', run);
  assert.equal(conf.status, 4, 'an agent without a terminal must not be able to confirm');
  assert.match(conf.stderr, /person's decision/);
  assert.equal(cli('check', run).status, 4);
  assert.equal(cli('spec', run).status, 4);
  assert.equal(cli('verify', run, '--screens', example('inventory', 'app', '.reports', 'screens.json'), '--tests', example('inventory', 'app', '.reports', 'node.xml')).status, 4);
  assert.match(cli('prompt', run).stdout, /IMG-005/);
});
