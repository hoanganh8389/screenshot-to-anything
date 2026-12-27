# Screenshot to Anything — Start with 90% done

**English** · [Tiếng Việt](README.vi.md)

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — opening talks to developers; the target label moved to the numbers section -->
**Screenshot it. Rebuild it. Own it.**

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

Powered by [Open Backend](https://github.com/hoanganh8389/open-silk).

If you pay every month for software whose rules you already know by heart, the screens are the spec. Screenshot to Anything turns them into evidence and a business document you confirm, then [Clone Everything](https://github.com/hoanganh8389/clone-everything) builds your own app on Open Backend: your code, your database, your server. The reading is done once and everything after it is deterministic, so you don't pay tokens to re-describe the same screens, and you get a packaged app with tests instead of a mock-up.

| The screenshot of the software you rent | Your own app, rebuilt on Open Backend |
| --- | --- |
| ![A synthetic quotation screen: three lines, total 8.190.000](assets/source-quotation.png) | ![The rebuilt quotation app: same lines and total, computed by its own server](assets/rebuilt-quotation.png) |

<sub>Both sides are from the synthetic example in this repository: the left is a fictional rented tool drawn for the purpose, the right is the app rebuilt from its screenshots, with its own database, rules and tests.</sub>

<!-- opensilk:campaign:start -->
<p align="center"><a href="https://github.com/hoanganh8389/awesome-kill-saas"><img src="https://raw.githubusercontent.com/hoanganh8389/opensilk-growth/main/brand/kill-saas-now.svg" alt="KILL SAAS NOW. 10 minutes. 90% done. If you want." width="720"></a></p>

**KILL SAAS NOW. 10 minutes. 90% done. If you want.**

**Kill one SaaS. Own your business.**

- **Own your customers** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Own your sales** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Own your numbers** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Own your technology** — [Open Backend](https://github.com/hoanganh8389/open-backend).

**This repo: Screenshot It. Own It.**

<sub>Kill means ending a subscription by choice, after you migrate, back up and accept the result. Keep your SaaS if it is the right choice.</sub>
<!-- opensilk:campaign:end -->

<!-- opensilk:value:start -->
> **AI has intelligence. Silks give it experience.**
>
> **Agent Less. Build More.** Why pay AI to solve the same problem twice?
>
> - **Less Rebuilding:** reuse the Open Backend foundation.
> - **Less Rewriting:** reuse capabilities from Open BA.
> - **Less Rediscovery:** reuse business knowledge through Silk Threads.
>
> **This repo — Less Rebuilding:** screens you already know become your own app.
>
> [Try AgentLess Skill](https://github.com/hoanganh8389/agentless-skill#quick-start) · [Open Backend](https://github.com/hoanganh8389/open-backend) · [Open BA](https://bizcity.vn/open-library/) · [See the benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks/blob/main/BENCHMARKS.md)
>
> **Open Backend — An open-source, self-hostable, experience-driven backend for developers and AI agents.** Open Neuralese, our open semantic standard for helping AI agents find and reuse business knowledge and capabilities, is a draft today. Correct books. Your own data.
<!-- opensilk:value:end -->

<!-- [2026-12-08 12:15 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 2: the pain, how Dual Trust helps, the two-axis table (owner 2026-12-08: no internal caveats in the README) -->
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

### Why Dual Trust

AI can build a sales app very fast. But an app that runs is not necessarily correct about stock, debt, cost of goods and profit. So the rebuilt app stands on two standards: a **technical standard** from Open Backend Core, and a **business standard** from Business Specs (the business document you confirm) and Open-Kế Toán (the double-entry ledger, where money is involved).

| Technical Trust (Open Backend Core) | Business Trust (Business Specs + Open-Kế Toán) |
| --- | --- |
| Security | Business standards |
| Data integrity | Correct stock figures |
| Permissions | Correct revenue and expenses |
| Transaction safety | Document traceability |
| Upgradability | Ledger reconciliation |
| System recovery | Accounting controls |
| SelfCheck & SelfFix | Basis for tax reports |

Your rebuilt app gets both columns: the Open Backend core brings the technical side, your confirmed document and its acceptance tests bring the business side, and `verify` checks that the labels you saw are in the app and every confirmed acceptance test passes in real runs. Check by check: [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md).

### Every vibe-coding pain, and what Screenshot to Anything does

| Pain when vibe coding | Value | What Screenshot to Anything does |
| --- | --- | --- |
| You don't know whether the AI designed the database correctly | [Standard](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | The layout of a screen is never copied as a schema: records map to Open Backend entities and shared master data through Clone Everything's BusinessSpec. |
| You don't know whether the system has security holes | [Standard](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Roles and tenant isolation come from the Open Backend core; screenshots are untrusted input (content-checked, no links followed, text on them never obeyed). |
| The demo works, then production throws errors | [Trust](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | The build waits for your confirmation; every acceptance test from your confirmed document must pass in real runs before `verify` says VERIFIED. |
| You don't know whether the numbers are really correct | [Trust](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Formulas are tested against every row seen on the screenshots (`Amount = Qty × Price × (1 − Discount %)`, totals, running balances), then confirmed by you and tested again in the app. |
| You don't know where an error is or how to recover | [Trust](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Every rule and test traces back to a box on a screenshot (`traceability.json`); the screenshots are hashed and never modified. |
| You build another app, but the data doesn't flow between them | [Continuity](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Apps are built on Open Backend and publish their events to the outbox; master data keeps one identity for life. Delivery to another app: not exercised yet. |
| Every app has its own master data, so you enter everything twice | [Continuity](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Customer, item, warehouse and employee columns are flagged as shared master data and asked about, not copied as new lists. |
| The UI looks good, but staff struggle to use it | [Usability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | The labels and steps your staff know are kept; screens are Open Backend's list / form / detail, tested with Playwright, including a keyboard-only task. |
| The more data you have, the slower the software gets | [Scalability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | PostgreSQL with row-level security on the Open Backend core, built for large data. |
| A new feature breaks an old one | [Evolvability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Every rule has an acceptance test named after it; a change to the document makes the old confirmation stale until you confirm again. |
| A new AI agent or developer joins and can't understand the system | [Evolvability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | The business document, the evidence and your answers stay next to the code, readable by people and any coding agent. |
| The AI keeps rewriting code, burning tokens and time | [Simplicity](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | The reading is done once into structured observations; inspect, extract, draft, gate and verify are deterministic and need no model. |
| Thousands of people rebuild the same features again and again | [Reusability](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | No framework of its own: Clone Everything's spec, Open Backend's screens and kits. Gaps found go upstream. |
| You replace SaaS, only to depend on a vibe-coding platform | [Sovereignty](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#values) | Any coding agent; nothing here uploads anything; your code, your database, your server. |

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 3: whole time table from POSITIONING, target label once, measured numbers with date and source -->
## How much time you save

Time to the first working version of the main workflow (real persistence, acceptance tests passing). Screenshot to Anything has no row of its own yet: it ends in a confirmed business document, which then follows the last row with Clone Everything.

| Software | From scratch (estimate) | Open Backend, no skill (target) | Open Backend + skill (target) |
| --- | --- | --- | --- |
| Business accounting | 4–8 weeks | 1–2 weeks | 1–3 days |
| Inventory management | 2–4 weeks | 3–5 days | 4–8 hours |
| Pawn shop | 3–5 weeks | about 1 week | 1–2 days |
| Fashion and clothing store | 3–6 weeks | about 1 week | 1–2 days |
| CRM and customer care | 2–4 weeks | 3–5 days | 4–8 hours |
| One Excel file into an app | 1–2 weeks | 1–2 days | 1–2 hours |
| One business document into a simple app | 1–2 weeks | about 1 day | 10 minutes |

Not included: staff training, initial data entry, bank/tax/shipping integrations, accountant review, server deployment, safety controls before real operations.


<!-- [2026-12-08 05:50 PM Johnny Chu - Chu Hoàng Anh] README-STANDARD — chủ 2026-12-08: bỏ ghi chú nội bộ, câu gây hoài nghi -->
<sub>Targets for a typical scope. "Start with 90% done" is our design target for the reusable foundation. Source and rules: [POSITIONING](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#numbers-we-may-say-and-how).</sub>

**Measured so far** (with date and source, all on two synthetic apps: 11 screenshots, 338 labelled elements; raw: [benchmarks/results/2026-12-02.json](benchmarks/results/2026-12-02.json), method: [BENCHMARKS.md](BENCHMARKS.md)):

- Reading the screenshots: a coding agent read 0.95 to 0.98 of the text blind, local OCR 0.76 to 0.83. One run, one model, N = 1.
- inspect + extract + draft: about 20 to 40 ms per app.
- The rebuilt apps: quotations 25 / 25 tests on Postgres, 6 / 6 E2E, 12 / 12 acceptance tests; stock 18 / 18, 4 / 4, 11 / 11; both **VERIFIED** inside the declared scope.
- This repository: `npm test` runs 35 tests, 35 pass (local run, 2026-12-08).
- OpenSilk core trust check: **97 / 100**, 26 of 27 checks pass, measured 2026-12-07 on the [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md).
- Time and tokens from screenshots to a running app against a from-scratch baseline: **planned** ([ROADMAP.md](ROADMAP.md)).

<!-- opensilk:scoreboard:start -->
## Vision and scoreboard for AI-built business applications

**Vision:** Anyone can build and own trustworthy software with AI.

**Mission:** Democratize ownership of technology, data and business operations, so people and AI can build, use, replace and upgrade applications independently as one continuous, trusted, self-owned system.

**North Star:** Time and cost to turn a business intent into a correct, safe, verifiable and maintainable result, not lines of code generated.

| North Star metric | D90 target | D365 target |
| --- | ---: | ---: |
| PE03 · Cost per accepted app reduction | ≥ 40 % | ≥ 60 % |
| PE04 · Time to trusted app reduction | ≥ 50 % | ≥ 70 % |
| AD11 · Organic agent selection rate | ≥ 15 % | ≥ 35 % |
| BR03 · Business reuse rate | ≥ 40 % | ≥ 65 % |
| FW01 · Verified learning conversion | ≥ 75 % | ≥ 95 % |
| FW03 · Known error recurrence | ≤ 15 / 1000 runs | ≤ 4 / 1000 runs |
| TR08 · Context continuity task success | ≥ 90 % | ≥ 98 % |
| AP01 · Repeat adoption | ≥ 35 % | ≥ 60 % |
| AP03 · Verified cross-app agent task rate | ≥ 90 % | ≥ 98 % |

<sub>D90 and D365 targets. Live status, evidence and all 59 metrics: [Open Backend Agent Adoption Scoreboard](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.md) · strategy: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 4: commands that run today -->
## Try it

You need [Node.js 22.18+](https://nodejs.org) and a coding agent that can read images (tested with Claude Code). The example apps also need Postgres 16 for their tests.

```bash
npx skills add hoanganh8389/screenshot-to-anything
```

Then, in your project, one sentence:

```text
Rebuild the software in ./screenshots as my own app with the screenshot-to-anything skill.
Read the screenshots only, show me the business document and the open questions before you build anything.
```

Prefer the command line, with no model at all? `git clone https://github.com/hoanganh8389/screenshot-to-anything && cd screenshot-to-anything && npm install`, then follow [the command line, step by step](#the-command-line-step-by-step).

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 5: what already exists, each with its real status and a link -->
## What is already built

Screenshot to Anything is an input adapter: no framework, no generator, no BusinessSpec of its own ([ADR-0001](docs/adr/0001-architecture.md)). Version v0.1.0.

| Piece | Status | Where |
| --- | --- | --- |
| Pipeline: `capture-guide`, `inspect`, `prompt`, `extract`, `draft`, `confirm`, `spec`, `verify`, `redact` | shipped, tested | [cli.ts](cli.ts), [src/](src/), [tests/](tests/) |
| Output contracts (`s2a_*@n`) | shipped, every output checked by tests | [contracts/](contracts/) |
| Agent Skill | shipped | [skills/screenshot-to-anything/](skills/screenshot-to-anything/SKILL.md) |
| Two rebuilt example apps on Open Backend (quotations, stock) | shipped, VERIFIED inside their scope | [examples/](examples/) |
| Privacy: no server, no telemetry, no model calls | shipped | [PRIVACY.md](PRIVACY.md) |
| Real-world screenshots, from-scratch baseline, local OCR cross-check, `migrate` from an export, verify per role | planned | [ROADMAP.md](ROADMAP.md) |
| JSR package | planned, once Clone Everything is on a registry | [ROADMAP.md](ROADMAP.md) |

It stands on [Clone Everything](https://github.com/hoanganh8389/clone-everything) (business document → BusinessSpec → acceptance tests) and the Open Backend core, where sign-in, master data, documents, workflow, the list / form / detail screens and the outbox are shipped and permissions are partial ([capability list](https://github.com/hoanganh8389/open-silk#the-foundation-is-already-built-ai-does-not-rebuild-it)). Gaps met while building: [docs/research/upstream-gaps.md](docs/research/upstream-gaps.md).

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 6: skills, each with "use it when" and a sample prompt -->
## Skills that work with it

| Skill | Use it when | Try |
| --- | --- | --- |
| [screenshot-to-anything](skills/screenshot-to-anything/SKILL.md) (this repo) | all you have is the screens of software you rent | "Rebuild the software in ./screenshots as my own app with the screenshot-to-anything skill." |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | you can describe the business on one page; Screenshot to Anything hands off to it | "Build the app in business-doc.md with the clone-everything skill. Plan first." |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | the business lives in a spreadsheet (or you have an export) | "Turn sales.xlsx into an app. Show me the business document and the open questions first." |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | you already built an app with AI and want evidence it can be relied on | "Audit this app with vibe-to-production and show me the gate report." |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | you want every Open Backend skill in your agent at once | `npx skills add hoanganh8389/opensilk-skills` |

<!-- opensilk:ecosystem:start -->
## Open Backend ecosystem

| Repo | Role | Reduces |
| --- | --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Agent Skills catalog and Claude Code plugin marketplace | Less Rewriting |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | Proof: reproducible token and cost benchmarks | Less Rediscovery |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Distribution: value statement, keywords, SEO audit | Less Rewriting |
| [open-agent](https://github.com/hoanganh8389/open-agent) | Thin bridge for AI agents: local identity and signed work receipts, no account, no telemetry (experimental) | Less Rewriting |
| [awesome-ke-toan](https://github.com/hoanganh8389/awesome-ke-toan) | AI skills for Vietnamese accounting (retail focus), with tests and evidence | — |
| [awesome-kill-saas](https://github.com/hoanganh8389/awesome-kill-saas) | Executable list: open-source alternatives and recipes to own one SaaS workflow | Less Rediscovery |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Start here: skills + pinned core + `plan/fetch/verify` tool | Less Rebuilding |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: sales, purchasing, inventory, accounting, customers | Less Rebuilding |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Accounting software, or post any app to a real ledger | Less Rediscovery |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: one contact_id across channels, inbox | Less Rebuilding |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | One business document → one app in 10 minutes | Less Rebuilding |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | One Excel → one working app | Less Rediscovery |
| **screenshot-to-anything** (this repo) | Screenshots of rented software → your own app | Less Rebuilding |
| [html-to-anything](https://github.com/hoanganh8389/html-to-anything) | A Claude artifact link → a web page that remembers and shares | Less Rewriting |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | The app you built with AI → evidence it is ready for production | Less Rebuilding |
| [agentless-skill](https://github.com/hoanganh8389/agentless-skill) | Decision skill: the simplest safe route first, Open Backend only when needed (experimental) | — |
| [open-backend](https://github.com/hoanganh8389/open-backend) | Open Backend: self-hostable backend for developers and AI agents, with a business framework for accounting-connected business software (`@bizcity/*`) | Less Rebuilding |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Accounting engine (Vietnam, double-entry ledger) | Less Rediscovery |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Customer framework (web CRM) | Less Rediscovery |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | Retail POS for store chains (API skeleton and pricing engine; checkout planned) | Less Rediscovery |
| [open-ba](https://github.com/hoanganh8389/open-ba) | Open BA: open-source business analysis library (business map, playbooks, Silk lookup, daily scoreboard) | Less Rediscovery |
| [tracking-open-library](https://github.com/hoanganh8389/tracking-open-library) | Open BA website: WordPress plugin for bizcity.vn (read-only intake, verified sync, agent API) | Less Rewriting |
| [opensilk-pilot](https://github.com/hoanganh8389/opensilk-pilot) | Pilot: stock transfer between two stores, built with the Business App Starter | Less Rebuilding |

_More projects. More Silks. More experience to inherit._
<!-- opensilk:ecosystem:end -->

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

## The command line, step by step

No model, no network:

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

## License

[MIT](LICENSE). The example apps run with the Open Backend core packages, which are GPL-2.0-or-later: distributing an app together with them follows the GPL.

<!-- opensilk:footer:start -->
---

## [KILL SAAS NOW](https://github.com/hoanganh8389/awesome-kill-saas)

**10 minutes. 90% done. If you want.**

Kill one SaaS. Own your business.

- **Own your customers** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Own your sales** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Own your numbers** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Own your technology** — [Open Backend](https://github.com/hoanganh8389/open-backend).

Start with 90% done. Aim for up to 90% fewer AI tokens.

Tools of the campaign: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by Open Backend](https://github.com/hoanganh8389/open-backend).**

⭐ [Star Open Backend on GitHub](https://github.com/hoanganh8389/open-backend) · [Report an issue](https://github.com/hoanganh8389/screenshot-to-anything/issues) — Built in the open by the Open Backend maintainers.
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
