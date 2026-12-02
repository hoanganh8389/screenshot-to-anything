/**
 * Redaction: mask regions of a screenshot (names, phone numbers, amounts, QR codes, secrets) into a NEW image
 * in the private run folder. The original is never written. Boxes come from a plan the person (or the agent,
 * for the person to review) writes; there is no automatic detection, and the report says so.
 * A derived image counts only after `confirmRedaction`, which the CLI asks a person to do at a terminal.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { RefusedError, probe } from '../image/probe.ts';
import type { Manifest } from '../inspect/inspect.ts';
import { validate } from '../schema.ts';

export interface RedactionPlan { schema: 's2a_redaction_plan@1'; images: Array<{ image: string; boxes: Array<{ bbox: number[]; reason: string }> }> }
export interface RedactionReport {
  schema: 's2a_redaction_report@1';
  note: string;
  images: Array<{ id: string; original: string; derived: string; derivedSha256: string; boxes: Array<{ bbox: number[]; reason: string }>; confirmed: boolean }>;
}

const sha256 = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

function decode(bytes: Buffer): { width: number; height: number; data: Buffer } {
  const info = probe(bytes);
  if (info.type === 'png') { const p = PNG.sync.read(bytes); return { width: p.width, height: p.height, data: p.data }; }
  if (info.type === 'jpeg') { const j = jpeg.decode(bytes, { useTArray: false, formatAsRGBA: true, maxResolutionInMP: 60, maxMemoryUsageInMB: 512 }); return { width: j.width, height: j.height, data: j.data as Buffer }; }
  throw new RefusedError('S2A-REDACT-WEBP', 'WebP images cannot be redacted here: save the screenshot as PNG and run inspect again');
}

/** Write derived images with the boxes filled solid black. Returns the report (not yet confirmed). */
export function redact(runDir: string, source: string, plan: RedactionPlan): RedactionReport {
  const errs = validate('redaction-plan.schema.json', plan);
  if (errs.length) throw new RefusedError('S2A-PLAN', `redaction plan: ${errs.slice(0, 3).join('; ')}`);
  const manifest: Manifest = JSON.parse(readFileSync(join(runDir, 'manifest.json'), 'utf8'));
  const root = resolve(source);
  mkdirSync(join(runDir, 'derived'), { recursive: true });
  const report: RedactionReport = { schema: 's2a_redaction_report@1', note: 'Boxes were drawn from a plan, not detected automatically. Look at every derived image before confirming: anything outside the boxes is still visible.', images: [] };
  for (const p of plan.images) {
    const im = manifest.images.find((i) => i.id === p.image);
    if (!im) throw new RefusedError('S2A-PLAN', `${p.image} is not in manifest.json`);
    const file = resolve(root, im.file);
    if (!file.startsWith(root + sep)) throw new RefusedError('S2A-PATH', `${im.file} escapes the source folder`);
    const bytes = readFileSync(file);
    if (sha256(bytes) !== im.sha256) throw new RefusedError('S2A-SOURCE-CHANGED', `${im.file} changed since inspect`);
    const img = decode(bytes);
    for (const b of p.boxes) {
      const [x, y, w, h] = b.bbox.map((n) => Math.round(n));
      if (w <= 0 || h <= 0 || x >= img.width || y >= img.height || x + w <= 0 || y + h <= 0) throw new RefusedError('S2A-PLAN', `${p.image}: box ${b.bbox.join(',')} is outside the ${img.width}x${img.height} image`);
      for (let yy = Math.max(0, y); yy < Math.min(img.height, y + h); yy++) {
        for (let xx = Math.max(0, x); xx < Math.min(img.width, x + w); xx++) {
          const o = (yy * img.width + xx) * 4;
          img.data[o] = 0; img.data[o + 1] = 0; img.data[o + 2] = 0; img.data[o + 3] = 255;
        }
      }
    }
    const png = new PNG({ width: img.width, height: img.height });
    img.data.copy(png.data);
    const out = PNG.sync.write(png);
    const rel = `derived/${p.image}.png`;
    writeFileSync(join(runDir, rel), out);
    report.images.push({ id: p.image, original: im.sha256, derived: rel, derivedSha256: sha256(out), boxes: p.boxes, confirmed: false });
  }
  writeFileSync(join(runDir, 'redaction-report.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}

/** Mark the derived images as reviewed and make the manifest point to them. Call only on a person's decision. */
export function confirmRedaction(runDir: string): Manifest {
  const report: RedactionReport = JSON.parse(readFileSync(join(runDir, 'redaction-report.json'), 'utf8'));
  const manifest: Manifest = JSON.parse(readFileSync(join(runDir, 'manifest.json'), 'utf8'));
  for (const r of report.images) {
    const bytes = readFileSync(join(runDir, r.derived));
    if (sha256(bytes) !== r.derivedSha256) throw new RefusedError('S2A-REDACT-CHANGED', `${r.derived} changed after redaction`);
    const im = manifest.images.find((i) => i.id === r.id)!;
    im.derived = { file: r.derived, sha256: r.derivedSha256, redactionConfirmed: true };
    r.confirmed = true;
  }
  writeFileSync(join(runDir, 'redaction-report.json'), JSON.stringify(report, null, 2) + '\n');
  writeFileSync(join(runDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}
