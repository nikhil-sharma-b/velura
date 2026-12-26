# 24: Brush editor sheet

**What to build:** The brush editor becomes a sheet on the right with the stroke preview always in view, so the artist can tune a brush while seeing the painting.

**Blocked by:** 19 (studio edges), 20 (bottom edge), app redesign 04 and 38 (design)

**Status:** ready-for-agent

- [ ] Opens from "Edit brush…" in the brush card, which closes (2e); there is no edge button for it
- [ ] Sheet 360 wide, inset 28, over the painting; the canvas does not move and the bottom edge stays live (4a)
- [ ] The preview sits above six tabs in two rows of three: Shape, Scatter, Colour, Grain, Rendering, Dynamics; it redraws on every change
- [ ] A vermilion dot marks a setting that differs from the saved brush; Edited and Built-in show beside the name
- [ ] Save overwrites your own brush, a built-in one offers only Save as new, and Reset to saved is an icon button with a tooltip; all three are disabled until something changes (4e)
- [ ] Settings that do not apply are disabled, not hidden (4b); a failed tip import is said in that control's label line, so nothing below moves (4f)
- [ ] Dynamics: one mapping open at a time, the rest folded to a row with a curve thumbnail; arrow keys nudge the focused curve point, Delete removes it, clicking the line adds one (4c)
- [ ] Esc closes the editor; tooltips "Close brush editor · Esc", "Reset to saved", "Remove mapping"
