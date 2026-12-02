# Example: stock, rebuilt from 5 screenshots (English)

The "rented" stock tool is fictional and drawn for this repository. Everything is synthetic.

| Step | Files |
| --- | --- |
| Screenshots and capture notes | [screenshots/](screenshots/) |
| What a blind coding agent read | [observations.json](observations.json) |
| Owner's answers (fictional owner) | [owner/business-doc.md](owner/business-doc.md), [owner/questions.md](owner/questions.md) |
| Confirmed spec, evidence, trace, verification report | [spec/](spec/) (rebuild: `node examples/make-spec.ts inventory`) |
| The app on OpenSilk v0.7.8 | [app/](app/) |

What the screenshots proved: the stock card's `Balance = previous Balance + In − Out` on every row, the refusal "Quantity exceeds stock on hand (5) for P-200.", the lock after posting. What the owner added: GR- / GI- numbers, whole quantities, posting twice posts once, one identity per item for life, an append-only stock ledger.

Shared identity: every movement points to the item's `item_id`, never to its code; changing P-110 to P-111 keeps its stock card (test AT-10). Posting writes `stock.receipt.posted` / `stock.issue.posted` to the core's outbox with the item identity; delivery to another app was not exercised.

## Run, test, verify

Same as [the quotation example](../quotation/README.md), in `examples/inventory/app`, port 4410, database of your choice. 18 tests on real Postgres (two issues racing for the last 5 units: exactly one passes), 4 browser tests, then `s2a verify examples/inventory/spec …` says VERIFIED.

Not in this slice: several warehouses, transfers, stock counts, costing (send values to an accounting app later). The core 0.7.8 shell is Vietnamese only, so this English app shows Vietnamese buttons ("Thêm …", "Huỷ"): upstream gap G6.
