# Verify

Run the app's real tests with JUnit reports, naming each test after the acceptance test it proves (`AT-3: …`):

```bash
node --test --test-reporter=junit --test-reporter-destination=.reports/node.xml test/*.test.ts
npx playwright test   # junit reporter → .reports/e2e.xml
s2a verify <run> --app http://127.0.0.1:4310 --api-key <key> --tests .reports/node.xml,.reports/e2e.xml --map verify-map.json --source <folder>
```

`verify` compares every label the screenshots showed (list columns, form fields, buttons, filters) with the app's own `core.meta.screens`; a label shown under another name or outside the core screens goes in `verify-map.json` with a reason (`maps`) or is left out on purpose (`excluded`). Every `AT-n` of the confirmed document needs a passing test; skipped never counts as passed.

- VERIFIED: everything required passed, inside the declared scope.
- PARTIAL: only non-critical items missing or excluded, each listed.
- BLOCKED: a failing or missing acceptance test, a missing required label, a stale confirmation or spec.

The report lists what was not compared (hidden behaviour of the source software, data history, performance beyond the tests, pixel look). Say it to the user.
