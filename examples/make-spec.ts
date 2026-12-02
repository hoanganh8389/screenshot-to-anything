/**
 * Rebuild the confirmed spec of a synthetic example from its screenshots, end to end, with the library:
 *   inspect → extract (the blind agent's observations) → draft → the owner's answers → SIMULATED confirmation
 *   → check (screenshots re-hashed) → spec → copy everything into examples/<slice>/spec/.
 *
 *   node examples/make-spec.ts quotation|inventory
 *
 * The owner is fictional and the confirmation is simulated (allowed only because the capture notes say
 * "Data: synthetic"); every report says so. With real screenshots a person confirms with `s2a confirm`.
 */
import { readFileSync, copyFileSync, mkdirSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { inspect, extract, draft, confirm, gate, spec } from '../mod.ts';

export function makeSpec(slice: string, opts: { quiet?: boolean } = {}) {
  const here = fileURLToPath(new URL(`./${slice}/`, import.meta.url));
  const shots = join(here, 'screenshots');
  const tmp = mkdtempSync(join(tmpdir(), `s2a-${slice}-`));
  const r = inspect(shots, { out: tmp });
  extract(r.runDir, JSON.parse(readFileSync(join(here, 'observations.json'), 'utf8')));
  draft(r.runDir);
  copyFileSync(join(here, 'owner', 'business-doc.md'), join(r.runDir, 'business-doc.md'));
  copyFileSync(join(here, 'owner', 'questions.md'), join(r.runDir, 'questions.md'));
  confirm(r.runDir, { by: 'fictional owner (synthetic example)', simulated: true, at: '2026-12-03T00:00:00.000Z' }); // fixed time: the rebuild is byte-for-byte reproducible
  const g = gate(r.runDir, { source: shots });
  const s = spec(r.runDir, { source: shots });
  if (!s.gate.ready) throw new Error(`gate not open for ${slice}:\n${g.findings.filter((f) => f.level === 'error').map((f) => `  ${f.code} ${f.message}`).join('\n')}`);
  const out = join(here, 'spec');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'clone'), { recursive: true });
  for (const f of readdirSync(r.runDir)) if (statSync(join(r.runDir, f)).isFile()) copyFileSync(join(r.runDir, f), join(out, f));
  for (const f of readdirSync(join(r.runDir, '.clone'))) copyFileSync(join(r.runDir, '.clone', f), join(out, 'clone', f));
  rmSync(tmp, { recursive: true, force: true });
  if (!opts.quiet) {
    console.log(`${slice}: READY (simulated confirmation) · ${g.questions.answered}/${g.questions.total} questions answered`);
    for (const f of g.findings.filter((f) => f.level !== 'info')) console.log(`  ${f.level} ${f.code}: ${f.message}`);
    console.log(`  wrote examples/${slice}/spec/ (${readdirSync(out).length} files)`);
  }
  return { gate: g, out };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) makeSpec(process.argv[2] ?? 'quotation');
