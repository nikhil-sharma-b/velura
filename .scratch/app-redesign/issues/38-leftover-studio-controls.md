# 38: Homes for the studio controls the redesign leaves out

**What to build:** A place in the redesigned studio for every control today's rail and top bar have and no frame shows. Without it, app redesign code 19 would remove the rail and leave these with nowhere to go.

**Blocked by:** None (can start immediately). Blocks app redesign code 19

**Status:** ready-for-agent

- [ ] Paper: changing the document's paper in the studio. The New document dialog already promises it ("You can change it later in the studio.", 12i)
- [ ] Board: how steep the paper lies and which way is down, for wet paint; with Dry now and Pause or resume drying
- [ ] Pen settings: the pressure curve and the tilt switch
- [ ] Brush load for wet brushes (clean or dirty, Clean brush, Clean brush after each stroke), and Sample (Active layer or All layers) for smudge and wet brushes
- [ ] Taper (start and end) for the vector brush
- [ ] How the brush editor opens (today a rail button; 4a shows it only open)
- [ ] The shape eraser, and the Move selection outline tool
- [ ] New artwork for someone signed out, who has no library; and importing a Velura backup, now in the export dialog
- [ ] Zoom in and out, rotate and flip view: a button, or keys and the palette only
- [ ] For each one the design says where it lives (an edge, the brush card, a contextual bar, a menu, Settings, or the palette only) and why; a control dropped on purpose is named as dropped
- [ ] Frames live in `design.figcraft` on the page of the surface that takes the control, at 1440×900, with every state drawn and nothing shifting
- [ ] Uses only the foundations from ticket 01; anything new is added to the foundations page first; every icon-only control has a tooltip with name and shortcut
- [ ] Dark twins on the matching "(dark)" page
- [ ] DESIGN.md has the new places and behaviour
- [ ] Code tickets 19–33 are updated with what they now have to include, and anything they do not cover gets its own code ticket
