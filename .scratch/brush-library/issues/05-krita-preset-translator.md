# 05: Krita preset translator and curated port

**What to build:** A translator that reads a `.kpp` (preset XML in the PNG `tEXt`/`zTXt` chunk) for the `paintbrush` engine and emits a `Brush` draft plus a report of what was dropped (mapping table in the PRD). Krita sensor curves become `Curve`s. Use it to port and hand-tune 40–60 presets. Commit them as data beside `engine/brush/presets.ts`, grouped into sets from Krita's `.tag` files (Sketch, Ink, Paint, Digital, Textures, FX).

**Blocked by:** 01, 02, 03, 04

**Status:** complete

- [x] Translator unit tests on fixture presets (size, spacing, ratio, angle, softness, texture, each sensor type)
- [x] Translator is pure TS and runs in the browser (reused by 07)
- [x] 40–60 curated presets, each visually checked against Krita's preview thumbnail
- [x] Existing six built-ins kept; default brush unchanged

**Notes:**

- Translator: `engine/brush/krita-preset.ts` (`readKpp`, `parseKritaPreset`, `translateKritaPreset`). No Node or DOM APIs; `zTXt` uses the platform `DecompressionStream`, so `readKpp` is async.
- Curation: `bun run assets:krita-presets` reads the pinned bundle, applies `tooling/krita-presets/curation.ts`, and writes `engine/brush/krita-presets.json` plus `tooling/krita-presets/REPORT.md` (what each brush dropped, and which were hand-tuned).
- 55 brushes: Sketch 13, Ink 7, Paint 12, Digital 10, Textures 12, FX 1. FX is thin because Krita's other FX presets are blend-mode adjusters or need `fairy-dust.gih` (truncated upstream).
- Sets come from the bundle manifest's tags; the bundle has no `.tag` files.
- Krita's Opacity maps to Velura's `flow`, not `opacity`: Krita applies it per dab, while Velura reads `opacity` once per stroke. With both Opacity and Flow sensors, Flow's is dropped so pressure is not applied twice.
- Some presets embed a paper the bundle does not ship. Those are reported, and the curation swaps in a shipped paper.
- Visual check: each brush was painted on the real canvas with one pressure and tilt S-stroke and compared with its `.kpp` thumbnail.
- Fade on the auto brush is where the falloff starts, so feather = radius × (1 − fade). An enabled Softness option is reported, not mapped.
- The unit fixtures are built in the test, as in 01, rather than committed `.kpp` files. The 82 real paintbrush presets are exercised by `bun run assets:krita-presets --survey`.
