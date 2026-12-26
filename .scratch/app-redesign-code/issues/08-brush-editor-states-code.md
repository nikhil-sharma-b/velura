# 08: Brush editor states code changes from the design

**What to build:** The code changes app redesign 20's design needs.

**Blocked by:** app redesign 20 (design), 24 (brush editor sheet)

**Status:** ready-for-agent

- [ ] Rendering: replace the Fluid, Blot and Wet switches with one Paint switch (Dry · Wet · Fluid · Blot) in the tab style, with the one-line summary under it; Blot's summary reads "Lifts water and pigment out of a wet wash". Choosing Wet again after Fluid or Blot still restores the brush's earlier pickup, as the switches do now; choosing Dry clears wet, fluid and blot and forgets that kept pickup
- [ ] Rendering scrolls inside the sheet when it outgrows it (a fluid brush): preview, tabs and footer stay put, a 32 px paper-raised fade sits at the body's foot, and the body keeps 4 px each side so focus rings aren't clipped
- [ ] Colour: under each jitter slider, a fixed 24 px slot holds "Vary <target> per dab" when nothing maps onto it, or "<input> → <target> under Dynamics" (the mapping's input, e.g. "Random → Hue") in muted text when something does
- [ ] Scatter: the note about a mapping from before scatter had an amount becomes a paper-raised card (hairline, radius 10, padding 12) at the top of the tab, with Convert to an amount as an outline button, instead of the amber box
- [ ] Reading an imported tip or paper: the select shows the spinner in its thumb slot and "Reading <file>…", its caret muted, and is disabled until the import settles; the brush and preview keep the old texture until then
- [ ] Opening on a brush whose textures aren't loaded: the preview shows the placeholder stroke (hairline S-curve, 6 px, round caps) and fades the drawn stroke in over 120 ms; the Tip select shows the spinner beside the tip's name
- [ ] Hover and pressed: tabs ink 4% / 8% with the label in ink; outline buttons ink 6% / 10%; primary #3A3631 / #000000; icon buttons (Reset to saved, Remove mapping) ink 6% / 10%; selects ink 6%
- [ ] Keyboard focus shows the foundations ring outside tabs, footer buttons, selects and Remove mapping; icon-button tooltips also show on keyboard focus
