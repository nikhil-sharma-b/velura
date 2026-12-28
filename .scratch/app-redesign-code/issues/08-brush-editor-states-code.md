# 08: Brush editor states code changes from the design

**What to build:** The code changes app redesign 20's design needs.

**Blocked by:** app redesign 20 (design), 24 (brush editor sheet)

**Status:** done: branch `app-redesign-code/brush-editor-states`

- [x] Rendering: replace the Fluid, Blot and Wet switches with one Paint switch (Dry · Wet · Fluid · Blot) in the tab style, with the one-line summary under it; Blot's summary reads "Lifts water and pigment out of a wet wash". Choosing Wet again after Fluid or Blot still restores the brush's earlier pickup, as the switches do now; choosing Dry clears wet, fluid and blot and forgets that kept pickup
- [x] Rendering scrolls inside the sheet when it outgrows it (a fluid brush): preview, tabs and footer stay put, a 32 px paper-raised fade sits at the body's foot, and the body keeps 4 px each side so focus rings aren't clipped
- [x] Colour: under each jitter slider, a fixed 24 px slot holds "Vary <target> per dab" when nothing maps onto it, or "<input> → <target> under Dynamics" (the mapping's input, e.g. "Random → Hue") in muted text when something does
- [x] Scatter: the note about a mapping from before scatter had an amount becomes a paper-raised card (hairline, radius 10, padding 12) at the top of the tab, with Convert to an amount as an outline button, instead of the amber box
- [x] Reading an imported tip or paper: the select shows the spinner in its thumb slot and "Reading <file>…", its caret muted, and is disabled until the import settles; the brush and preview keep the old texture until then
- [x] Opening on a brush whose textures aren't loaded: the preview shows the placeholder stroke (hairline S-curve, 6 px, round caps) and fades the drawn stroke in over 120 ms; the Tip select shows the spinner beside the tip's name
- [x] Hover and pressed: tabs ink 4% / 8% with the label in ink; outline buttons ink 6% / 10%; primary #3A3631 / #000000; icon buttons (Reset to saved, Remove mapping) ink 6% / 10%; selects ink 6%
- [x] Keyboard focus shows the foundations ring outside tabs, footer buttons, selects and Remove mapping; icon-button tooltips also show on keyboard focus

## Notes

- Frames 20b and 20n draw Thrown and Hardness enabled where they do nothing. They stay disabled, as rule 6 of the brush editor in DESIGN.md says, and Frame selection stays the last row of Shape (24), which 20n leaves out.
- A disabled Save is ink 6% and a disabled slider is a bare rail with a paper knob, as this sheet's frames draw them. Both are set in the sheet only; the shared button and slider are unchanged.
- The spinner is the shared one, a quarter turn on a faint track. The frames draw three quarters and no track.
- The fade is there while a tab has more below, on any tab, and goes at the end of the scroll. What Tab goes to is scrolled clear of it. The scrollbar is 20q's, 3 px of ink at 20%.
- The engine takes a brush only once its textures are there, so the one before stays in the hand until then. The editor is told which brush is coming (`use-brush-in-hand.ts`) and shows that one. Edits made meanwhile follow it.
- Not in the frames: a tip or paper from Krita chosen in the editor shows its name with the spinner, and the preview keeps its stroke. If it cannot be fetched, the label line says "That texture could not be loaded." and the brush keeps what it had. A brush whose texture cannot be fetched says "That brush could not be loaded." in a toast, and the one before stays.
- Not in the frames: several files read at once say "Reading 3 files…". Several inputs on one target are all named, "Random, Pressure → Hue under Dynamics", cut short where they do not fit.
- A select that is reading is held back and not disabled, so it keeps the focus and Escape still closes the editor.
- "Vary … per dab" goes when it is pressed, so its slider takes the focus.
- The input is called Random in Dynamics too, as the line under a jitter slider calls it. It was Randomness.
- One dot beside Paint says the medium was changed, where each switch had its own.
