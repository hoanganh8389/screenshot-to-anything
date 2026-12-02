# Reuse matrix (P0)

Read on 2026-12-03. What already exists, what Screenshot to Anything reuses, and what it must not rebuild. Commit hashes: [kit-lock.json](../../kit-lock.json).

## Ecosystem (reused as is)

| Source | At | What it gives | Used here as |
| --- | --- | --- | --- |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | `3f59c4a` (0.2.0, MIT) | business-document format, `checkDoc`, `toSpec` (BusinessSpec with nine contracts: entity, masterData, document, workflow, permission, rule, integration, acceptance, traceability), `acceptanceChecklist`, `buildReportSkeleton`, `route`, `fit` | runtime dependency, pinned by commit; the gate calls its `checkDoc`, `spec` calls `toSpec` (no second BusinessSpec) |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | `53faae5` (0.2.0, MIT) | the input-adapter pattern: inspect read-only → evidence with states → draft with `<to confirm>` → gate → spec → verify; exit codes; JUnit-free parity report | conventions only (status words, exit codes 0/2/3/4, run folder, build script). No code dependency |
| [open-silk](https://github.com/hoanganh8389/open-silk) | `v0.7.8` (`b880b16`, GPL-2.0-or-later) | `defineEntity` / `defineScreen` (API, list / form / detail, search, filters, archive, import / export, activity log), `defineAction` (permission, Idempotency-Key, transaction, evidence receipt, outbox), `registerValidator`, `registerModulePermissions`, row-level security per tenant, `@bizcity/web-shell` (screens from metadata, public slots) | the two example apps, through the release tarballs |
| opensilk-agent-kit / crm / accounting / erp kits | see kit-lock | routing targets of Clone Everything, pinned core v0.7.0 | not vendored; the examples use core v0.7.8 directly (the kits still pin v0.7.0: upstream gap) |
| opensilk-growth | `b0cdf5a` | value statement, keywords, repository registry, README blocks, SEO audit | README blocks and registry entry (PR) |

## Reading screenshots: five options compared

| Option | Repo / license (2026-12-03) | Reads | Business meaning | Runs | Privacy | Tried here |
| --- | --- | --- | --- | --- | --- | --- |
| **The user's coding agent (vision)** | the agent the user already runs | text, components, layout, states | guesses, stored as `inferred` | no install | images go where the agent runs (often remote): recorded as `producer.remote` | **yes**, blind run, scored ([poc-results.md](poc-results.md)) |
| **tesseract.js** | naptha/tesseract.js, Apache-2.0, active | text lines with boxes | none | WASM in Node, language data downloaded once | local after the download | **yes**, scored |
| PaddleOCR | PaddlePaddle/PaddleOCR, Apache-2.0, active | text, layout, tables | none | Python + models | local | no: no Python on the PoC machine; desk review |
| OmniParser | microsoft/OmniParser, repo CC-BY-4.0 (model weights carry their own licenses, check before use), active | UI elements, icons, captions | element roles | Python, GPU recommended | local | no: heavy install, license of weights to clear; desk review |
| screenshot-to-code | abi/screenshot-to-code, MIT, active | the whole screen | none: front-end code (HTML / Tailwind / React / Vue), no database, no rules | Python + JS app calling a remote model | images go to the model provider | no: it produces a UI copy, which this project must not do; desk review |
| Playwright | microsoft/playwright, Apache-2.0 | renders and screenshots pages | none | Node | local | **yes**: draws the synthetic fixtures with DOM gold labels, runs the E2E tests of the generated apps |

## Decision (ADR-0001)

The reading is done by the user's coding agent and handed in as provider-neutral `observations.json`; the tool validates and grounds it offline. No OCR or vision dependency ships in v0.1.0. tesseract.js stays a research option for an optional local cross-check (planned). Details: [ADR-0001](../adr/0001-architecture.md).

## Not rebuilt here, on purpose

Framework, database layer, authentication, permissions, screens, BusinessSpec, generator, ledger, event bus, master-data store. Every one exists upstream; gaps are listed in [upstream-gaps.md](upstream-gaps.md) instead of patched locally.
