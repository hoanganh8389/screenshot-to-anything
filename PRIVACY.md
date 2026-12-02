# Privacy

Screenshot to Anything runs on your machine. It has no server, no account, no telemetry, and it never calls a model or uploads anything.

- **What it stores:** a private run folder (default `.screenshot-to-anything/<run>/`, git-ignored) with the manifest (relative paths and hashes), the observations you or your agent wrote, the evidence (text read from the screenshots), the business document, your answers and the reports. Your screenshots stay where they are and are never modified.
- **What leaves your machine:** nothing, through this tool. If your coding agent reads the images with a remote model, the images go wherever that agent sends them; the observations record `producer.remote: true`. Ask before you let an agent read screenshots with real data.
- **Agent context:** `business-context.json`, the file your agent reads back, holds labels and value shapes only: no cell values, no names, no text that looks like a phone number, an email, an id, a token or an instruction.
- **Redaction:** `s2a redact` fills the boxes you choose with black in new images and asks you to confirm them. It does not detect personal data by itself; anything outside the boxes stays visible.
- **Public examples** in this repository use synthetic data drawn for the purpose. Never commit screenshots of real software with real data, or run folders of real data.
- **npx skills add** (skills.sh) sends anonymous install telemetry of its own (skill name, files, time); set `DISABLE_TELEMETRY=1` to opt out. That is the skills CLI, not this tool.
