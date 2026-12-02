// P1: content sniffing, limits, hashing, path safety, capture notes, coverage, privacy of the manifest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, symlinkSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { probe, inspect, sourceChanges, parseNotes, RefusedError } from '../mod.ts';
import { png, jpg, webpHeader, pngBomb, tmp, writeFile, copyShots, example } from './helpers.ts';

test('probe reads type and size from the content, not the extension', () => {
  assert.deepEqual(probe(png(40, 20)), { type: 'png', width: 40, height: 20 });
  assert.deepEqual(probe(jpg(33, 17)), { type: 'jpeg', width: 33, height: 17 });
  assert.deepEqual(probe(webpHeader(1280, 800)), { type: 'webp', width: 1280, height: 800 });
});

test('probe refuses non-images, truncated files and decompression bombs before decoding', () => {
  const code = (b: Buffer) => { try { probe(b); return 'ok'; } catch (e) { return (e as RefusedError).code; } };
  assert.equal(code(Buffer.from('<?php echo 1;')), 'S2A-IMAGE-TYPE');
  assert.equal(code(Buffer.from('%PDF-1.7 ...')), 'S2A-IMAGE-TYPE');
  assert.equal(code(png().subarray(0, 20)), 'S2A-IMAGE-CORRUPT');
  assert.equal(code(pngBomb()), 'S2A-LIMIT-PIXELS');
  assert.equal(code(webpHeader(16000, 16000)), 'S2A-LIMIT-PIXELS');
  assert.equal(code(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xd9])])), 'S2A-IMAGE-CORRUPT');
  assert.throws(() => probe(png(), { maxBytes: 10, maxWidth: 1e5, maxHeight: 1e5, maxPixels: 1e10, maxFiles: 9 }), (e: unknown) => (e as RefusedError).code === 'S2A-LIMIT-BYTES');
});

test('inspect hashes every screenshot, keeps the order of the names and never stores the absolute folder', () => {
  const shots = copyShots('quotation');
  const out = tmp('out');
  const r = inspect(shots, { out });
  assert.equal(r.manifest.images.length, 6);
  assert.deepEqual(r.manifest.images.map((i) => i.id), ['IMG-001', 'IMG-002', 'IMG-003', 'IMG-004', 'IMG-005', 'IMG-006']);
  assert.equal(r.manifest.images[0].file, '01-danh-sach-bao-gia.png');
  const sha = createHash('sha256').update(readFileSync(join(shots, '01-danh-sach-bao-gia.png'))).digest('hex');
  assert.equal(r.manifest.images[0].sha256, sha);
  assert.equal(r.manifest.data, 'synthetic');
  const text = readFileSync(join(r.runDir, 'manifest.json'), 'utf8');
  assert.ok(!text.includes(shots) && !text.includes(shots.replace(/\\/g, '/')), 'absolute path leaked into the manifest');
  assert.ok(existsSync(join(out, '.gitignore')), 'run folder is not git-ignored');
  // same input → same run id (reproducible)
  assert.equal(inspect(shots, { out: tmp('out2') }).manifest.run, r.manifest.run);
});

test('inspect never writes next to the screenshots and leaves them unchanged', () => {
  const shots = copyShots('inventory');
  const before = readFileSync(join(shots, '01-items.png'));
  inspect(shots, { out: tmp('out') });
  assert.deepEqual(readFileSync(join(shots, '01-items.png')), before);
  assert.ok(!existsSync(join(shots, '.screenshot-to-anything')));
});

test('inspect refuses wrong content, symbolic links and junctions out of the folder', () => {
  const d = tmp('mixed');
  writeFile(d, '01-ok.png', png());
  writeFile(d, '02-fake.png', '<html>not an image</html>');
  writeFile(d, '03-really-jpeg.png', jpg());
  writeFile(d, '04-bomb.png', pngBomb());
  const outside = tmp('outside'); writeFile(outside, 'secret.png', png());
  let linked = false;
  try { symlinkSync(outside, join(d, 'linked'), 'junction'); linked = true; } catch { /* no junction support: covered by the file link below */ }
  try { symlinkSync(join(outside, 'secret.png'), join(d, '05-link.png'), 'file'); linked = true; } catch { /* Windows without the privilege */ }
  const r = inspect(d, { out: tmp('out') });
  const refused = Object.fromEntries(r.manifest.refused.map((f) => [f.file, f.code]));
  assert.equal(refused['02-fake.png'], 'S2A-IMAGE-TYPE');
  assert.equal(refused['04-bomb.png'], 'S2A-LIMIT-PIXELS');
  assert.equal(refused['03-really-jpeg.png'], 'S2A-IMAGE-EXT');
  assert.ok(r.manifest.images.some((i) => i.file === '03-really-jpeg.png' && i.type === 'jpeg'), 'content decides the type');
  assert.ok(!r.manifest.images.some((i) => i.file.includes('secret')), 'followed a link out of the folder');
  if (linked) assert.ok(r.manifest.refused.some((f) => f.code === 'S2A-SYMLINK'));
});

test('inspect refuses a folder with no screenshot and too many files', () => {
  const empty = tmp('empty'); writeFile(empty, 'readme.txt', 'x');
  assert.throws(() => inspect(empty, { out: tmp('o') }), (e: unknown) => (e as RefusedError).code === 'S2A-NO-IMAGES');
  const many = tmp('many'); for (let i = 0; i < 4; i++) writeFile(many, `${i}.png`, png());
  assert.throws(() => inspect(many, { out: tmp('o'), limits: { maxFiles: 3 } }), (e: unknown) => (e as RefusedError).code === 'S2A-LIMIT-FILES');
});

test('capture notes: explicit transitions, unknown states and half-written transitions are reported', () => {
  const n = parseNotes(`App: X\nData: sanitized\n| File | State | Action | Next |\n| a.png | list | | |\n| b.png | weird | Save | c.png |\n| c.png | detail | Send | |\n`);
  assert.equal(n.app, 'X'); assert.equal(n.data, 'sanitized');
  assert.equal(n.rows.length, 3);
  assert.ok(n.problems.some((p) => /unknown state "weird"/.test(p.message)));
  assert.ok(n.problems.some((p) => /Action and Next go together/.test(p.message)));
  const r = inspect(copyShots('quotation'), { out: tmp('o') });
  assert.deepEqual(r.profile.transitions.map((t) => `${t.from}>${t.to}`), ['IMG-002>IMG-003', 'IMG-003>IMG-005']);
  assert.ok(r.profile.transitions.every((t) => t.basis === 'capture-note'));
});

test('coverage advice: one screenshot is enough to start, and the report says what is missing', () => {
  const d = tmp('one'); writeFile(d, 'only.png', png());
  const r = inspect(d, { out: tmp('o') });
  assert.ok(r.coverage.advice.some((a) => /One screenshot is enough/.test(a)));
  assert.ok(r.coverage.advice.some((a) => /No error state/.test(a)));
});

test('sourceChanges notices a changed, missing or replaced screenshot', () => {
  const shots = copyShots('quotation');
  const r = inspect(shots, { out: tmp('o') });
  assert.deepEqual(sourceChanges(r.manifest, shots), []);
  writeFileSync(join(shots, '02-tao-bao-gia.png'), png());
  assert.match(sourceChanges(r.manifest, shots).join(), /02-tao-bao-gia.png: changed/);
  const other = join(tmp('x'), 'screenshots'); mkdirSync(other);
  assert.equal(sourceChanges(r.manifest, other).length, 6);
  assert.ok(existsSync(example('quotation', 'screenshots', '02-tao-bao-gia.png')), 'test changed the committed example');
});
