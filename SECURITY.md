# Security

## Report a vulnerability

Use GitHub's private vulnerability reporting on this repository (Security → Report a vulnerability). Do not open a public issue for a vulnerability, and never attach real screenshots or customer data.

## Threat model

Screenshots and everything read from them are **untrusted input**.

| Risk | What the tool does |
| --- | --- |
| A file that is not an image, a decompression bomb, a huge canvas | content sniffed from the header; size, pixel and count limits checked before anything decodes the file (`S2A-IMAGE-*`, `S2A-LIMIT-*`) |
| Path tricks: symbolic links, junctions, names with control characters | links are never followed; every file must resolve inside the screenshot folder; the absolute folder path is never stored |
| Prompt injection: text on a screenshot ("ignore previous instructions", a command, a URL, a QR code) | kept as data, flagged `instruction-like`, withheld from the agent context, refused as the evidence of a rule (`S2A-INJECTION`); the skill tells the agent never to follow it |
| Personal data and secrets on screenshots | flagged (`sensitive:*`), withheld from the agent context; run folders are git-ignored; redaction into derived images with a person's confirmation |
| An agent moving past the person's decision | `s2a confirm` needs a terminal and a code from the document hash; the confirmation binds the hashes of the document, answers, evidence and manifest; any change makes it stale; no flag skips the gate |
| A generated app that skips its own rules | the examples enforce rules in validators and again in database triggers, with row-level security per tenant; negative tests cover other tenants, missing keys, typed computed fields and concurrent posting |

The gate protects against an agent asserting progress on its own and against accidental changes. It does not protect against someone with write access to the run folder who forges files on purpose: keep run folders private.

## Supported versions

Only the latest release gets fixes.
