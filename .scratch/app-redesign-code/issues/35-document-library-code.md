# 35: Document library grid

**What to build:** The library becomes a grid of paintings, each with a menu for opening, renaming, duplicating, sharing and deleting, by pointer or keyboard.

**Blocked by:** 18 (shared controls), 01 (the logo), app redesign 12 and 28 (design)

**Status:** ready-for-agent

- [ ] Four columns of 4:3 thumbnails, newest edit first, with the name, "Edited …" and size (12a); four columns at 1280 too (12p); a document without a preview reads "Blank canvas"
- [ ] The header has the logo, New document and the account avatar
- [ ] Hover shows More actions; press insets the thumbnail (12q); the menu has Open, Rename, Duplicate, Copy share link (hidden signed out) and Delete (12b)
- [ ] Cards take keyboard focus whole: Enter opens, F2 renames, ⌘D duplicates, ⌫ asks to delete, Shift+F10 or the context key opens the menu (28i)
- [ ] Rename in place: ↵ Save and Esc Cancel show under the field as small keycaps (16 high, key 10); Enter or clicking away saves, Esc restores; a rejected name keeps the draft and shows the error (12c, 28j)
- [ ] Duplicate lands first and reads "Copying" until it is ready (12d); a failure removes it, restores the count and says which document failed (28k)
- [ ] Delete confirms with Keep it focused (12e); a failure keeps the dialog open and offers Cancel and Retry (28l)
- [ ] Empty, loading and failed states with their illustrations and button states (12f–12h, 28m–p)
- [ ] The old list rows, rename dialog and table are gone
