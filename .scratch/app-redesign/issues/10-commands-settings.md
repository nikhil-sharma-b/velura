# 10: Command palette, keybinds and settings

**What to build:** The command palette, the keybind editor and the settings panel, including 'Keep tools visible' per edge and preferences sync.

**Blocked by:** 01

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (default, hover, focus, disabled, empty and error drawn here; the rest drawn in 26)
- [x] Command palette: empty, typing, results, recent, disabled commands
- [x] Keybind editor: list, recording, conflict
- [x] Settings: sections, 'Keep tools visible' toggles, sync state

## Design decisions

- Page "Studio — commands & settings": 10a palette with recent commands, 10b typing, 10c disabled commands, 10d no match, 10e settings Tools section with Keep tools visible, 10f shortcut list (signed out), 10g recording (saving), 10h conflict, 10i sync failed. Behaviour note at x 3080.
- Palette footer (10a–d, 23h): each key in a keycap, its word beside it in ink-2 (6 between them, 16 between pairs), so key and command read apart. "Esc" has its capital, as everywhere else (lowercase sits 1 px low in the cap), and ↵ is centred by its shape.
- Foundations, Controls → "Commands & settings (ticket 10)": keycap, palette rows (selected, disabled), settings row with switch, switch off, sync status, and the new Phosphor Light icons (MagnifyingGlass, GearSix, Keyboard, Warning, CloudCheck, CloudSlash, ArrowsClockwise, ArrowCounterClockwise, X, ClockCounterClockwise).
- Palette: 560 wide, 120 from the top, grows downward only, no scrim. Hovering a row selects it, so hover and keyboard share one highlight.
- New against the code: recent commands, disabled commands listed with a reason (the code hides them), a Tools section with one Keep tools visible switch per edge (same setting as that edge's pin), and a sync status line (the code only toasts on failure).
- Settings sections: General, Tools, Canvas, Keyboard shortcuts. Labels, categories and default keys are the code's (`features/studio/lib/studio-commands.ts`, `features/commands/components/preferences-panel.tsx`).
- Conflict buttons say what they do ("Swap: Smudge gets B", "Take it from Smudge") instead of the code's Swap/Reassign.
- Both surfaces keep their size and stay centred at 1280, so there are no 1280 frames.
