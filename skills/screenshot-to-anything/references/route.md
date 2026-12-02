# Route and build

After `s2a confirm` (by the person) and `s2a check` READY:

```bash
s2a spec <run> --source <folder>     # .clone/business-spec.json, acceptance-tests.md, build-report.json, traceability.json
```

Then follow the Clone Everything skill (github.com/hoanganh8389/clone-everything): plan on the kit in `route.kit`, wait for the person to approve the plan, build only the business rules on OpenSilk. Check the route: a quotation app with money but no ledger does not need the accounting kit; say so and use opensilk-agent-kit.

On OpenSilk (core `@bizcity/*`, release tarballs pinned):

- Screens: `defineEntity` + `defineScreen` (list, form, detail, search, filters, archive, export, activity log) drawn by `@bizcity/web-shell`. Lines of a document: a widget in the public slot `detail:<screen>:after-info` (`registerSlotWidget`).
- Rules: `registerValidator` with the message seen on the screenshot; `defineAction` for workflow and lines (permission, Idempotency-Key, transaction, evidence, outbox event). Database constraints and triggers as the second line.
- Permissions per role with `registerModulePermissions(module, [{ key, roles }])`; tenant isolation by the core's row-level security.
- Never write a ledger, tax rate, account number or costing method yourself; accounting goes through the accounting kit's posting gate.
- Shared identity: master data keeps one id for life; documents point to the id, not the code.

Use your own design (OpenSilk screens). Do not copy the source software's look, logo, name or wording beyond the business labels the person confirmed. Examples: `examples/quotation/app`, `examples/inventory/app` in this repo.
