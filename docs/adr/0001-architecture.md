# ADR-0001: Screenshot to Anything is an input adapter, the reading comes from the user's agent

Status: accepted (2026-12-03). Evidence: [reuse-matrix](../research/reuse-matrix.md), [poc-results](../research/poc-results.md).

## Context

People rent business software for years. Their screenshots show how the business runs (records, fields, states, messages, numbers), not how it is built. A tool that turns screenshots into software must not copy the vendor (code, look, brand, data), must not invent the business rules a screen does not show, and must not build another framework next to OpenSilk.

## Decision

1. **Input adapter only.** The pipeline is: inspect (read-only, hashed) → observations → evidence → draft business document + questions → a person confirms → Clone Everything `toSpec` → build on an OpenSilk kit → verify. Records, rules and tests live in Clone Everything's BusinessSpec; this repo adds sidecar contracts only ([contracts/](../../contracts/)).
2. **The reading is pluggable and provider-neutral.** The user's coding agent (or an OCR engine, or a person) writes `observations.json`; the tool never calls a model. The PoC shows a coding agent reads clean business screens at ≥ 0.94 text recall with near-perfect roles; local OCR alone gives text without roles (0.76 to 0.83 recall). No OCR or vision dependency ships in v0.1.0.
3. **Deterministic core.** inspect, extract, draft, gate, spec and verify are pure Node with three small dependencies (clone-everything by commit, pngjs, jpeg-js); they run offline and give the same output for the same input.
4. **Evidence has a status.** observed (read, or written in the capture notes), inferred (a guess, including formulas that hold on every row seen), confirmed (only through a document a person confirmed), unknown, rejected, conflicting. A reader's confidence never confirms anything.
5. **A person confirms, bound to bytes.** `confirm` writes the SHA-256 of the document, the answers, the evidence and the manifest, and needs a terminal: an agent without a TTY cannot confirm. Any later change makes the confirmation stale. Simulated approval exists for synthetic fixtures only and is labelled in every report.
6. **Verify reads real runs.** Coverage of the labels seen against the app's own screen metadata, and every acceptance test against JUnit results of real runs. Skipped is never passed.
7. **Distribution:** one canonical Agent Skill in `skills/screenshot-to-anything/` (no duplicate at the root), an npm package with a built `dist/`, a JSR package only when its dependencies are on a registry.

## Consequences

- Image privacy depends on where the user's agent runs; the tool records `producer.remote`, withholds values from the agent context, and offers local redaction with a person's confirmation.
- Quality of the reading varies with the agent and the screenshots; fixtures are clean renders, real-world screens are not measured yet.
- An optional local OCR cross-check (tesseract.js) can be added later as an adapter, without changing the contracts.
- Upstream gaps found while building are listed in [upstream-gaps.md](../research/upstream-gaps.md), not patched here.
