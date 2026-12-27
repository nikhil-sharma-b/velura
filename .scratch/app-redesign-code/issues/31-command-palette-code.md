# 31: Command palette

**What to build:** ⌘K finds any command, starts from the ones used last, and says why a command cannot run now instead of hiding it.

**Blocked by:** 18 (shared controls), app redesign 10 (design)

**Status:** done: branch `app-redesign-code/command-palette`

- [x] 560 wide, 120 from the top, no scrim; it grows downward only, and the painting stays in view
- [x] An empty query lists the last five commands run, remembered on this device (10a)
- [x] Results rank by label, then category; ↑ ↓ move, Enter runs, Esc closes; hovering a row selects it (10b)
- [x] A command that cannot run stays listed in ink-3 with its reason in place of the category, cannot be selected, and the count says how many are unavailable (10c)
- [x] Every command that has an availability rule gives a short reason ("Nothing to redo"), and buttons can use the same reason in their tooltips
- [x] No match says "No commands match …" and where the thing lives (10d)
- [x] The footer is in 14

## Notes

- A command's rule is now `unavailable` in `features/commands/lib/registry.ts`: it returns the reason, or nothing when the command can run, so none can go without one. `whyNotStudioCommand` gives a button the same words; Undo and Redo show them in their tooltips.
- What can't run comes after what can (10c, 23h). With nothing that can run, no row is selected and Enter does nothing.
- Search matches the words a label or category starts, and falls back to abbreviations ("ers tl") only when there are none. Otherwise "undo" with nothing to undo would have put another command under Enter.
- Undo and Redo keep their keys (`ownsKeys`): ⌘Z still cancels a stroke or transform under way before there is a step to undo, and ⌘Y with nothing to redo doesn't open the browser's history.
- "Recent" is what was run from the palette, as before, not by key or button.
- No match: 10d's line about brushes unless the search names colours, export or paper, which have their own lines in `features/studio/lib/palette-places.ts`. The key in it is the one the brush tool is bound to.
- Not drawn: with nothing run yet it says "Commands you run are listed here. Type to find one by name." The list scrolls after eight rows. On a phone's width ⌘K leaves the footer.
- The placeholder is ink-2 in light, where 10a draws ink-3 (under 4.5:1), as 25 did for the picker's empty lines.
- The filters give the layer menu's reasons, so a hidden layer can't be filtered from the palette either. "Nothing on Glow yet" needs the engine and is 13's.
- 39 moves paper and board, 33 the export button: their lines in `palette-places.ts` go with them.
