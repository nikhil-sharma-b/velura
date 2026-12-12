# 35: Brush library import failures and disabled states not drawn in 19

**What to build:** The brush library states ticket 19 described in words but did not draw: two import failures, and the disabled states the code has that ticket 03's design never showed. Use the same import report card and the same look as the rest of the library.

**Blocked by:** 19

**Status:** done

- [x] Several files fail and none come in: "Couldn't import N files", with every file and its reason listed as in 19i's "Didn't come in" section, and Choose other files…
- [x] The import itself throws: the report shows the code's "Those files could not be imported." with Choose other files…
- [x] Unreadable file that fails earlier: "A .kpp must be a PNG." with 19h's what-to-do line
- [x] Adapt Krita presets to watercolour: where the option sits in the redesigned library (it is not in 03), its help line, and the option disabled while an import runs
- [x] Add set: disabled when the name is empty or is a built-in set's name, with the reason shown
- [x] Set rows while searching: how they look when search covers every set, and whether they are disabled
- [x] Dark twins of the new frames on "Studio — brushes (dark)", using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Both Studio — brushes pages have 35a–h starting at y 9000. The failure reports keep the three existing Imported brushes unchanged. 35a lists each rejected file, 35b covers a thrown import, and 35c pairs the PNG signature error with 19h’s recovery advice.
- 35d–e put the watercolour checkbox below New set… before choosing files. While importing, dim the checkbox and label, keep its value and leave the help readable. Reserve the bottom of the column for the report. Long reports scroll within the available space.
- 35f–g expand New set… in place. Trim the name before checking for an empty value or an exact built-in name. Keep Add set disabled and show the reason below the field until the name is valid.
- 35h keeps the set rows and counts visible but dimmed and disabled during search. Remove the selection highlight and restore it when search clears. New set… remains available.
