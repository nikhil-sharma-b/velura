# 02: Tiled float layer with display transform

**What to build:** A hardcoded shape appears on the canvas with correct colour, having been stored as sparse 16-bit float tiles in linear light and passed through a single display transform on the way to the screen. On a wide-gamut display it renders to the display's full gamut; elsewhere it falls back correctly.

Nothing is user-drawable yet. This ticket exists to prove the storage and colour foundations, and to establish the golden-image test pattern that most of the suite follows.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Pixels are stored in sparse 256x256 16-bit float tiles, premultiplied, in linear light
- [ ] A tile is allocated only when something is written into it; absent tiles read as transparent
- [ ] Pixel-to-tile coordinate mapping and dirty-region bounds are tested directly, without a GPU
- [ ] A single display-transform pass applies the transfer function and maps to the output colour space
- [ ] Wide-gamut output is used when the display supports it, with correct fallback when it does not
- [ ] The display transform exists in exactly one place, ready to be shared by export and previews
- [ ] A golden-image test through the engine facade verifies the rendered result
