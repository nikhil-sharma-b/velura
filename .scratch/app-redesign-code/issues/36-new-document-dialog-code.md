# 36: New document dialog

**What to build:** Starting a painting takes one dialog: a name, a size and the paper it is painted on.

**Blocked by:** 35 (document library grid), app redesign 12 and 28 (design)

**Status:** done: branch `app-redesign-code/new-document-dialog`

- [x] Dialog 480 wide over the paper veil with Name, Size, Width and Height, and Paper (12i)
- [x] Today's five presets plus Custom; a preset fills Width and Height, and typing in either selects Custom
- [x] Help and error share one line; Create is disabled while an error shows ("Width must be at most 8192 pixels.", 12j)
- [x] Paper (new here): Hot press, Cold press or Rough, shown with real grain; the document opens on the chosen paper
- [x] Creating locks the fields and reads "Creating…" (12k); a failure says "Could not create that document." beside Try again and keeps what was typed (12l)
- [x] Hover and keyboard focus on presets, papers, Cancel and Close as 28a–h

## Notes

Decided while building it:

- The paper is kept on the document's row (`documents.paper`, new and optional) until the first flush, after which the saved layer tree says it. `documents.create` takes `paper`, only when it isn't Cold press, so **`convex/` has to be pushed** before Hot press or Rough can be made. Until then those two say "Could not create that document.".
- The swatches are the real grain, so they don't look like the frames' stand-in textures: Rough is blotchier and Hot press has no stripes. They are toned as light as drawn; the studio's picker keeps its own tone.
- Arrows move over sizes and papers without choosing, and Space or Enter chooses, so that a focused and unchosen one (28b, 28d) can be reached. The studio's picker still chooses as the arrows move.
- Cancel, Close and Esc work while it is being made. The dialog closes, the library stays, and the document, if the account made it, appears there.
- An account out of reach fails at once, as renaming does, rather than "Creating…" until it is back.
- Each opening starts afresh: a cancelled name or size is not kept.

Not in the frames, so the plainest thing: a phone keeps the drawer it had, scrolling; a window too short for the dialog scrolls it; an empty field reads "Width must be a whole number of pixels." and zero "Width must be at least 1 pixels." (the code's words); rows and papers take 10% ink while pressed; "Creating…"'s arrows turn, and hold still with reduced motion.
