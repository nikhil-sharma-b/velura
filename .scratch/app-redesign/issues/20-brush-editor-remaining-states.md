# 20: Brush editor remaining tabs and states

**What to build:** The brush editor pieces left out of ticket 04, in the same sheet: the Scatter and Colour tabs, hover and keyboard focus on tabs, buttons and selects, and the editor while a texture or the preview is loading.

**Blocked by:** 04

**Status:** done

- [x] Scatter tab (amount, dabs per step, axes, jitters) and Colour tab (hue, saturation, lightness jitter) frames
- [x] Hover and focus states for the tab switcher, footer buttons, selects and the remove-mapping button
- [x] Loading state while an imported tip or paper texture is read, with no layout shift
- [x] Wet, fluid and blot variants of the Rendering tab (settings that appear for those brushes)
- [x] Dark twins of the new frames on the matching "(dark)" page, using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Page "Studio — brush editor": 20a Scatter tab, 20b Scatter with a mapping from before scatter had an amount, 20c Colour tab; hover on 20d a tab, 20f Save as new, 20h the Tip select, 20j Remove mapping (with its tooltip); keyboard focus on 20e a tab, 20g Save, 20i the Tip select, 20k Remove mapping (with its tooltip); loading in 20l an imported tip being read, 20m an imported paper being read, 20n the editor opened on a brush whose tip is still arriving; Rendering for 20o a wet brush, 20p a wet brush with no flow (blender), 20q a fluid brush, 20r a blot brush. Rows from y 3000, two to a row, as the 4x frames.
- Scatter: Scatter amount (× radius), Dabs per step and Thrown (Across the stroke / Across and along it), with the code's line under them. The preview shows the thrown dabs. A brush with an old distance-style scatter mapping gets the code's note in a paper-raised card (hairline, radius 10, padding 12) at the top of the tab with Convert to an amount as an outline button.
- Colour: Hue, Saturation and Lightness jitter sliders with the code's line under them. Under each slider is a 24 px slot: "＋ Vary <target> per dab" as a ghost button (hover ink 6%) when nothing in Dynamics drives it, or "<input> → <target> under Dynamics" (the mapping's input, e.g. "Random → Hue") in ink-2 when something does (new: the code drops the button and leaves a gap). The slot never changes height, so adding a mapping moves nothing.
- Rendering: the code's three switches (Fluid, Blot and Wet, with Wet hidden while either of the others is on) become one Paint switch, Dry · Wet · Fluid · Blot, in the tab style, with a one-line summary under it (new). A brush is one medium in the model, so one switch shows it, and the rows above the settings never come and go. Summaries are the code's, except Blot, shortened to "Lifts water and pigment out of a wet wash" to keep one line. 4d (light and dark) gains the switch on Dry; its Accumulation menu moves down with it.
- What each medium shows, as the code does: Dry: Dabs within a stroke, Opacity, Flow. Wet: Pickup, Flow (colour laid). Fluid: Water, Drying, Bleed, Edge, Granulation, Opacity, Flow. Blot: Water taken, Pigment taken, Opacity, Flow. A wet brush at flow 0 says "Drags the paint under it and lays none" and shows the code's Blender line under Flow.
- A fluid brush has more settings than the sheet holds, so the body scrolls under a fixed preview, tabs and footer: a 32 px paper-raised fade sits at its foot and a 3 px ink 20% scrollbar at the sheet's right edge (20q). The body keeps 4 px of room on each side so focus rings are never clipped.
- Tabs: hover ink 4% with the label in ink, pressed ink 8%. Keyboard focus sits on the selected tab and arrow keys move and choose, as Radix tabs do; the ring goes outside the tab.
- Footer: Save as new hover ink 6%, pressed 10%; Save hover #3A3631, pressed #000000 (the sign-in primary). Reset to saved and Remove mapping are 32 px icon buttons: hover ink 6% (4a's Reset hover was 8%; corrected in light and dark), pressed 10%, disabled 40%, and their tooltips show on keyboard focus as on hover.
- Selects: hover ink 6% over paper-raised, open has an ink border (4d), focus is the foundations ring, error keeps 4f's vermilion-ink border and label line.
- Reading an imported tip or paper (new: the code shows nothing while it reads): the select shows the 16 px spinner in its thumb slot and "Reading <file>…" in ink-2, caret in ink-3, and takes no other choice until the file lands. The brush keeps its old texture and the preview keeps its last stroke until then, so nothing flashes. A file that fails says so in the label line, as 4f.
- Opening the editor on a brush whose textures aren't read yet (a Krita tip, say): the preview shows ticket 19's placeholder stroke (hairline S-curve, 6 px, round caps, still) in its box and the Tip select the spinner beside the tip's name; the stroke fades in over it in 120 ms when ready.
- Dark twins of 20a–20r are on "Studio — brush editor (dark)" at the same positions, built with the dark tokens. Contrast passes at the accessibility preset apart from disabled labels (ink-3, allowed).
- Foundations → "Controls · Brush editor (ticket 20)": tab, Save as new, Save, Reset to saved and Remove mapping in every state, the select's states including reading and error, the Paint switch (and focused), the colour jitter slot both ways, the placeholder preview and the scroll fade. Ticket 19's "Controls · Brush library (ticket 19)" had landed on "Share — view (dark)"; it is moved to Foundations, where its position put it.
- Code changes are in app redesign code 08.
