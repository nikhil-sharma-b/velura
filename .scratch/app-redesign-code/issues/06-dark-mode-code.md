# 06: Dark mode code changes from the design

**What to build:** The code changes app redesign 17's design needs.

**Blocked by:** app redesign 17 (design), 18 (shared controls, on the light tokens from 17), 19 (studio edges: the veil and edge icons)

**Status:** ready-for-agent

- [ ] `.dark` in `app/globals.css` holds the dark twin of each redesign token (Foundations → "Dark mode (ticket 17)"): paper #1A1917, paper-raised #24221F, hairline #3A3631, ink #ECE6DA, ink-2 #A8A094, ink-3 #5E5950, vermilion #D9542B (unchanged), vermilion-ink #EC7A52, mist as text #8E9BA3. Each replaces today's grey-and-violet dark values (#242526, the violet `--primary` and `--ring`, and the rest). The `--brand-*` stops stay the same in both themes, as their comment says. Wherever a light rule uses a token at an opacity (hover ink 6%, selection ink 15%, scrims paper 70%), the dark rule keeps that opacity
- [ ] The primary button and the tooltip invert in dark: ink fill with a paper label. Primary hover #D8D1C4, pressed #C9C1B3. This drops the "`--tooltip` is the same in both themes" rule; check the inverted tooltip against the dark surround
- [ ] Shadows in dark are black at 2.5× the light opacity, at most 60%
- [ ] The canvas chrome follows the document's paper, not the theme: the paper fade (veil), edge icons and title, tooltips and pills on the canvas, selection marks, rulers and the GPU-lost veil take the light rules when the paper is light and the dark rules when it is dark (whichever ink has more contrast against the paper). Floating cards, sheets, bars, menus and dialogs follow the theme. The dark fade runs from dark paper at 96% at the edge to 92% halfway to 0
- [ ] Placeholders, empty-state lines, menu and bar shortcut hints and the hex "#" use ink-2 in dark. Tooltip hints use the ink-3 that suits the pill (#A39C90 on the dark pill, #5E5950 on the light one), and a tooltip mostly over the painting follows the painting's paper. Otherwise only disabled, busy and hidden-layer text stays ink-3
- [ ] Art is never themed: the canvas, the document's paper (`--canvas-matting` is the surround, not the paper, and becomes dark paper #1A1917; since 17 the canvas host hands it to the engine, so it is the only place to change), layer and document thumbnails, paint swatches, the lightness ramp, the eyedropper loupe, paper samples and the brush cursor look the same in both themes. Swatches under 1.6:1 against dark paper or paper-raised (ink, for one) get a 1px inner ring of ink at 24%
- [ ] The theme still follows the system, and D still toggles it
- [ ] The `dark:` classes that keep the old dark look beside a new light one go, so both themes read the same token: `rg "dark:.*(brand-gold|brand-coral|amber-|bg-muted|primary/|neutral-)"` lists those 17 added (transform box, snap line, drop outline, info toast, picked and hovered rows, the open-on-another-device pill, the scatter note, share page), and the destructive button's
