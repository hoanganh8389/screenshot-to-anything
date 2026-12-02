// PoC: local OCR with tesseract.js (WASM, Apache-2.0) on the synthetic screens, scored against the gold labels.
// Language data (eng, vie) is downloaded once by tesseract.js from its CDN, then OCR runs locally: no image leaves the machine.
//   node research/poc/run-tesseract.mjs
import { createWorker } from 'tesseract.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { scoreOcr } from './score.mjs';

const root = new URL('../../', import.meta.url);
const out = new URL('out/', import.meta.url);
mkdirSync(out, { recursive: true });
const result = { tool: 'tesseract.js', version: JSON.parse(readFileSync(new URL('node_modules/tesseract.js/package.json', import.meta.url))).version, date: new Date().toISOString().slice(0, 10), runs: [] };
for (const [slice, langs] of [['quotation', 'vie+eng'], ['inventory', 'eng']]) {
  const gold = JSON.parse(readFileSync(new URL(`tests/fixtures/gold/${slice}.json`, root)));
  const t0 = performance.now();
  const worker = await createWorker(langs);
  const tInit = performance.now() - t0;
  const ocr = { images: [] };
  const times = [];
  for (const sc of gold.screens) {
    const s = performance.now();
    const { data } = await worker.recognize(new URL(`examples/${slice}/screenshots/${sc.file}`, root).pathname.replace(/^\/([A-Za-z]:)/, '$1'), {}, { blocks: true });
    times.push(Math.round(performance.now() - s));
    const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map((l) => ({ text: l.text.trim(), conf: Math.round(l.confidence), bbox: [l.bbox.x0, l.bbox.y0, l.bbox.x1 - l.bbox.x0, l.bbox.y1 - l.bbox.y0] })).filter((l) => l.text);
    ocr.images.push({ file: sc.file, lines });
  }
  await worker.terminate();
  writeFileSync(new URL(`tesseract-${slice}.json`, out), JSON.stringify(ocr, null, 1) + '\n');
  const s = scoreOcr(gold, ocr);
  result.runs.push({ slice, langs, initMs: Math.round(tInit), msPerImage: times, ...s });
  console.log(`${slice}: text recall ${s.totals.textRecall}, grounded ${s.totals.groundedRecall}, word precision ${s.totals.wordPrecision}, ${times.join('/')} ms`);
}
writeFileSync(new URL('tesseract-score.json', out), JSON.stringify(result, null, 1) + '\n');
