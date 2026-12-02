# Questions

<!-- Answers of the (fictional) owner of the synthetic example. Confirmation is SIMULATED. -->

| Id | Impact | Question | Evidence | Answer |
| --- | --- | --- | --- | --- |
| Q1 | money | BR-1: is "Balance = previous Balance + In − Out" how it is computed? In which unit, and may it go below zero? | EV-147 EV-114 EV-115 | Yes, per item, in its unit, whole numbers; never below zero (BR-1, BR-3). |
| Q2 | data-loss | BR-2: after this action, what is locked? Can anyone still change or cancel it? | EV-066 | Everything; corrections are a new receipt or issue (BR-2). |
| Q3 | money | BR-3: the screenshot shows "Quantity exceeds stock on hand (5) for P-200.". What exactly is checked, and is the limit itself allowed? | EV-089 | Line quantity vs on hand at posting; equal is allowed (BR-3). |
| Q4 | identity | Items · Item code: is it the shared item list, or free text? | EV-011 EV-016 | Item list kept in this app, one identity per item (BR-10). |
| Q5 | identity | Items · Unit: is it the shared unit list, or free text? | EV-013 EV-018 | Text on the item in this version. |
| Q6 | identity | Items · Warehouse: is it the shared warehouse list, or free text? | EV-014 EV-019 | One warehouse, Main (Master data). |
| Q7 | money | Items · On hand: typed by people, or computed from other records (which ones)? | EV-015 EV-020 | Computed from stock movements (BR-6). |
| Q8 | identity | Goods receipt · Receipt no.: is it unique? Typed by people or generated, and in which format? | EV-040 EV-041 | Unique, typed, GR-0001 (BR-7). |
| Q9 | identity | Goods receipt · Warehouse: is it the shared warehouse list, or free text? | EV-042 EV-043 | Main only (Master data). |
| Q10 | identity | Goods receipt · Supplier: is it the shared supplier list, or free text? | EV-046 EV-047 | Text in this version. |
| Q11 | identity | Goods receipt · Posted by: is it the shared employee list, or free text? | EV-073 EV-074 | The signed-in user. |
| Q12 | identity | Goods issue · Issue no.: is it unique? Typed by people or generated, and in which format? | EV-090 EV-091 | Unique, typed, GI-0001 (BR-7). |
| Q13 | identity | Goods issue · Warehouse: is it the shared warehouse list, or free text? | EV-092 EV-093 | Main only. |
| Q14 | security | Goods receipt: who can see and change which records (their own, their branch, everything)? Who can Add line, Cancel, Post receipt? | EV-054 EV-055 EV-056 | Clerk and manager, everything (Users and roles). |
| Q15 | security | Goods issue: who can see and change which records (their own, their branch, everything)? Who can Cancel, Post issue? | EV-104 EV-105 | Clerk and manager, everything. |
| Q16 | security | Stock card: who may see it (everyone, their branch, managers only)? | IMG-005 | Clerk and manager. |
| Q17 | ui | "Dashboard" is in the menu but was not captured: in scope or not? | EV-003 EV-034 EV-059 EV-083 EV-108 | Out of scope. |
