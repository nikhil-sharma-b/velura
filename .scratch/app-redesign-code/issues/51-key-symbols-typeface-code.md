# 51: Key symbols in Inter

**What to build:** ⇧, ⌘ and the other key symbols look as the frames draw them wherever the app names a shortcut.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The symbols in `features/commands/lib/chord.ts` are drawn in Inter, at the drawn widths (27l), in tooltips, menus, the palette and the shortcut list
- [ ] The page does not load a second whole typeface for them

## Notes

Found while comparing 27l in 15. `app/layout.tsx` loads the Latin cut of Inter, which has none of these symbols, so the browser takes them from another typeface: ⇧ comes out small and filled (headless Chromium on a Mac), where the frame has an outline. The whole tooltip is 149 wide for the drawn 148. The ✓ of "Copied ✓" had the same trouble in 33 and became an icon.
