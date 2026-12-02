// Render the synthetic source screens to PNG and write gold labels (text + bbox per element) from the DOM.
//   npm run fixtures            → examples/<slice>/screenshots/*.png + tests/fixtures/gold/<slice>.json
// Deterministic enough for the benchmark: fixed viewport, fixed fonts list, no animation. PNG bytes may differ
// across machines (font rendering), so tests never pin image hashes; they read the hash from the manifest.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SLICES } from './screens.mjs';

const root = new URL('../../../', import.meta.url);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
for (const s of SLICES) {
  const shots = new URL(`examples/${s.slice}/screenshots/`, root);
  mkdirSync(shots, { recursive: true });
  const gold = { schema: 's2a_gold@1', slice: s.slice, lang: s.lang, note: 'Gold labels written from the DOM of the synthetic screens (tests/fixtures/source/screens.mjs). bbox = [x, y, width, height] in CSS pixels of a 1280x800 viewport, origin top-left.', screens: [] };
  for (const sc of s.screens) {
    await page.setContent(sc.html, { waitUntil: 'load' });
    const elements = await page.$$eval('[data-g]', (els) => els.map((e) => {
      const r = e.getBoundingClientRect();
      const text = (e.tagName === 'INPUT' ? (e.value || e.placeholder) : e.tagName === 'SELECT' ? e.options[e.selectedIndex].text : e.innerText).replace(/\s+/g, ' ').trim();
      return { component: e.dataset.g, text, bbox: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] };
    }));
    await page.screenshot({ path: fileURLToPath(new URL(sc.file, shots)) });
    gold.screens.push({ id: sc.id, file: sc.file, title: sc.title, state: sc.state, elements });
  }
  const goldDir = new URL('tests/fixtures/gold/', root);
  mkdirSync(goldDir, { recursive: true });
  writeFileSync(new URL(`${s.slice}.json`, goldDir), JSON.stringify(gold, null, 1) + '\n');
  console.log(`${s.slice}: ${s.screens.length} screens, ${gold.screens.reduce((n, x) => n + x.elements.length, 0)} labelled elements`);
}
await browser.close();
