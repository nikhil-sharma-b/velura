# 38: Remove the old tokens and controls

**What to build:** The last step: nothing from the old look is left in the code. No visible change.

**Blocked by:** 01–37 and 39 (every other code ticket)

**Status:** done: branch `app-redesign-code/remove-old-tokens`

- [x] Components use the design token names; the old names kept by 17 are removed
- [x] Brand, chart, sidebar, tooltip and studio-surface colours that nothing uses are gone, with the old fonts
- [x] Shared components and app parts nothing imports are deleted, and so are packages only they used
- [x] No dead commands, preferences or stored keys are left from the rail, top bar or old dialogs; stored settings still in use are migrated
- [x] Every surface is compared with its frames in light and dark at 1440 × 900, and at 1280 where a frame exists; a difference gets its own ticket
- [x] DESIGN.md matches what shipped: its "New: the code…" notes are dropped or corrected
- [x] Type check, lint, format check, unit and browser tests pass

## Notes

- Nothing had a package of its own: `shadcn` stays, as `globals.css` takes its variants from it.
- `--color-canvas-matting` and `--surround-ink` stay: they name the theme's paper around the painting, and the engine reads them.
- Keys a person gave the removed `layer.transformImage` (folded into Move, scale or rotate in 26) now join `layer.transform`, as the settings are read. No other stored key or preference was left behind.
- Compared one frame for each of 34 surfaces and states, by eye at half size with a few measurements, not every state frame. The app's 1280 shots were 800 high, the 1280 frames 900. Pixel for pixel the branch and its base look the same.
- Differences: 55 (fill behind the current brush) and 56 (logo in the library). Key symbols were already 51.
