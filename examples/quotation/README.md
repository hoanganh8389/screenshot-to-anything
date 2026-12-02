# Example: quotations, rebuilt from 6 screenshots (Vietnamese)

The "rented" tool is fictional and drawn for this repository ([tests/fixtures/source/screens.mjs](../../tests/fixtures/source/screens.mjs)). Everything is synthetic.

| Step | Files |
| --- | --- |
| Screenshots and capture notes | [screenshots/](screenshots/) |
| What a blind coding agent read | [observations.json](observations.json) |
| Owner's answers (fictional owner) | [owner/business-doc.md](owner/business-doc.md), [owner/questions.md](owner/questions.md) |
| Confirmed spec, evidence, trace, verification report | [spec/](spec/) (rebuild: `node examples/make-spec.ts quotation`) |
| The app on OpenSilk v0.7.8 | [app/](app/) |

What the screenshots proved and the owner confirmed: `Thành tiền = Số lượng × Đơn giá × (1 − Chiết khấu %)` on every line seen, `Tổng cộng` = sum of lines, `Hiệu lực đến` = date + 15 days, the discount message "Chiết khấu không được vượt quá 30%.", the lock after "Gửi khách hàng". What the owner added after the questions: number format BG-####, price from the price list, delete = archive for drafts only, won / lost only after sending.

## Run the app

```bash
cd examples/quotation/app && npm install
docker run -d --name s2a-pg -e POSTGRES_USER=s2a -e POSTGRES_PASSWORD=s2a -p 127.0.0.1:55441:5432 postgres:16-alpine
docker exec s2a-pg psql -U s2a -c "CREATE DATABASE quote_dev"
DEV=1 DATABASE_URL=postgres://s2a:s2a@127.0.0.1:55441/quote_dev npm start      # http://127.0.0.1:4310, sample users in the top bar
```

## Test and verify

```bash
export TEST_DATABASE_URL=postgres://s2a:s2a@127.0.0.1:55441/postgres            # each run creates and drops its own database
npm run test:junit                                                              # 25 tests: rules, real Postgres, security, idempotency, outbox
npx playwright install chromium && npm run e2e                                  # 6 browser tests
node test/meta.ts                                                               # the app's own screen metadata
cd ../../.. && node cli.ts verify examples/quotation/spec --screens examples/quotation/app/.reports/screens.json \
  --tests examples/quotation/app/.reports/node.xml,examples/quotation/app/.reports/e2e.xml \
  --map examples/quotation/app/verify-map.json --source examples/quotation/screenshots     # VERIFIED
```

Not in this slice: customer master (text for now), tax, e-mail to the customer, "own records only" (the core has no actor scope yet: upstream gap G5). The core 0.7.8 has no read-only computed fields (G1): `Tổng tiền` shows on the form and a typed value is refused.
