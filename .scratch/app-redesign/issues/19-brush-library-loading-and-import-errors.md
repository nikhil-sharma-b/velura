# 19: Brush library loading, import errors, focus and disabled states

**What to build:** The brush library states left out of ticket 03: keyboard focus and disabled states, the library while brushes and stroke previews load, and brush import failing (wrong file type, unreadable file, partly imported set), in the same language as the rest of the library.

**Blocked by:** 03

**Status:** done

- [x] Loading state for the quick picker and the full library (placeholder strokes, no layout shift when they land)
- [x] Import in progress, import done, and import failed with a message that names the problem and what to do
- [x] Partly imported set: what came in, what didn't and why
- [x] Keyboard focus on cards, set rows, the Raster/Vector switch, search and menu items, using the foundations focus ring
- [x] Disabled states where they apply (e.g. Move to set… with no other user set, import while one is running)
- [x] Dark twins of the new frames on the matching "(dark)" page, using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Page "Studio — brushes": 19a quick picker loading, 19b library loading, 19c previews landing; 19d importing, 19e Import disabled while one runs (hovered, tooltip), 19f imported, 19g failed (wrong file type), 19h failed (unreadable file), 19i partly imported; keyboard focus on 19j a card, 19k a set row, 19l the Raster/Vector switch, 19m search, 19n a card menu item, 19o a quick picker row; 19p Move to set… disabled. Rows from y 3000, three to a row, as the 3x frames.
- Loading keeps every box where it will be. A preview not drawn yet is a placeholder stroke: one gentle S-curve in hairline, 6 px on cards and 4 px in picker rows, round caps, still (no shimmer). The drawn preview fades in over it in 120 ms in the same box. Built-in names are known at once, so they stay as text; set counts and own sets still loading are hairline bars (10 high, radius 5), as the document library's skeletons (12g).
- The import report sits at the bottom of the sets column, where the code already shows it, so it never covers the brush that was just chosen. Paper-raised card, hairline border, radius 10, padding 12, title 13 Medium with a 16 px icon, body 12 ink-2. A long report scrolls inside the card.
- Importing: the Import icon becomes the spinner and is disabled; its tooltip says "Import brush · Wait for this import to finish" (the code's label). The report reads "Importing 3 files…", lists the files and says new brushes go into Imported.
- Imported: "Imported 3 brushes", each brush with "Everything carried over." or "Not carried over: …" (the code's words and the translator's lines, joined on one line with commas instead of the code's bulleted list). Imported is selected and the first new brush is chosen, as the code does. Dismiss (X, Esc) closes it; it stays until dismissed.
- Failed: Warning in vermilion-ink, "Couldn't import <file>", the code's reason in ink, then what to do in ink-2, and Choose other files…. Wrong type: "Only .kpp, .gbr, .gih or .png files can be imported." Unreadable: the reader's own error ("This PNG holds no Krita preset.") with "The file may be damaged or only partly downloaded. Export the preset from Krita again and import the new file." The same line follows "A .kpp must be a PNG." A Photoshop brush (.abr) adds "Photoshop brushes can't be read. Save the brush tip as a PNG, or use the Krita preset if you have one." Other wrong types have only the reason, which already says what can be imported.
- Not drawn here; drawn in 35: when several files fail and none come in, the title is "Couldn't import N files" and the list is 19i's "Didn't come in". When the import itself throws, the card reads the code's "Those files could not be imported." with Choose other files….
- Dismiss uses the top-bar icon chip states and Choose other files… uses the foundations outline button states (hover ink 6%, pressed 10%, focus ring).
- Partly imported: "2 imported, 1 failed" with Warning. It counts brushes in and files out, because that is what the code reports (a preset uses up its tip files, and PNG frames make one brush). then "Came in" (each brush and what did not carry over) and "Didn't come in" in vermilion-ink (each file and why).
- Focus uses the foundations ring (2px vermilion, 2px gap, keyboard only) drawn outside the control: cards (radius 14), set rows and the switch (12), search (10, with the caret), menu items (10, the ring replaces the hover fill), picker rows (12). A focused card shows its star and More like hover.
- Move to set… is disabled when the brush's set is the only set of your own: label ink-3 and "No other set" in ink-2 on the right, so the reason is readable. 19p hides Imported to show that case; 3g (light and dark) had Built-in in Medium while My inks was selected; that is corrected there and in 19n and 19p.
- Dark twins of 19a–19p are on "Studio — brushes (dark)" at the same positions, built from the dark 3b, 3c and 3g with the dark tokens. Over the dark sheet the tooltip inverts (ink fill, paper label). Contrast passes at the accessibility preset apart from the disabled Move to set… label (ink-3, allowed).
- Disabled states that are in the code but not in ticket 03's design are drawn in 35: the Adapt Krita presets to watercolour checkbox (disabled while importing), Add set, and the set toggles while searching. See 35d–h on both brushes pages.
- Foundations → "Controls · Brush library (ticket 19)": placeholder card and picker row, the four import reports, the disabled menu item.
- Code changes are in app redesign code 07.
