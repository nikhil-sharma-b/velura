# 17: Paper tokens, Inter and radii

**What to build:** The whole app turns to the empty-paper light theme: rice paper, sumi ink and one vermilion accent, set in Inter. Layouts stay as they are; later tickets change them.

**Blocked by:** app redesign 01 (design)

**Status:** done: branch `app-redesign-code/paper-tokens`

- [x] Every light colour token in DESIGN.md → Tokens exists by its design name: paper, paper-raised, hairline, ink, ink-2, ink-3, vermilion, vermilion-ink, sage, stone, mist, primary-hover, primary-pressed, and the Velura control tokens (choice, brush, picker, focus)
- [x] The names the components use today (background, foreground, muted, border, primary, ring and the rest) point at the new tokens in light, so every screen changes at once; they stay until 38
- [x] Inter replaces Karla, Regular 400 and Medium 500 only, with the five type roles; sizes, zoom and opacity use tabular figures
- [x] Radii (2, 6, 8, 10, 12, full), the dialog shadow, the ease and the durations in DESIGN.md → Motion are tokens; with reduced motion there are fades only, no slides
- [x] In light, the canvas surround is paper, both where the engine paints it and in the page before the engine starts
- [x] Text is at least 4.5:1 and icons at least 3:1 on paper and paper-raised; vermilion is never used as text
- [x] Dark values are left alone; 06 replaces them
- [x] Snapshots that change only because of the new colours or font are updated, and the pull request says which (none changed: no golden shows the surround or the chrome)
