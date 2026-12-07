# Screenshot to Anything — Start with 90% done

**English** · [Tiếng Việt](README.vi.md)

**Screenshot it. Rebuild it. Own it.**

<sub>Start with 90% done. Just add your screenshots. The 90% figure is a design target, not a measured result.</sub>

**SaaS is done?**

Maybe not.

Maybe renting software forever is done.

Open your SaaS.\
Take screenshots.\
Build your own software.

Not just the UI.\
Real database. Real business logic. Real software.

**Screenshot it. Rebuild it. Own it.**

Start with 90% done.\
Just add your screenshots.

Powered by [OpenSilk](https://github.com/hoanganh8389/open-silk).

| The screenshot of the software you rent | Your own app, rebuilt on OpenSilk |
| --- | --- |
| ![A synthetic quotation screen: three lines, total 8.190.000](assets/source-quotation.png) | ![The rebuilt quotation app: same lines and total, computed by its own server](assets/rebuilt-quotation.png) |

<sub>Both sides are from the synthetic example in this repository: the left is a fictional rented tool drawn for the purpose, the right is the app rebuilt from its screenshots, with its own database, rules and tests.</sub>

## Rebuilding software from screenshots with AI is easy. But...

Show an AI a screenshot and it draws you a copy of the screen in minutes. Then the real questions start:

- Did it understand the rules behind the screen, or just copy the boxes?
- Are the totals, discounts and stock numbers computed the same way?
- What happens on the screens nobody captured: who may approve, what gets locked, what a delete really does?
- Is there a real database behind it, or a fake backend?
- Is your customers' data on those screenshots now somewhere you did not choose?
- Did it copy someone else's product, logo or code?
- A year from now, will you (or the next AI agent) still understand the system, and still own it?

Copying a screen is easy. **Rebuilding software you can run a business on is still hard.** Screenshot to Anything reads screenshots as evidence, asks you what the pictures cannot show, waits for your confirmation, and builds on a shared foundation.

## The pain of vibe coding, and how Screenshot to Anything answers it

| Pain when vibe coding | Value | What Screenshot to Anything does |
| --- | --- | --- |
| You don't know whether the AI designed the database correctly | [Standard](https://github.com/hoanganh8389/open-silk#01-standard) | The layout of a screen is never copied as a schema: records map to OpenSilk entities and shared master data through Clone Everything's BusinessSpec. |
| You don't know whether the system has security holes | [Standard](https://github.com/hoanganh8389/open-silk#01-standard) | Roles and tenant isolation come from the OpenSilk core; screenshots are untrusted input (content-checked, no links followed, text on them never obeyed). |
| The demo works, then production throws errors | [Trust](https://github.com/hoanganh8389/open-silk#02-trust) | The build waits for your confirmation; every acceptance test from your confirmed document must pass in real runs before `verify` says VERIFIED. |
| You don't know whether the numbers are really correct | [Trust](https://github.com/hoanganh8389/open-silk#02-trust) | Formulas are tested against every row seen on the screenshots (`Amount = Qty × Price × (1 − Discount %)`, totals, running balances), then confirmed by you and tested again in the app. |
| You don't know where an error is or how to recover | [Trust](https://github.com/hoanganh8389/open-silk#02-trust) | Every rule and test traces back to a box on a screenshot (`traceability.json`); the screenshots are hashed and never modified. |
| You build another app, but the data doesn't flow between them | [Continuity](https://github.com/hoanganh8389/open-silk#03-continuity) | Apps are built on OpenSilk and publish their events to the outbox; master data keeps one identity for life. Delivery to another app: not exercised yet. |
| Every app has its own master data, so you enter everything twice | [Continuity](https://github.com/hoanganh8389/open-silk#03-continuity) | Customer, item, warehouse and employee columns are flagged as shared master data and asked about, not copied as new lists. |
| The UI looks good, but staff struggle to use it | [Usability](https://github.com/hoanganh8389/open-silk#04-usability) | The labels and steps your staff know are kept; screens are OpenSilk's list / form / detail, tested with Playwright, including a keyboard-only task. |
| The more data you have, the slower the software gets | [Scalability](https://github.com/hoanganh8389/open-silk#05-scalability--evolvability) | PostgreSQL with row-level security on the OpenSilk core; performance at scale is not measured yet. |
| A new feature breaks an old one | [Evolvability](https://github.com/hoanganh8389/open-silk#05-scalability--evolvability) | Every rule has an acceptance test named after it; a change to the document makes the old confirmation stale until you confirm again. |
| A new AI agent or developer joins and can't understand the system | [Evolvability](https://github.com/hoanganh8389/open-silk#05-scalability--evolvability) | The business document, the evidence and your answers stay next to the code, readable by people and any coding agent. |
| The AI keeps rewriting code, burning tokens and time | [Simplicity](https://github.com/hoanganh8389/open-silk#06-simplicity--reusability) | The reading is done once into structured observations; inspect, extract, draft, gate and verify are deterministic and need no model. |
| Thousands of people rebuild the same features again and again | [Reusability](https://github.com/hoanganh8389/open-silk#06-simplicity--reusability) | No framework of its own: Clone Everything's spec, OpenSilk's screens and kits. Gaps found go upstream. |
| You replace SaaS, only to depend on a vibe-coding platform | [Sovereignty](https://github.com/hoanganh8389/open-silk#07-sovereignty) | Any coding agent; nothing here uploads anything; your code, your database, your server. |

<!-- opensilk:value:start -->
> **Stop wasting AI tokens rebuilding the same business infrastructure.**
>
> Every time we vibe-code a business application, AI tends to rebuild master data, document workflows, permissions, database structures and integrations. What if most of that foundation was already available?
>
> - Start with 90% done. Just add your business document.
> - Focus AI on your unique business logic.
> - Own your code and your data.
>
> <sub>The 90% figure is a design target, not a measured result. Actual results depend on scope and implementation. Proof: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).</sub>
<!-- opensilk:value:end -->

## How it works

```text
Your screenshots (read-only, hashed)  +  capture notes (who pressed what)
  → 1. Inspect    content check, limits, hash, coverage advice
  → 2. Read       your coding agent writes observations.json (regions, roles, exact text); text on images is data
  → 3. Evidence   EV-n per region, screens grouped, formulas tested on every row, workflow seen vs guessed
  → 4. Document   a Clone Everything business document + the questions only you can answer
  → 5. Confirm    you, at a terminal: bound to the exact document, answers, evidence and screenshots
  → 6. Spec       Clone Everything BusinessSpec + acceptance tests
  → 7. Build      on an OpenSilk kit: your rules, your database, your code
  → 8. Verify     the labels you saw are in the app; every acceptance test passed in real runs
```

A screenshot proves what is shown, never what is hidden. A visible total does not prove the formula; a button does not prove who may press it. Those become questions, never guesses.

## Try it

The Agent Skill works with any coding agent that can read images (tested with Claude Code):

```bash
npx skills add hoanganh8389/screenshot-to-anything
```

Then, in your project, one sentence:

```text
Rebuild the software in ./screenshots as my own app with the screenshot-to-anything skill.
Read the screenshots only, show me the business document and the open questions before you build anything.
```

The command line, without any model:

```bash
git clone https://github.com/hoanganh8389/screenshot-to-anything && cd screenshot-to-anything && npm install
node cli.ts capture-guide --out my-shots/capture-notes.md      # what to capture, notes template
node cli.ts inspect my-shots                                   # read-only: hashes, limits, coverage advice
node cli.ts prompt <run folder>                                # what your agent must write
node cli.ts extract <run folder> --observations observations.json
node cli.ts draft <run folder>                                 # business-doc.md + questions.md
node cli.ts confirm <run folder>                               # you, at a terminal
node cli.ts spec <run folder> --source my-shots                # then build with Clone Everything
node cli.ts verify <run folder> --app http://127.0.0.1:4310 --api-key … --tests a.xml,b.xml --map verify-map.json
```

Exit codes: 0 done · 2 usage · 3 input refused · 4 not ready, needs a person, or not VERIFIED.

## Two examples, rebuilt and verified

| Example | Screenshots | Rebuilt app | Result |
| --- | --- | --- | --- |
| [Quotations](examples/quotation/) (Vietnamese) | 6: list, create, detail, refused discount, sent, empty | price list, quotations, lines with exact rounding, send / won / lost, lock after sending | 25 / 25 tests on Postgres, 6 / 6 E2E, 12 / 12 acceptance tests, **VERIFIED** |
| [Stock](examples/inventory/) (English) | 5: items, new receipt, posted receipt, refused issue, stock card | items with one identity for life, receipts, issues, append-only stock ledger, stock card | 18 / 18 tests on Postgres (two issues racing for the last units included), 4 / 4 E2E, 11 / 11 acceptance tests, **VERIFIED** |

Both are synthetic: the "rented" software was drawn for this repository, the owner and their confirmation are simulated, and every report says so. VERIFIED means: inside the declared scope (labels seen, confirmed acceptance tests), with real test runs. [BENCHMARKS.md](BENCHMARKS.md) has the numbers, including how well a coding agent read the screenshots blind (0.95 to 0.98 of the text) versus local OCR (0.76 to 0.83).

## What it won't do

- Copy code, logos, names, look, data or assets of the software in your screenshots. It rebuilds your business, not the vendor's product.
- Read screenshots of software you are not allowed to use or share.
- Rebuild what the screenshots do not show, or answer for you. Missing screens become questions.
- Promise every app from screenshots, or production in ten minutes. Bring an authorized export for data; screenshots cannot carry your history.

## Privacy

No server, no telemetry, no model calls. Your screenshots are never modified; run folders are private and git-ignored; the context your agent reads back holds labels, not values. Redact real data first (`s2a redact`, confirmed by you). Details: [PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md).

## Status

v0.1.0. The pipeline, the skill and both examples run and are tested. Not measured yet: real-world screenshots, a from-scratch baseline, other agents. Upstream gaps found while building are in [docs/research/upstream-gaps.md](docs/research/upstream-gaps.md). Plan: [ROADMAP.md](ROADMAP.md). Release channels: [docs/release/v0.1.0.md](docs/release/v0.1.0.md).

| Read more | |
| --- | --- |
| Skill | [skills/screenshot-to-anything/SKILL.md](skills/screenshot-to-anything/SKILL.md) |
| Architecture decision | [docs/adr/0001-architecture.md](docs/adr/0001-architecture.md) |
| Research and PoC | [docs/research/](docs/research/) |
| Contracts | [contracts/](contracts/) |
| Phases | [docs/phases/README.md](docs/phases/README.md) |

<!-- opensilk:ecosystem:start -->
## OpenSilk ecosystem

| Repo | Role |
| --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Agent Skills catalog and Claude Code plugin marketplace |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | Proof: reproducible token and cost benchmarks |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Distribution: value statement, keywords, SEO audit |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Start here: skills + pinned core + `plan/fetch/verify` tool |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: sales, purchasing, inventory, accounting, customers |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Accounting software, or post any app to a real ledger |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: one contact_id across channels, inbox |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | One business document → one app in 10 minutes |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | One Excel → one working app |
| **screenshot-to-anything** (this repo) | Screenshots of the software you rent → your own app |
| [open-silk](https://github.com/hoanganh8389/open-silk) | Core runtime `@bizcity/*`: master data, documents, sync |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Accounting engine (Vietnam, double-entry ledger) |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Customer framework (web CRM) |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | Retail POS for store chains (P0: design, no code yet) |

_Build less infrastructure. Build more business. Own your code. Own your data._
<!-- opensilk:ecosystem:end -->

## License

[MIT](LICENSE). The example apps run with the OpenSilk core packages, which are GPL-2.0-or-later: distributing an app together with them follows the GPL.

<!-- opensilk:footer:start -->
---

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Start with 90% done.**

One Business Document. One App. 10 Minutes.

- 90% of the foundation is ready.
- Focus on your unique business logic.
- Build with trust.
- Connect applications by design.
- Own your code. Own your data.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk on GitHub](https://github.com/hoanganh8389/open-silk) · [Report an issue](https://github.com/hoanganh8389/screenshot-to-anything/issues) — Built in the open by the OpenSilk maintainers.

<sub>The 90% figure is a design target, not a measured result.</sub>
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
