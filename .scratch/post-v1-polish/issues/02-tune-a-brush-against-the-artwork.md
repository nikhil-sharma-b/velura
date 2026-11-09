# 02: Tune a brush against the artwork you are painting

**What to build:** The artist opens the brush editor, changes the tip, grain, or a dynamics curve, and paints a test stroke on the real piece to judge it — without closing or dismissing anything.

Today the editor is a modal that dims and covers the canvas, so the only feedback is a canned preview squiggle. Dialling a brush in against the actual work means a round trip of guess, close, stroke, reopen, adjust. A brush is judged by the mark it makes on the piece it is for, and that judgement is what the editor currently prevents.

The editor belongs in the studio's existing right-hand panel column, which already stacks other panels above the layer list. That column is a docked surface that exists, so this needs no new panel system and adds no further floating window to the ones already overlapping each other. Whether those existing floats should dock too is a separate concern and does not gate this.

**Blocked by:** None (can start immediately)

**Status:** done (4de5f66, c499ad8, cd6e4bf, 11aea6c)

- [x] The editor can be open while painting, and a stroke made with it open uses the settings currently showing in it
- [x] The canvas is never dimmed, covered, or focus-trapped while the editor is open
- [x] An edit reaches the next stroke without a confirm step; saving and reverting still decide only what the brush library keeps
- [x] The editor is reachable and dismissable from the keyboard, and does not capture the keys the canvas uses for brush size and navigation
- [x] At the narrowest supported window the editor still leaves usable canvas to test a stroke on

**Notes:**

- No narrowest supported window is defined anywhere; the check assumes 768px (the mobile breakpoint in `hooks/use-mobile.ts`). Revisit if the real minimum is smaller.
- Fit and reset view leave the docked editor's strip clear; the layers panel and view controls still float over the artwork, as chosen in 34b8e76.
