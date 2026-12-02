// Redaction: boxes filled black in a NEW image, original untouched, own hash and provenance, a person confirms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';
import { inspect, redact, confirmRedaction, extract, RefusedError } from '../mod.ts';
import { png, jpg, webpHeader, tmp, writeFile, copyShots, observations } from './helpers.ts';

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

test('redact fills the boxes into a derived PNG, the original keeps its bytes', () => {
  const d = tmp('r'); writeFile(d, '01.png', png(50, 30, [255, 0, 0])); writeFile(d, '02.jpg', jpg(50, 30));
  const before = readFileSync(join(d, '01.png'));
  const r = inspect(d, { out: tmp('o') });
  const rep = redact(r.runDir, d, { schema: 's2a_redaction_plan@1', images: [{ image: 'IMG-001', boxes: [{ bbox: [10, 5, 10, 10], reason: 'name' }] }, { image: 'IMG-002', boxes: [{ bbox: [0, 0, 5, 5], reason: 'phone' }] }] });
  assert.deepEqual(readFileSync(join(d, '01.png')), before);
  const out = PNG.sync.read(readFileSync(join(r.runDir, rep.images[0].derived)));
  const px = (x: number, y: number) => [...out.data.subarray((y * out.width + x) * 4, (y * out.width + x) * 4 + 3)];
  assert.deepEqual(px(12, 7), [0, 0, 0]);     // inside the box
  assert.deepEqual(px(30, 20), [255, 0, 0]);  // outside the box
  assert.equal(rep.images[0].derivedSha256, sha(readFileSync(join(r.runDir, rep.images[0].derived))));
  assert.equal(rep.images[0].original, r.manifest.images[0].sha256);
  assert.equal(rep.images[0].confirmed, false);
  assert.match(rep.note, /not detected automatically/);
});

test('redact refuses boxes outside the image, unknown images, WebP and a changed original', () => {
  const d = tmp('r'); writeFile(d, '01.png', png(50, 30)); writeFile(d, '02.webp', webpHeader(50, 30));
  const r = inspect(d, { out: tmp('o') });
  const plan = (image: string, bbox: number[]) => ({ schema: 's2a_redaction_plan@1' as const, images: [{ image, boxes: [{ bbox, reason: 'name' as const }] }] });
  const code = (fn: () => unknown) => { try { fn(); return 'ok'; } catch (e) { return (e as RefusedError).code; } };
  assert.equal(code(() => redact(r.runDir, d, plan('IMG-001', [60, 0, 5, 5]))), 'S2A-PLAN');
  assert.equal(code(() => redact(r.runDir, d, plan('IMG-009', [0, 0, 5, 5]))), 'S2A-PLAN');
  assert.equal(code(() => redact(r.runDir, d, plan('IMG-002', [0, 0, 5, 5]))), 'S2A-REDACT-WEBP');
  assert.equal(code(() => redact(r.runDir, d, { schema: 's2a_redaction_plan@1', images: [{ image: 'IMG-001', boxes: [{ bbox: [0, 0, 5, 5], reason: 'because' as any }] }] })), 'S2A-PLAN');
  writeFile(d, '01.png', png(50, 30, [1, 2, 3]));
  assert.equal(code(() => redact(r.runDir, d, plan('IMG-001', [0, 0, 5, 5]))), 'S2A-SOURCE-CHANGED');
});

test('after a confirmed redaction, observations made on the original are an error', () => {
  const shots = copyShots('quotation');
  const r = inspect(shots, { out: tmp('o') });
  redact(r.runDir, shots, { schema: 's2a_redaction_plan@1', images: [{ image: 'IMG-001', boxes: [{ bbox: [395, 170, 160, 100], reason: 'name' }] }] });
  const m = confirmRedaction(r.runDir);
  assert.equal(m.images[0].derived?.redactionConfirmed, true);
  const obs = observations('quotation');
  obs.images[0].sha256 = m.images[0].sha256; // the reader looked at the original
  const x = extract(r.runDir, obs);
  assert.ok(x.audit.findings.some((f) => f.code === 'S2A-UNREDACTED' && f.level === 'error'));
  assert.equal(x.audit.ok, false);
  obs.images[0].sha256 = m.images[0].derived!.sha256; // now on the redacted image
  assert.ok(!extract(r.runDir, obs).audit.findings.some((f) => f.code === 'S2A-UNREDACTED'));
});
