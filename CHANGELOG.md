# Changelog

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
