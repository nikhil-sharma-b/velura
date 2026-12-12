# 36: Light shortcut hint colour fails contrast

**What to build:** The light tool-tip and menu shortcut hint colour #8A8378 (DESIGN.md, colour rules) is 3.6:1 on paper-raised, under the 4.5:1 small text needs. design.audit flags it on every menu that shows shortcut hints, first seen on the 9f layer menu copied into 22j. Pick a light hint colour that passes, as dark mode already does with `ink-2`, and redraw the frames that use it.

**Blocked by:** 01

**Status:** done

- [x] New light hint colour reaches 4.5:1 on paper-raised and on the tool-tip fill, and still reads as quieter than the label (`ink-2` #6B655C is the first candidate)
- [x] DESIGN.md colour rule and Foundations colour frame updated; #8A8378 removed or kept only where it passes
- [x] Every frame using #8A8378 in light pages recoloured (menus, tool tips, 9f, 22j); design.audit shows no contrast finding for it
- [-] Code ticket in `.scratch/app-redesign-code/issues` if the code uses the old colour

## Verification

- Replaced 52 light and 9 dark menu and bar hints with their theme’s ink-2. No old fills remain in the saved document.
- The light tooltip already uses #A39C90 on 90% ink. FigCraft’s contrast audit passed the updated hints and existing light tooltip shortcuts.
- No code ticket needed. The app does not use the old colour.
