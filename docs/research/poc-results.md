# PoC results (P0)

Run on 2026-12-03, Windows 11, Node 24.15.0. Everything here can be re-run; numbers are re-scored by `npm run bench`.

## Fixtures

Two fictional business apps drawn from scratch as HTML ([tests/fixtures/source/screens.mjs](../../tests/fixtures/source/screens.mjs)) and screenshotted by Playwright at 1280×800 (`npm run fixtures`). No vendor UI, logo or data.

| Slice | Language | Screens | Labelled elements |
| --- | --- | --- | --- |
| quotation ("Bán Hàng Mẫu") | Vietnamese | 6 (list, create, detail, error, after-action, empty) | 200 |
| inventory ("Demo Stock") | English | 5 (list, create, after-action, error, report) | 138 |

Gold labels (text + pixel box of every element) are written from the DOM ([tests/fixtures/gold/](../../tests/fixtures/gold/)), so scoring needs no hand labelling. The banner "SAMPLE DATA" is excluded from scoring.

## 1. Coding agent vision, blind

A fresh subagent (Claude Opus 5.5 through Claude Code) got only the PNG files and `contracts/observations.schema.json`, with the instruction not to open anything else (in particular not the HTML or the gold labels). It wrote [research/poc/out/agent-*.json](../../research/poc/out/). Recorded cost of that run: 86,597 tokens, 13 tool calls, 111 s for the 11 images (about 7,900 tokens and 10 s per image).

| Slice | Schema errors | Text recall | Grounded recall | Precision | Component accuracy | Screen state |
| --- | --- | --- | --- | --- | --- | --- |
| quotation | 0 | 0.979 | 0.974 | 0.945 | 0.995 | 6 / 6 |
| inventory | 0 | 0.946 | 0.946 | 0.910 | 1.000 | 5 / 5 |

Definitions ([research/poc/score.mjs](../../research/poc/score.mjs)): a gold element is read when an observation on the same image has the same normalized text; grounded when the observation's box centre falls in the gold box (8 px margin) or IoU ≥ 0.3; precision = observations whose text matches some gold element. Lower precision comes mostly from the agent keeping the " *" of required labels (handled by `extract`) and from merged or split cells.

## 2. tesseract.js 6.0.1 (local OCR)

`vie+eng` for the quotation slice, `eng` for inventory ([research/poc/run-tesseract.mjs](../../research/poc/run-tesseract.mjs)).

| Slice | Text recall | Grounded recall | Word precision | Time per image |
| --- | --- | --- | --- | --- |
| quotation | 0.758 | 0.706 | 0.861 | 0.5 to 1.5 s |
| inventory | 0.829 | 0.744 | 0.868 | about 0.5 s |

OCR gives lines of text with boxes and no roles: it cannot tell a column header from a button, a badge from a cell, or a form state from a detail state, which `extract` needs to group screens and draft rules.

## 3. Deterministic steps (on the agent observations)

| Slice | Screens grouped right | Formula hypotheses (kept by the owner) | Critical questions recalled | inspect + extract + draft |
| --- | --- | --- | --- | --- |
| quotation | 3 / 3 | 3 / 3 | 11 / 11 * | about 40 ms |
| inventory | 5 / 5 | 1 / 1 | 9 / 9 * | about 20 ms |

\* Against [expected-questions.json](../../tests/fixtures/gold/expected-questions.json), written by the tool's author after the tool existed. The first run recalled 10 / 11 on quotation (missed: where the unit price comes from); `draft` was changed and the same fixtures were re-run. Treat these as development checks, not as an independent measure.

## Not measured yet

- A from-scratch baseline (same screenshots, same model, no Screenshot to Anything) to compare time, tokens and correctness: planned in opensilk-benchmarks.
- Real-world screenshots (other densities, dark themes, scaled displays, cut-off tables). The fixtures are clean renders.
- PaddleOCR and OmniParser on the same fixtures.

## Conclusion

The agent the user already runs reads business screens well enough to start (above 0.94 text recall, near-perfect roles and states on clean fixtures). Local OCR alone is not enough to understand a screen. Hence ADR-0001: provider-neutral observations from the agent, validated offline; OCR only as a possible later cross-check.
