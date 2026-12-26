# 18: Shared controls

**What to build:** Every button, field, menu, dialog and tooltip in the app looks and behaves as drawn on Foundations, so each surface ticket can use them as they are.

**Blocked by:** 17 (paper tokens), app redesign 01 and 10 (design: the keycap and switch rows)

**Status:** done: branch `app-redesign-code/shared-controls`

- [x] Primary, outline, text and icon buttons with hover, pressed, focus, disabled and busy as in DESIGN.md → Components; a busy button keeps its width
- [x] Field (default, hover, focus, error, disabled) with one fixed slot shared by the help line and the error
- [x] Slider with its knob inside the rail ends and the vermilion changed-dot, switch, tabs and segmented control in the choice tokens, each with the mixed value where the design has one
- [x] Focus ring: 2 px vermilion with a 2 px gap, keyboard only, never clipped; rows that run edge to edge in a sheet take it 2 px inside, radius 8
- [x] Tooltip: ink 90% pill, 12 px label with the shortcut beside it, 8 px from the control, 400 ms delay, instant when moving between icons, shown on keyboard focus too and above every veil; a disabled control can still show why it is disabled
- [x] Menu with a shortcut column, dividers, submenus and disabled items that keep their place and give a reason; confirm dialog over a paper 70% veil
- [x] Toast: paper-raised, radius 12, centred 28 above the bottom edge, 4 s; errors stay until dismissed; with actions it stays 12 s
- [x] Keycap in two sizes (20 high with key 12 in the palette footer; 16 high with key 10 everywhere else a hint sits inline), popover, spinner, loading placeholder and the warning icon as drawn
- [x] Icons are Phosphor Light at 24 (16 for pins and inline marks), with the custom smudge icon from the Icons page; every icon-only control has a 40 × 40 hit target and a tooltip (except the remove badge on a palette swatch, 16 px, as 40 would cover the swatch; 25 draws it. The rails' chips keep their 20 px icons until 19 takes the rails out)
- [x] Screens that use these controls today keep working, and their tests pass
