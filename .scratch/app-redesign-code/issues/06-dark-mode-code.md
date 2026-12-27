# 06: Dark mode code changes from the design

**What to build:** The code changes app redesign 17's design needs.

**Blocked by:** app redesign 17 (design), 18 (shared controls, on the light tokens from 17), 19 (studio edges: the veil and edge icons)

**Status:** done: branch `app-redesign-code/dark-mode`

- [x] `.dark` in `app/globals.css` holds the dark twin of each redesign token (Foundations → "Dark mode (ticket 17)"): paper #1A1917, paper-raised #24221F, hairline #3A3631, ink #ECE6DA, ink-2 #A8A094, ink-3 #5E5950, vermilion #D9542B (unchanged), vermilion-ink #EC7A52, mist as text #8E9BA3. Each replaces today's grey-and-violet dark values (#242526, the violet `--primary` and `--ring`, and the rest). 18 put these in `.dark` already for the shared controls, with one stand-in: `--ink-3` is #8C857A there, as #5E5950 is lost on the old grey surfaces. Set it to #5E5950 once those are gone, and take `ink-3` out of the exceptions in `tests/unit/design-tokens.test.ts`. What is left are the older names. The `--brand-*` stops stay the same in both themes, as their comment says. Wherever a light rule uses a token at an opacity (hover ink 6%, selection ink 15%, scrims paper 70%), the dark rule keeps that opacity
- [x] The primary button and the tooltip invert in dark: ink fill with a paper label. Primary hover #D8D1C4, pressed #C9C1B3. This drops the "`--tooltip` is the same in both themes" rule; check the inverted tooltip against the dark surround
- [x] Shadows in dark are black at 2.5× the light opacity, at most 60%
- [x] The canvas chrome follows the document's paper, not the theme: the paper fade (veil), edge icons and title, tooltips and pills on the canvas, selection marks, rulers and the GPU-lost veil take the light rules when the paper is light and the dark rules when it is dark (whichever ink has more contrast against the paper). Floating cards, sheets, bars, menus and dialogs follow the theme. The dark fade runs from dark paper at 96% at the edge to 92% halfway to 0
- [x] Placeholders, empty-state lines, menu and bar shortcut hints and the hex "#" use ink-2 in dark. Tooltip hints use the ink-3 that suits the pill (#A39C90 on the dark pill, #5E5950 on the light one), and a tooltip mostly over the painting follows the painting's paper. Otherwise only disabled, busy and hidden-layer text stays ink-3
- [x] Art is never themed: the canvas, the document's paper (`--canvas-matting` is the surround, not the paper, and becomes dark paper #1A1917; since 17 the canvas host hands it to the engine, so it is the only place to change), layer and document thumbnails, paint swatches, the lightness ramp, the eyedropper loupe, paper samples and the brush cursor look the same in both themes. Swatches under 1.6:1 against dark paper or paper-raised (ink, for one) get a 1px inner ring of ink at 24%
- [x] The theme still follows the system, and D still toggles it
- [x] The `dark:` classes that keep the old dark look beside a new light one go, so both themes read the same token: `rg "dark:.*(brand-gold|brand-coral|amber-|bg-muted|primary/|neutral-)"` lists those 17 added (transform box, snap line, drop outline, info toast, picked and hovered rows, the open-on-another-device pill, the scatter note, share page). The buttons' are gone since 18

## Notes

- The light rules are on `:root`, `[data-paper="light"]` and `.raised`, the dark ones on `.dark`, `[data-paper="dark"]` and `.dark .raised`. The studio's `<main>` has `data-paper` once there is a painting; whatever is `raised` goes back to the theme. A Tailwind `dark:` class still means the page's theme.
- Every document is painted on white, so the canvas chrome is on the light rules everywhere today. The dark ones are in place, and tested by setting `data-paper`.
- A tooltip is the theme's when more than half of it lies over cards, or a dialog's scrim is up; else it is the painting's. Its colour no longer fades in, which flashed the wrong one.
- Rings on swatches follow frame 5a and not the 1.6:1 above: #4A4740 is ringed there at 1.71:1 and #5B4E6E at 2.09:1 is not, so the limit is 1.8. In light only the palest keep a ring (under 1.4:1), as 5a draws them. #E4DED2 keeps one the frame leaves out: no limit fits both it and #F2D5B8. DESIGN.md still says 1.6.
- The ink swatch on the bottom edge has the light 24% ring in dark, though the paper under it is light (5a, dark).
- The transform box is ink on the painting and the theme's ink past its edge, where the paper's would be lost on the dark surround. No frame draws it there. Its handles' size is still 11's.
- Also not in the frames: the drop-an-image target (the painting's paper), the eraser's trail, and the Zen pill's key caps on dark paper.
- Zoomed far out in dark, the light fade lies over the dark surround round a white painting. That is the rule above as written; no frame shows it.
- Left where they are drawn: the lost-device veil's layout and the opening screens (04), the palette's scrim (31), the bars (28, 30), rulers (29) and the version panel (34).
- Brush tips and texture thumbnails kept the old theme's ink after D. They are now redrawn once the page has changed.
- "The stroke has not begun." in the console, when zooming right after a stroke, was there before: 44.
