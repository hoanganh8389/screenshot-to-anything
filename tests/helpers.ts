// Test helpers: temp folders, synthetic images built in memory, the example observations.
import { mkdtempSync, mkdirSync, copyFileSync, readdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const example = (slice: string, ...p: string[]) => join(root, 'examples', slice, ...p);
export const tmp = (name = 's2a-test') => mkdtempSync(join(tmpdir(), `${name}-`));
export const observations = (slice: string) => JSON.parse(readFileSync(example(slice, 'observations.json'), 'utf8'));

/** Copy the screenshots (and notes) of an example into a fresh folder the test may change. */
export function copyShots(slice: string): string {
  const d = join(tmp(`shots-${slice}`), 'screenshots');
  mkdirSync(d, { recursive: true });
  for (const f of readdirSync(example(slice, 'screenshots'))) copyFileSync(example(slice, 'screenshots', f), join(d, f));
  return d;
}

export function png(width = 40, height = 20, rgb: [number, number, number] = [255, 255, 255]): Buffer {
  const p = new PNG({ width, height });
  for (let i = 0; i < width * height; i++) { p.data[i * 4] = rgb[0]; p.data[i * 4 + 1] = rgb[1]; p.data[i * 4 + 2] = rgb[2]; p.data[i * 4 + 3] = 255; }
  return PNG.sync.write(p);
}
export function jpg(width = 40, height = 20): Buffer {
  const data = Buffer.alloc(width * height * 4, 200);
  return jpeg.encode({ data, width, height }, 80).data;
}
/** A WebP header (VP8X, extended) claiming width x height; enough for the header reader. */
export function webpHeader(width: number, height: number): Buffer {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0); b.writeUInt32LE(22, 4); b.write('WEBP', 8); b.write('VP8X', 12); b.writeUInt32LE(10, 16);
  b.writeUIntLE(width - 1, 24, 3); b.writeUIntLE(height - 1, 27, 3);
  return b;
}
/** A valid PNG signature + IHDR claiming a huge canvas: a decompression bomb, refused before decoding. */
export function pngBomb(width = 100000, height = 100000): Buffer {
  const b = png(1, 1);
  b.writeUInt32BE(width, 16); b.writeUInt32BE(height, 20);
  return b;
}
export function writeFile(dir: string, name: string, data: Buffer | string) { writeFileSync(join(dir, name), data); return join(dir, name); }
