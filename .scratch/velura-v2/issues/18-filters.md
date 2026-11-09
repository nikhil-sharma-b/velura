# 18: Filters: hue/saturation, brightness/contrast, Gaussian blur

**What to build:** Three destructive filters on the active layer in float-linear space, each with a parameter dialog and live preview, apply or cancel, limited to the selection including feather.

**Blocked by:** 08

**Status:** done

- [x] Hue/saturation/lightness, brightness/contrast, Gaussian blur with radius
- [x] Live preview; cancel leaves pixels untouched
- [x] Apply blended by selection mask; one undo step each
- [x] Each filter is a registry command
- [x] Facade golden images per filter, with and without selection
