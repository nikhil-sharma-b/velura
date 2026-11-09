# 01: Krita asset pipeline

**What to build:** A `bun` script in `tooling/` that reads the Krita 4 default resource bundle (CC0) and writes:

- Tips as single-channel PNGs. RGBA tips are reduced to coverage like `texture-import.ts`. SVG tips are rasterised. `.gih` frames become tip sets.
- Patterns as tileable grain PNGs.
- A manifest (id, kind, frames, source file, licence, author, pinned Krita commit).

Output goes to `public/brushes/krita/`. `TextureLibrary` resolves `krita:*` ids lazily on first use. Add an attribution file covering David Revoy, Ramon Miranda and the Blender Foundation, plus a credits section in the library UI. `.gbr`/`.gih` readers are written from the format spec, not from Krita code.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] `.gbr` (v1/v2, grey + RGBA) and `.gih` readers with unit tests on small fixtures (built in the test, plus `.pat`)
- [x] SVG tips rasterised (landed in 13-svg-tips.md)
- [x] Script is re-runnable and deterministic; output committed (`bun run assets:krita`, fetches the pinned commit; two runs byte-identical)
- [x] Lazy resolution of `krita:*` ids via the engine's `resolveTexture` option; startup fetches none of them
- [x] Patterns available as grain in the brush editor (and tips as tips, under "From Krita")
- [x] Attribution file (`public/brushes/krita/CREDITS.md`) + in-app credits in the brush library

**Notes:**

- 75 tips (30 of them tip sets) and 81 papers, 9.3 MB.
- SVG tips are rasterised with `@resvg/resvg-js` (13). Skipped: `fairy-dust.gih`, which is truncated upstream (it declares 4 cells and holds 1).
- The manifest is `features/studio/lib/krita-textures.json` rather than a file under `public/`. It is bundled, so the editor can list every texture without a fetch. Licence, authors and commit are recorded once in `source`; each entry records its `source` file.
- Until 04 lands, a tip set draws with its first frame. The manifest keeps every frame and the `sel0` selection mode (26 random, 4 incremental).
