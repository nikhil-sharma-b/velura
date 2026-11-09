# 03: Raster magnification setting

**What to build:** An artist chooses how raster layers look when magnified: "Pixels when zoomed in" (the default — hard-edged pixels above about 200%, smooth below) or "Smooth" (always filtered, today's look). The choice persists across sessions. Vector layers are unaffected.

**Blocked by:** 01 — Composite in target space

**Status:** done

- [x] Preference in settings with the two options; default is "Pixels when zoomed in"
- [x] Raster layers, masks and the stroke in flight sample nearest above the threshold and filtered below it, per the preference
- [x] Export and thumbnails are unaffected by the preference
- [x] Preference persists across reloads
- [x] Browser tests cover both modes either side of the threshold
