# 07: Raster editor sections and Krita/GIMP import

**What to build:** Add Scatter and Colour sections to the brush editor, plus tip-set import (`.gih`, multiple PNGs). Add "Import brush…" to the library: a `.kpp` (paintbrush engine) runs through the 05 translator and saves as the artist's brush, with its embedded or referenced tip and pattern stored as `StoredTexture`s. A `.gbr`/`.gih`/`.png` imports as a tip. Unsupported engines are refused with a clear message.

**Blocked by:** 02, 03, 04, 05

**Status:** complete

- [x] Editor sections with live preview
- [x] Scatter mappings saved before 02 used `add`/`replace` in dab radii (the target was an offset); 02 made it a multiplier of `scatter.amount`. They draw nothing until a brush has an amount, so decide here whether exposing the amount should migrate them (e.g. treat a legacy `add` range as the amount) or flag them in the editor
- [x] `.kpp` import shows what was dropped
- [x] Imported brushes sync via the existing brush store
- [x] Browser spec: import a `.kpp` and a `.gih`, paint with each

**Notes:**

- Editor: Scatter (amount, dabs per step, axes) and Colour (hue, saturation and lightness jitter, each with a one-click random mapping) tabs. The preview stroke now scatters and tints per dab, using the stamp shader's HSL shift ported to `adjustHsl`, on a fixed blue because jitter on the panel's grey ink would not show.
- Legacy scatter mappings are flagged rather than migrated. An `add` or `replace` mapping on a brush with no amount is also what a new brush looks like half-way through set-up, so rewriting it silently would surprise. The Scatter tab names them, and "Convert to an amount" (`convertLegacyScatter`) makes the furthest reach the amount and rescales each mapping so it throws a dab exactly as far as before (`add` becomes `multiply`).
- Tip import: the editor's tip Import takes a `.gbr`, a `.gih`, or several PNGs as one tip set (frames in name order, centred on the largest, halved until the set fits the store's 512² byte budget). A hose's `sel0` mode is applied.
- "Import brush…" in the library (`features/studio/lib/brush-import.ts`) takes `.kpp`, `.gbr`, `.gih` and `.png` together. A `.kpp` goes through the 05 translator. Krita embeds the texture pattern in the preset (base64 PNG, base64-encoded again), so it is stored as a `StoredTexture`. Krita only names the tip, so it is taken from a file imported alongside with the same name, then from the shipped tips. Otherwise the report says "not included, drawn round". Leftover GIMP files each become a brush, and leftover PNGs become one tip-set brush. Everything lands in the "Imported" set via `BrushStore`, so it syncs and migrates like any other brush.
- Other Krita engines are refused per file with the translator's message, and the rest of the selection still imports.
- Pixel rules (`tipFromImage`, `grainFromImage`, `shrinkToFit`) moved from `tooling/krita-assets/convert.ts` to `engine/brush/source-image.ts` so the app and the asset pipeline share them.
- The editor now shows imported textures by the artist's name rather than by id.
- Checked against the pinned Krita bundle: every `.gih`/`.gbr` reads (except `fairy-dust.gih`, truncated upstream), and 21 presets yield their embedded pattern.
