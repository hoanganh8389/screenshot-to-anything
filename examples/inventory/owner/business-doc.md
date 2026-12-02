# App: Stock

<!-- Owner's version of the draft written by screenshot-to-anything (synthetic example: the owner is fictional
     and the confirmation is SIMULATED). Rules that cite EV-n come from the screenshots; rules marked
     "(new requirement)" are the owner's answers to questions.md. -->

## Purpose

A small store room receives office supplies and issues them to staff. The clerk needs stock on hand that is always right and never negative, and a stock card per item. The app replaces the rented stock software in screenshots/ with one the company owns, on OpenSilk.

## Users and roles

- Store clerk: creates and posts goods receipts and goods issues, sees items and the stock card
- Store manager: everything the clerk does, and maintains the item list

## Master data

- item (code, name, unit; one identity for life; kept in this app until a shared item master is connected)
- warehouse (one warehouse, Main, in this version)
- employee (Posted by is the signed-in user)

## Records

- Goods receipt: Receipt no., Date, Warehouse (warehouse), Supplier, Status, Posted by (employee)
- Goods receipt line: Item code (item), Quantity, belongs to Goods receipt
- Goods issue: Issue no., Date, Warehouse (warehouse), Reason, Status, Posted by (employee)
- Goods issue line: Item code (item), Quantity, belongs to Goods issue
- Stock movement: Item code (item), Date, Document, In, Out

## Workflow

- Goods receipt: new -> Draft [action: Save]
- Goods receipt: Draft -> Posted [guard: BR-9] [action: Post receipt]
- Goods issue: new -> Draft [action: Save]
- Goods issue: Draft -> Posted [guard: BR-3] [action: Post issue]

## Business rules

- BR-1: On the stock card, Balance = previous Balance + In − Out, per item, in the item's unit, whole numbers in this version (EV-147)
- BR-2: Posting a receipt adds every line to stock on hand and writes one stock movement per line; a posted receipt or issue cannot be edited, have lines added or removed, or be archived (EV-066)
- BR-3: Posting an issue is refused when a line's quantity is more than stock on hand of that item, with "Quantity exceeds stock on hand (5) for P-200." (on hand and code of the item); nothing of that issue is posted (EV-089)
- BR-4: Receipt no., Warehouse and Date are required on a goods receipt (EV-040, EV-042, EV-044)
- BR-5: Issue no., Warehouse and Date are required on a goods issue (EV-090, EV-092, EV-094)
- BR-6: On hand of an item = sum of In − Out of its stock movements; nobody types it (EV-015)
- BR-7: Receipt no. is GR- followed by 4 to 8 digits, Issue no. is GI- followed by 4 to 8 digits, each unique (new requirement)
- BR-8: The quantity of a line is a whole number greater than 0 (new requirement)
- BR-9: Posting twice (double click, retry after a timeout) posts once (new requirement)
- BR-10: Every item keeps one identity for life; stock movements point to that identity, not to the code (new requirement)
- BR-11: Stock movements are append-only: never edited or deleted (new requirement)

## Reports

- Stock card: Date, Document, In, Out, Balance, for one item

## Integrations

- publishes inventory.receipt.posted: when a goods receipt is posted
- publishes inventory.issue.posted: when a goods issue is posted

## Acceptance tests

- AT-1: Given P-100 receipts of 10, 10 and 20 and an issue of 8, when the stock card of P-100 is opened, then the balances are 10, 2, 12, 32 in date order (BR-1).
- AT-2: Given P-100 with 12 on hand, when receipt GR-0007 with 20 of P-100 is posted, then on hand is 32, one movement In 20 exists, and adding a line to GR-0007 is refused (BR-2).
- AT-3: Given P-200 with 5 on hand, when issue GI-0003 with 8 of P-200 is posted, then the app refuses with "Quantity exceeds stock on hand (5) for P-200." and on hand stays 5; when an issue of 5 is posted, then on hand is 0 (BR-3).
- AT-4: Given a new goods receipt without Date, when it is saved, then the app refuses and names Date (BR-4).
- AT-5: Given a new goods issue without Issue no., when it is saved, then the app refuses and names Issue no. (BR-5).
- AT-6: Given P-100 with movements In 10, Out 8, In 10, when the item list is opened, then On hand of P-100 is 12; when someone tries to change On hand directly, then the app refuses (BR-6).
- AT-7: Given GR-0007 exists, when another GR-0007 is created, then it is refused; when GR-7 is created, then it is refused for its format (BR-7).
- AT-8: Given a draft receipt, when a line with quantity 0 or 2.5 is added, then it is refused (BR-8).
- AT-9: Given a draft receipt with 20 of P-100, when Post receipt is sent twice with the same idempotency key and once more after it is posted, then on hand rises by 20 only once (BR-9).
- AT-10: Given P-100 with movements, when its code is changed to P-101, then its stock card and on hand are unchanged (BR-10).
- AT-11: Given a stock movement, when anyone tries to update or delete it in the database, then it is refused (BR-11).

## Out of scope

- Dashboard: later
- Several warehouses, transfers, stock counts, costing and valuation (send values to an accounting app later)
- Copying the look, logo or name of the software in the screenshots
