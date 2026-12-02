# Benchmarks

`npm run bench` re-scores the recorded reading runs and times the deterministic steps; results land in [benchmarks/results/](benchmarks/results/). Method and caveats: [docs/research/poc-results.md](docs/research/poc-results.md).

**Scope:** two synthetic apps drawn for this purpose (11 screenshots, 338 labelled elements), clean 1280×800 renders. Not real-world screenshots. The 90% figure of the tagline is a design target, not a measured result.

## Reading the screenshots

| Reader | Slice | Text recall | Grounded recall | Precision | Roles right | Screen states |
| --- | --- | --- | --- | --- | --- | --- |
| Coding agent (blind, Claude Opus 5.5 in Claude Code) | quotation (vi) | 0.979 | 0.974 | 0.945 | 0.995 | 6 / 6 |
| Coding agent (blind) | inventory (en) | 0.946 | 0.946 | 0.910 | 1.000 | 5 / 5 |
| tesseract.js 6.0.1, local | quotation (vi) | 0.758 | 0.706 | 0.861 (words) | no roles | no states |
| tesseract.js 6.0.1, local | inventory (en) | 0.829 | 0.744 | 0.868 (words) | no roles | no states |

Agent run as recorded: 86,597 tokens, 13 tool calls, 111 s for 11 images. One run, one model: N = 1, no variance reported.

## From observations to a confirmed spec

| Slice | Screens grouped | Formula hypotheses kept by the owner | Critical questions recalled * | inspect + extract + draft |
| --- | --- | --- | --- | --- |
| quotation | 3 / 3 | 3 / 3 | 11 / 11 | about 40 ms |
| inventory | 5 / 5 | 1 / 1 | 9 / 9 | about 20 ms |

\* Against a list written by the tool's author after building the tool, and after one fix found by this benchmark (first run: 10 / 11). Optimistic; an independent analyst's list is planned.

## The rebuilt apps

| Slice | Tests on real Postgres | E2E (Playwright) | Acceptance tests with a passing run | Labels of the screenshots in the app | verify |
| --- | --- | --- | --- | --- | --- |
| quotation | 25 / 25 | 6 / 6 | 12 / 12 | 20 matched, 18 mapped with a reason, 0 missing | VERIFIED |
| inventory | 18 / 18 | 4 / 4 | 11 / 11 | 30 matched, 8 mapped with a reason, 0 missing | VERIFIED |

VERIFIED inside the declared scope only: labels and acceptance tests. Not compared: hidden behaviour of the source software, data history, performance at scale, look. Confirmations of the examples are simulated (synthetic owner).

## Not measured yet

Time and tokens from screenshots to a running app against a from-scratch baseline (same screenshots, same model); real-world screenshots; other agents and models. Planned in [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).
