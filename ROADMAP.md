# Roadmap

Goals, not promises. Each item ships only with tests and a measured result.

| Next | Why |
| --- | --- |
| Benchmarks on real-world screenshots (other densities, dark themes, cut-off tables) with an independent analyst's question list | the fixtures are clean renders; recall must be measured on what people actually capture |
| From-scratch baseline in opensilk-benchmarks: same screenshots, same model, with and without this tool | the 90% figure is a design target until measured |
| Optional local OCR cross-check (tesseract.js adapter) | ground the agent's text without sending images anywhere |
| `migrate` from an authorized export (CSV / Excel), dry-run and reconciliation | screenshots cannot carry the data; exports can |
| Verify per role (screen metadata of each role) | prove each role sees what the screenshots showed |
| JSR package once Clone Everything is on a registry | see the release notes |
| Upstream fixes listed in docs/research/upstream-gaps.md | computed fields, lines view, actor scope, i18n release |
