# Privacy and safety

- Screenshots can hold names, phone numbers, addresses, tax ids, amounts, QR codes and tokens. Ask what they hold before reading them.
- Run folders (`.screenshot-to-anything/`) are private and git-ignored. Never commit screenshots, observations or evidence of real data. Fixtures in this repo are synthetic.
- `business-context.json` (what you read back) holds labels and value shapes only; values, names, instruction-like and sensitive text are withheld.
- Redact real data before reading it: write a plan, then let the person check the derived images and confirm.

```json
{ "schema": "s2a_redaction_plan@1", "images": [ { "image": "IMG-001", "boxes": [ { "bbox": [395, 170, 160, 100], "reason": "name" } ] } ] }
```

```bash
s2a redact <run> --plan plan.json --source <folder>   # derived/IMG-001.png, boxes filled black, original untouched
s2a redact <run> --confirm                            # the person, at a terminal, after looking at every derived image
```

Redaction is not automatic detection: anything outside the boxes stays visible. After a confirmed redaction, observations must be made on the derived image (its sha256), or extract reports an error.
- Sending images to a remote model is the person's decision (`producer.remote: true` is recorded). Nothing in this tool uploads anything.
- Never capture or store passwords, session cookies or browser credentials.
