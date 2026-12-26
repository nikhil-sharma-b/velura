# 38: Homes for the studio controls the redesign leaves out

**What to build:** A place in the redesigned studio for every control today's rail and top bar have and no frame shows. Without it, app redesign code 19 would remove the rail and leave these with nowhere to go.

**Blocked by:** None (can start immediately). Blocks app redesign code 19

**Status:** done

- [x] Paper: changing the document's paper in the studio. The New document dialog already promises it ("You can change it later in the studio.", 12i)
- [x] Board: how steep the paper lies and which way is down, for wet paint; with Dry now and Pause or resume drying
- [x] Pen settings: the pressure curve and the tilt switch
- [x] Brush load for wet brushes (clean or dirty, Clean brush, Clean brush after each stroke), and Sample (Active layer or All layers) for smudge and wet brushes
- [x] Taper (start and end) for the vector brush
- [x] How the brush editor opens (today a rail button; 4a shows it only open)
- [x] The shape eraser, and the Move selection outline tool
- [x] New artwork for someone signed out, who has no library; and importing a Velura backup, now in the export dialog
- [x] Zoom in and out, rotate and flip view: a button, or keys and the palette only
- [x] For each one the design says where it lives (an edge, the brush card, a contextual bar, a menu, Settings, or the palette only) and why; a control dropped on purpose is named as dropped
- [x] Frames live in `design.figcraft` on the page of the surface that takes the control, at 1440×900, with every state drawn and nothing shifting
- [x] Uses only the foundations from ticket 01; anything new is added to the foundations page first; every icon-only control has a tooltip with name and shortcut
- [x] Dark twins on the matching "(dark)" page
- [x] DESIGN.md has the new places and behaviour
- [x] Code tickets 19–33 are updated with what they now have to include, and anything they do not cover gets its own code ticket
- [x] Also found while reading the code: the eraser's Solid or Pressure tip, and that importing a backup replaces the painting without asking

## Design decisions

- **Document card** (38a–38g, 38o, 38p, Studio — empty paper): opened from the document name. Name, paper, board, drying, New artwork… and Import a Velura backup…, the same signed in or out. Signed in, New artwork… opens the New document dialog; signed out it clears the canvas after asking. They belong to the painting, not to a tool, and no existing frame had to change.
- **Brush card** (2e, 38h–38j, 38l): brush load, Sample, taper and what the eraser removes, shown only for the tool that needs them; "Edit brush…" is the last row and the way into the brush editor.
- **Eraser tip** (38k): Solid or Pressure, from the current brush on the bottom edge.
- **Settings → Pen** (38m, 38n, Studio — commands & settings): pressure curve and tilt. Set once per device. Every settings frame now lists the section.
- **Keys and palette only:** Move selection outline (⇧V), zoom in and out, rotate, flip, reset view. Rare, or a gesture already does it. No control is dropped.
- **New behaviour:** importing a backup asks first (38f), since undo cannot bring the painting back.
- Foundations → "Controls · Leftover studio controls (ticket 38)" has every state. Same at 1280.
- Code: tickets 19, 20, 22, 24, 32 and 33 updated; 39 is new.

## Added in review, 2026-12-26

Found after the first pass, before the frames were committed.

- [x] **Renaming the painting in the studio.** No studio frame covered it: only the library had it (12c, 28j), the code shows the name as plain text, and signed out it could not be renamed at all. Now a Name field at the top of the document card: 38o (typing), 38p (rejected), also in 38b, 38c, 38d and 38g, with dark twins and a Foundations row. Code: ticket 39
- [x] **New artwork… signed in.** It was drawn only for someone signed out; now it is always in the card (38b, 38d, 38g)
- [x] **Gap before the pin, signed out.** With no sync icon the pin now sits next to the name (38c, 38e)
- [x] **Key hints while renaming.** "Enter saves · Esc cancels" is now ↵ Save and Esc Cancel in keycaps (38o, and 12c in the library), 16 high with the key at 10 so they stay quieter than the field; the palette footer keeps 20 and 12. The same small keycap replaces the plain-text hints in the bar tips, the key recorder, the key search and the Zen pill (added 2026-12-26)
- [x] **Focus rings.** 11 rings that were set but did not show now do (12c, 12e, 12i, 12j, 28l and a Foundations field), and dark rings use the gap colour of the surface they sit on
