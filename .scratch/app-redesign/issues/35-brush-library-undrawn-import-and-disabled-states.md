# 35: Brush library import failures and disabled states not drawn in 19

**What to build:** The brush library states ticket 19 described in words but did not draw: two import failures, and the disabled states the code has that ticket 03's design never showed. Use the same import report card and the same look as the rest of the library.

**Blocked by:** 19

**Status:** ready-for-agent

- [ ] Several files fail and none come in: "Couldn't import N files", with every file and its reason listed as in 19i's "Didn't come in" section, and Choose other files…
- [ ] The import itself throws: the report shows the code's "Those files could not be imported." with Choose other files…
- [ ] Unreadable file that fails earlier: "A .kpp must be a PNG." with 19h's what-to-do line
- [ ] Adapt Krita presets to watercolour: where the option sits in the redesigned library (it is not in 03), its help line, and the option disabled while an import runs
- [ ] Add set: disabled when the name is empty or is a built-in set's name, with the reason shown
- [ ] Set rows while searching: how they look when search covers every set, and whether they are disabled
- [ ] Dark twins of the new frames on "Studio — brushes (dark)", using Foundations → "Dark mode (ticket 17)"
