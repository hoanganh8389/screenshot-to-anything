# Changelog

## Unreleased

- Skill: the pinned AgentLess commit is now v0.1.1 (`94f4d4b`), which adds how to read business rules written as Silk Threads. The normal workflow is unchanged. <!-- [2026-12-15 04:14 PM Johnny Chu - Chu Hoàng Anh] MAT-14 ON-06 -->
- Skill: when the user wants something other than a rebuild, choose the route with [AgentLess](https://github.com/hoanganh8389/agentless-skill) (pinned commit, `v0.1.0-experimental.3`). The normal workflow is unchanged and reads nothing extra. <!-- [2026-12-12 11:05 PM Johnny Chu - Chu Hoàng Anh] AGENTLESS-PILOT -->

## 0.1.0 (2026-12-03)

First release.

- `s2a` CLI and SDK: capture-guide, inspect, prompt, redact (+ confirm), extract, draft, confirm, check, spec, verify. Exit codes 0 / 2 / 3 / 4.
- Contracts `s2a_*@1` for every file written (16 JSON Schemas), observations from any reader (coding agent, OCR, person).
- Evidence with status; screen grouping; formula, total, date-gap and running-balance hypotheses checked on every row; instruction-like and sensitive text flagged and withheld.
- Gate on Clone Everything's own check (`3f59c4a`), confirmation bound to hashes and needing a terminal; simulated approval for synthetic fixtures only.
- Verify: labels vs the app's screen metadata, acceptance tests vs JUnit of real runs; VERIFIED / PARTIAL / BLOCKED.
- Agent Skill `skills/screenshot-to-anything` with six references.
- Two synthetic slices rebuilt on OpenSilk v0.7.8: quotation (Vietnamese) and stock (English); both VERIFIED in their declared scope.
- PoC: blind coding-agent reading vs tesseract.js on DOM-labelled fixtures.
