// Score the blind agent observations (research/poc/out/agent-<slice>.json) against the gold labels.
import { readFileSync, writeFileSync } from 'node:fs';
import { validate } from '../../src/schema.ts';
import { score } from './score.mjs';
const root = new URL('../../', import.meta.url);
const out = { tool: 'coding agent (blind subagent, vision)', runs: [] };
for (const slice of ['quotation', 'inventory']) {
  const gold = JSON.parse(readFileSync(new URL(`tests/fixtures/gold/${slice}.json`, root)));
  const obs = JSON.parse(readFileSync(new URL(`out/agent-${slice}.json`, import.meta.url)));
  const errors = validate('observations.schema.json', obs);
  const s = score(gold, obs);
  out.runs.push({ slice, producer: obs.producer, schemaErrors: errors.length, ...s });
  console.log(`${slice}: schema errors ${errors.length}${errors.length ? ' e.g. ' + errors[0] : ''}; text recall ${s.totals.textRecall}, grounded ${s.totals.groundedRecall}, precision ${s.totals.precision}, component ${s.totals.componentAccuracy}, state ${s.totals.stateAccuracy}`);
}
writeFileSync(new URL('out/agent-score.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
