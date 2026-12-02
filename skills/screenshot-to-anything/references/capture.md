# Capture

Use demo or sanitized data. Capture only software you are allowed to use and screens you are allowed to share.

One screenshot per page and per state, numbered in the order you took them (`01-list.png`, `02-new.png` …). PNG or JPEG; WebP is read but cannot be redacted here.

| Capture | Why |
| --- | --- |
| Main list, with search and filters; the list with nothing in it | columns, search, filters, empty-state text |
| Create form; a refused save (value out of range, missing required field) | fields, required marks, the error message = a rule to confirm |
| Detail page; the same record right after an action (Send, Approve, Post) | states, actions, what gets locked |
| Lines tables with a few rows of real-looking numbers | formulas are checked against every row |
| Reports you rely on | report columns and totals |
| Screens per role, only if you are allowed | who sees which button |

One screenshot is enough for a first draft; more states give the build more to check against. Full-page scrolling screenshots are read like any other image; very tall images are refused above 32768 px.

## capture-notes.md

`s2a capture-guide --out capture-notes.md` writes the template. Put it in the screenshot folder.

```markdown
App: Sales desk
Data: synthetic            (synthetic | sanitized | real)
| File | Screen | State | Role | Action | Next | Note |
| --- | --- | --- | --- | --- | --- | --- |
| 03-detail.png | Quotation | detail | Sales | Send to customer | 05-sent.png | same quotation |
```

States: list, create, edit, detail, error, empty, loading, after-action, report, other.
Write Action + Next only when you saw it happen. A transition written here is `observed`; one guessed from the pictures stays `inferred`.
Never put passwords, tokens or personal data in the notes.
