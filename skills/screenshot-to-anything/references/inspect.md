# Inspect

`s2a inspect <folder|image> [--out DIR] [--notes FILE]` reads the folder read-only and writes `.screenshot-to-anything/<run>/` (git-ignored):

- `manifest.json`: one `IMG-nnn` per screenshot, path relative to the folder, SHA-256, bytes, real type and size (content sniffed, extension not trusted), refused files with a code.
- `capture-profile.json`: the capture notes per image, explicit transitions.
- `coverage-report.json`: screens and states captured, advice on what to add.

Refusals (exit 3 when nothing usable is left): `S2A-IMAGE-TYPE` (not PNG / JPEG / WebP), `S2A-IMAGE-CORRUPT`, `S2A-LIMIT-BYTES` (20 MB), `S2A-LIMIT-PIXELS` (16384 × 32768, 60 Mpx: decompression bombs are refused from the header, before any decoding), `S2A-LIMIT-FILES` (300), `S2A-SYMLINK` (links are never followed), `S2A-PATH`.

The absolute path of the user's folder is never stored. `check`, `spec` and `verify` re-hash the originals with `--source <folder>`: a changed screenshot closes the gate.
