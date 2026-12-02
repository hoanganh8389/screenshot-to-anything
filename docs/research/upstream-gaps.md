# Upstream gaps found while building the examples

Found on 2026-12-03 against open-silk v0.7.8, clone-everything `3f59c4a`, opensilk-agent-kit `7e15010`. None was patched locally; each is worked around in the example and named here so it can become an upstream issue or PR.

| # | Where | Gap | Effect on the examples | Workaround here | Proposed upstream |
| --- | --- | --- | --- | --- | --- |
| G1 | open-silk entity framework | No computed or read-only field (`Tổng tiền`, `On hand`, `Status`): every field of a writable entity is an input on the form | the form shows them; a person could type them | `registerValidator` refuses a typed value, a trigger is the second line | `field.*({ computed: true })` or `readOnly: 'server'`: kept out of create / update input, shown read-only |
| G2 | open-silk web-shell | No header-and-lines document screen | lines need their own component | a widget in the public slot `detail:<screen>:after-info` (`registerSlotWidget`) | a `lines` view in `defineScreen`, or a documented lines widget |
| G3 | open-silk HTTP errors | A domain trigger's `RAISE EXCEPTION` (P0001) is returned as CONFLICT with reason `LEDGER_APPEND_ONLY` | wrong reason tag on "Chỉ lưu trữ được báo giá Nháp." | rules are checked in validators first, the trigger only backs them | a neutral reason (`DB_RULE`) for P0001 outside the ledger tables |
| G4 | open-silk entity framework | No validator hook on archive / restore | "delete only drafts" (BR-10) can only be enforced by a trigger | trigger | run validators with `op: 'archive'` |
| G5 | open-silk row-level security | Only the tenant is set per connection, not the actor: no "own records only" scope for lists | the quotation owner chose "everyone sees everything" | scope answered within what the core supports | `bizcity.actor` setting + an `own` list scope |
| G6 | open-silk web-shell 0.7.8 | Shell texts are Vietnamese only ("Thêm …", "Huỷ", "Xuất CSV", "Tìm …") | the English stock app shows Vietnamese buttons | none (i18n foundation is on `main`, not released) | ship the i18n foundation in a release |
| G7 | open-silk activity log | Shows `user:<id>` instead of the person's name | "Người lập" / "Posted by" need their own field | `posted_by` field written by the post action | resolve the actor's display name |
| G8 | open-silk web-shell | List filters declared in `defineScreen` are not drawn as controls on the list | filter "Trạng thái" exists in metadata only | search works; filters via URL / API | draw the declared filters |
| G9 | clone-everything `route` | A quotation app with money but no ledger is routed to `opensilk-accounting-kit` ("money reaches a ledger") | wrong kit suggested | built on the core (agent-kit route) and said so | route to the accounting kit only when the document posts money |
| G10 | clone-everything distribution | Not on npm or JSR | this package depends on it by GitHub commit; JSR cannot take that dependency | npm / GitHub install only; JSR blocked (see release notes) | publish `@opensilk/clone-everything` (npm or JSR) |
| G11 | opensilk-agent-kit | Pins core v0.7.0; current release v0.7.8 | the examples use v0.7.8 directly | none | bump the pin with its conformance run |
