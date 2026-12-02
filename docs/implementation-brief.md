# Implementation brief

What v0.1.0 implements and tests, and what is a goal for later. Phase status: [phases/README.md](phases/README.md).

## Pipeline

```text
screenshots (+ capture-notes.md)
  → s2a inspect     read-only, content-sniffed, hashed, limits, coverage advice      manifest · capture-profile · coverage-report
  → s2a redact      optional; boxes into derived images, a person confirms              derived/ · redaction-report
  → observations    written by the user's coding agent (s2a prompt), or OCR, or a person
  → s2a extract     evidence with status, screens, workflow, formula hypotheses, audit  screenshot-evidence · screen-map · workflow-candidates · business-context · audit-report
  → s2a draft       Clone Everything business document + questions + trace + UI spec   business-doc.md · questions.md · traceability · ui-spec
  → a person edits, answers, and runs s2a confirm at a terminal                         confirmation.json (hashes)
  → s2a check/spec  gate, then BusinessSpec + acceptance tests + build report           .clone/* · traceability (final)
  → build           Clone Everything skill on an OpenSilk kit (business rules only)
  → s2a verify      labels vs core.meta.screens, AT-n vs JUnit of real runs            verification-report (VERIFIED / PARTIAL / BLOCKED)
```

## Implemented and tested (v0.1.0)

| Area | Where | Tests |
| --- | --- | --- |
| Content sniffing (PNG, JPEG, WebP headers), size / pixel / count limits, decompression-bomb refusal before decoding | `src/image/probe.ts` | `tests/inspect.test.ts` |
| Read-only inspect, SHA-256, natural order, no symlink following, no absolute path stored, git-ignored run folder, capture notes, coverage advice | `src/inspect/` | `tests/inspect.test.ts` |
| Redaction into derived PNG, own hash and provenance, confirmation, observations on the original refused afterwards | `src/redact/redact.ts` | `tests/redact.test.ts` |
| Observation contract validation, bbox checks, dedup, instruction-like and sensitive text flagged and withheld, screen grouping, field types, master-data hints, formula / sum / date-gap / running-balance hypotheses, workflow from notes vs guesses, audit | `src/evidence/` | `tests/extract.test.ts` |
| Draft in Clone Everything format with `<to confirm>` on every guess, prioritized questions, trace, UI spec | `src/draft/draft.ts` | `tests/gate.test.ts` |
| Gate: Clone Everything check, blocking questions, provenance, audit errors, source re-hash, confirmation bound to hashes, simulated only for synthetic data; spec writes BusinessSpec + final trace | `src/gate/gate.ts` | `tests/gate.test.ts` |
| Verify: JUnit reader, coverage with map / exclusions, status rules | `src/verify/verify.ts` | `tests/verify.test.ts` |
| CLI exit codes, no-TTY refusal of confirm, every output against its schema, examples rebuild byte-for-byte | `cli.ts`, `contracts/` | `tests/contracts.test.ts` |
| Two vertical slices on OpenSilk v0.7.8, real Postgres, E2E | `examples/quotation/app`, `examples/inventory/app` | 25 + 18 node tests, 6 + 4 Playwright |

## Goals, not done in v0.1.0

- Optional local OCR cross-check adapter (tesseract.js) and a vision adapter for agents without image input.
- `migrate` from an authorized export (CSV / Excel) with dry-run, mapping, reconciliation and idempotent API writes (Excel to Anything already does this for workbooks).
- Benchmarks on real-world screenshots and a from-scratch baseline (opensilk-benchmarks).
- Cross-app continuity beyond writing outbox events (delivery to another installation was not exercised).
- Screens per role compared in verify (today: the most privileged sample user's metadata).
