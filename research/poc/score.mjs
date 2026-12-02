// Score observations against the gold labels of the synthetic screens.
// A gold element is "read" when some observation on the same image has the same normalized text, and
// "grounded" when, in addition, the observation's bbox centre falls inside the gold bbox (8 px margin)
// or the boxes overlap with IoU >= 0.3. Precision counts observations that read some gold element.
export const norm = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').replace(/^[+\s]+|[\s.:;,]+$/g, '').trim();

const iou = (a, b) => {
  const [ax, ay, aw, ah] = a, [bx, by, bw, bh] = b;
  const x = Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx)), y = Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));
  const i = x * y; const u = aw * ah + bw * bh - i;
  return u > 0 ? i / u : 0;
};
const centreIn = (o, g, m = 8) => { const cx = o[0] + o[2] / 2, cy = o[1] + o[3] / 2; return cx >= g[0] - m && cx <= g[0] + g[2] + m && cy >= g[1] - m && cy <= g[1] + g[3] + m; };
export const grounded = (o, g) => Array.isArray(o) && o.length === 4 && (centreIn(o, g) || iou(o, g) >= 0.3);

/** gold: s2a_gold@1, obs: s2a_observations@1 (image ids IMG-001… in gold screen order). */
export function score(gold, obs, { skip = ['banner'] } = {}) {
  const perImage = [];
  const t = { gold: 0, read: 0, grounded: 0, observed: 0, correct: 0, component: 0, states: 0, stateOk: 0 };
  gold.screens.forEach((sc, i) => {
    const id = `IMG-${String(i + 1).padStart(3, '0')}`;
    const im = obs.images.find((x) => x.image === id) ?? { regions: [] };
    const golds = sc.elements.filter((e) => e.text && !skip.includes(e.component));
    const used = new Set();
    let read = 0, ground = 0, comp = 0;
    for (const g of golds) {
      const cands = im.regions.map((r, k) => [r, k]).filter(([r]) => norm(r.text) === norm(g.text));
      if (!cands.length) continue;
      read++;
      const hit = cands.find(([r, k]) => !used.has(k) && grounded(r.bbox, g.bbox)) ?? cands.find(([, k]) => !used.has(k)) ?? cands[0];
      used.add(hit[1]);
      if (grounded(hit[0].bbox, g.bbox)) ground++;
      if (hit[0].component === g.component) comp++;
    }
    const goldTexts = new Set(golds.map((g) => norm(g.text)));
    const correct = im.regions.filter((r) => goldTexts.has(norm(r.text))).length;
    t.gold += golds.length; t.read += read; t.grounded += ground; t.component += comp; t.observed += im.regions.length; t.correct += correct;
    t.states++; if (im.screen?.state === sc.state) t.stateOk++;
    perImage.push({ image: id, file: sc.file, gold: golds.length, read, grounded: ground, observed: im.regions.length, correct, state: im.screen?.state ?? null, goldState: sc.state });
  });
  const r = (a, b) => (b ? Math.round((a / b) * 1000) / 1000 : null);
  return { totals: { ...t, textRecall: r(t.read, t.gold), groundedRecall: r(t.grounded, t.gold), precision: r(t.correct, t.observed), componentAccuracy: r(t.component, t.read), stateAccuracy: r(t.stateOk, t.states) }, perImage };
}

/** OCR lines (no components): a gold element counts as read when its text is contained in a line on the same image whose box contains its centre. */
export function scoreOcr(gold, ocr, { skip = ['banner'] } = {}) {
  const t = { gold: 0, read: 0, grounded: 0, words: 0, wordsCorrect: 0 };
  const perImage = [];
  gold.screens.forEach((sc, i) => {
    const lines = ocr.images[i]?.lines ?? [];
    const golds = sc.elements.filter((e) => e.text && !skip.includes(e.component));
    let read = 0, ground = 0;
    for (const g of golds) {
      const n = norm(g.text);
      const inLines = lines.filter((l) => norm(l.text).includes(n));
      if (!inLines.length) continue;
      read++;
      if (inLines.some((l) => centreIn([g.bbox[0], g.bbox[1], g.bbox[2], g.bbox[3]], l.bbox, 4) || grounded(l.bbox, g.bbox))) ground++;
    }
    const tokens = new Set(golds.flatMap((g) => norm(g.text).split(/[\s·]+/)));
    const words = lines.flatMap((l) => norm(l.text).split(/[\s·]+/)).filter(Boolean);
    const ok = words.filter((w) => tokens.has(w)).length;
    t.gold += golds.length; t.read += read; t.grounded += ground; t.words += words.length; t.wordsCorrect += ok;
    perImage.push({ file: sc.file, gold: golds.length, read, grounded: ground, words: words.length, wordsCorrect: ok });
  });
  const r = (a, b) => (b ? Math.round((a / b) * 1000) / 1000 : null);
  return { totals: { ...t, textRecall: r(t.read, t.gold), groundedRecall: r(t.grounded, t.gold), wordPrecision: r(t.wordsCorrect, t.words) }, perImage };
}
