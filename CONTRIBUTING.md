# Contributing

Thank you for helping people own the software they rent.

## The most useful contribution: a synthetic workflow

A business workflow drawn from scratch (no vendor UI, logo, name or real data), as screenshots with capture notes, its gold labels and an owner-confirmed business document. Open an issue with the "Synthetic workflow" template first, then:

1. Add screens to `tests/fixtures/source/screens.mjs` (every readable element gets `data-g="<component>"`).
2. `npm run fixtures` renders the PNGs into `examples/<slice>/screenshots/` and the gold labels.
3. Write `capture-notes.md`, then observations (`s2a prompt`), `s2a extract`, `s2a draft`.
4. Answer as the (fictional) owner in `examples/<slice>/owner/`, rebuild with `node examples/make-spec.ts <slice>`.
5. Build the app on OpenSilk, tests named after `AT-n`, then `s2a verify` must say VERIFIED.

## Code

- `npm test` must pass (Node ≥ 22.18). Add a test for every new finding code, contract or rule.
- Keep the core deterministic and offline; readers are adapters.
- One canonical skill: `skills/screenshot-to-anything/SKILL.md`.
- Do not copy code or assets from the software in anyone's screenshots, and do not add dependencies without a license review in `kit-lock.json`.
- No AI attribution in commits or pull requests.

## Upstream

Gaps in OpenSilk or Clone Everything go to `docs/research/upstream-gaps.md` and to an issue on that repository, not into a local patch.
