# Phases

Status words: **done** (runs and has tests), **partial** (part runs, the rest is listed), **blocked** (needs something outside this repo), **planned**.

| Phase | Deliverable | Status | Evidence |
| --- | --- | --- | --- |
| P0 | Upstream read and pinned, five reading options compared, two PoCs run and scored, ADR | done | [reuse-matrix](../research/reuse-matrix.md), [poc-results](../research/poc-results.md), [ADR-0001](../adr/0001-architecture.md), [kit-lock.json](../../kit-lock.json) |
| P1 | Capture guide, notes template, inspect (sniff, hash, limits, paths), redaction with confirmation | done | `tests/inspect.test.ts`, `tests/redact.test.ts` |
| P2 | Observation contract, evidence engine, screen map, workflow candidates, hypotheses, agent context, audit | done | `tests/extract.test.ts` |
| P3 | Draft, questions, trace, UI spec, confirmation bound to hashes, gate, spec | done | `tests/gate.test.ts` |
| P4 | Two apps on OpenSilk v0.7.8 from confirmed specs | done | [examples/quotation/app](../../examples/quotation/app), [examples/inventory/app](../../examples/inventory/app) |
| P5 | Unit / contract tests, Postgres integration with negative security tests, Playwright E2E, verify, benchmark | done for the synthetic scope; real-world benchmark and from-scratch baseline planned | 35 core tests, 25 + 18 app tests, 6 + 4 E2E, both slices VERIFIED, [BENCHMARKS.md](../../BENCHMARKS.md) |
| P6 | GitHub, skills.sh, JSR, npm | partial: see [release notes](../release/v0.1.0.md) for each channel | |
| P7 | README hero, launch copy, demo script, issue template | done (copy and script); recorded video planned | [launch.md](../launch.md) |
