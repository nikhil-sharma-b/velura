# 51: Key symbols in Inter

**What to build:** ⇧, ⌘ and the other key symbols look as the frames draw them wherever the app names a shortcut.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/key-symbols-typeface`

- [x] The symbols in `features/commands/lib/chord.ts` are drawn in Inter, at the drawn widths (27l), in tooltips, menus, the palette and the shortcut list
- [x] The page does not load a second whole typeface for them

## Notes

Found while comparing 27l in 15. `app/layout.tsx` loads the Latin cut of Inter, which has none of these symbols, so the browser takes them from another typeface: ⇧ comes out small and filled (headless Chromium on a Mac), where the frame has an outline. The whole tooltip is 149 wide for the drawn 148. The ✓ of "Copied ✓" had the same trouble in 33 and became an icon.

Built (frames 27l, 10b, 10f, 26f, 38o, 7c, 5, 21a, 38d):

- The symbols are Inter's own glyphs: a 3.8 KB cut of ⌘ ⇧ ⌥ ⌫ ↵ ← → ↑ ↓ from Google Fonts (`text=`), in `app/fonts` with its licence. It is named first in `--font-sans`, held to those code points, so it covers every text in the app, `→` in readouts too. A new symbol goes into the file and the range in `lib/fonts.ts`.
- Keycaps set the symbols as text in Inter. The Phosphor icons that stood in for them, and the system face on the cap, are gone: the frames draw plain Inter everywhere, the outlined ⇧ included.
- ↵ in the palette's footer sits 1.25 px down, as drawn.
- 27l's tooltip measures 147.4 for the drawn 148: the frame rounds each text box up to a whole pixel.
