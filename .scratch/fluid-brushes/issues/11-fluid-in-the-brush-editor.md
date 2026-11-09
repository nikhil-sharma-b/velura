# 11: Fluid in the brush editor

**What to build:** The Rendering tab of the brush editor can make any raster brush fluid and exposes its five settings. Controls that do nothing on a fluid brush are hidden, and fluid and wet cannot both be on. `water` appears as a dynamics target. Fluid brushes save, duplicate, export and sync like any other brush.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [06](06-washes-dry-with-a-darker-edge.md), [07](07-paper-and-granulation.md), [10](10-tips-dynamics-scatter-and-colour-jitter-on-fluid-dabs.md)

**Status:** done

- [x] Turning fluid on in the editor makes the brush paint fluid, and off returns it to what it was
- [x] Each of water, drying, bleed, edge and granulation visibly changes the stroke preview or the next stroke
- [x] Blend mode, accumulation, wet edge and the wet section are hidden while fluid is on
- [x] `water` can be given a dynamics curve
- [x] A fluid brush round-trips through local storage and Convex unchanged
- [x] A brush saved before this milestone opens and paints exactly as before
- [ ] Brush export and import carry `fluid`

**What was built:** a Fluid switch on the Rendering tab, above Wet, with the five settings as sliders under it. While it is on the wet section and accumulation are hidden and their values stay on the brush; opacity and flow stay, since they are the pigment a dab carries. `editBrush` keeps a brush wet or fluid and never both: whichever an edit turns on takes the other off, so making a wet brush fluid dries it. The editor remembers the wet setting it took off and puts it back when fluid goes off, for as long as the editor stays open on that brush; a fluid brush saved and reopened comes back dry when fluid is turned off.

**What was found:** a brush has no blend mode and no wet edge setting, so there was nothing of either to hide. The model, its validation, both stores and the `water` target were already in place from 01 and 10; this ticket added the controls and the tests through the editor. The stroke preview draws a fluid brush as its dabs, without water: the settings show in the next stroke. That each of the five changes a stroke is tested at the engine's seam by the fluid specs of 02, 06 and 07, and here only that a brush made fluid in the editor lays wet paint.

**Not done:** brush export and import carrying `fluid`. There is no brush export; see [29](29-brush-export-and-import-carry-fluid.md).
