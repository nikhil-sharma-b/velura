# 35: Document library grid

**What to build:** The library becomes a grid of paintings, each with a menu for opening, renaming, duplicating, sharing and deleting, by pointer or keyboard.

**Blocked by:** 18 (shared controls), 01 (the logo), app redesign 12 and 28 (design)

**Status:** done: branch `app-redesign-code/document-library`

- [x] Four columns of 4:3 thumbnails, newest edit first, with the name, "Edited …" and size (12a); four columns at 1280 too (12p); a document without a preview reads "Blank canvas"
- [x] The header has the logo, New document and the account avatar
- [x] Hover shows More actions; press insets the thumbnail (12q); the menu has Open, Rename, Duplicate, Copy share link (hidden signed out) and Delete (12b)
- [x] Cards take keyboard focus whole: Enter opens, F2 renames, ⌘D duplicates, ⌫ asks to delete, Shift+F10 or the context key opens the menu (28i)
- [x] Rename in place: ↵ Save and Esc Cancel show under the field as small keycaps (16 high, key 10); Enter or clicking away saves, Esc restores; a rejected name keeps the draft and shows the error (12c, 28j)
- [x] Duplicate lands first and reads "Copying" until it is ready (12d); a failure removes it, restores the count and says which document failed (28k)
- [x] Delete confirms with Keep it focused (12e); a failure keeps the dialog open and offers Cancel and Retry (28l)
- [x] Empty, loading and failed states with their illustrations and button states (12f–12h, 28m–p)
- [x] The old list rows, rename dialog and table are gone

## Notes

Decided while building it:

- No frame draws the logo. It is 20 px at the page's margin, 28 from the top, above the title, which stays where it is drawn.
- "Copy share link (hidden signed out)": the library shows no cards signed out, so there is nothing to hide.
- The menu copies the link and nothing else. Ending one is in the studio's Share link tab (33); the library's share dialog is gone.
- The toasts for a finished copy and a finished delete are gone, as none is drawn. The count under the title is announced instead.
- The copy is shown by the browser before the account answers, so a failure takes it away by itself. Nothing in `convex/` changed.
- Pictures fill the 4:3 card and are cropped; the old rows showed them whole.
- Renaming still counts as an edit, so the document moves to the front, as before.
- The keys in the menu are ink-2, as the dark frames and DESIGN.md have them. The light 12b and 28i draw them paler.
- The avatar goes under the veil with the rest of the page; 12e and 28l draw it on top.
- 28k's toast is drawn 13 px left of the middle. The app's is in the middle.
- Small keycaps everywhere are 2 px wider, for the drawn 4 inside the border (12c). Key symbols are still not Inter's (51), so "Esc" is 1 px narrower than drawn and the More actions tooltip 1 or 2 px wider.
- That width pushed the vector bar's tip past its limit with a long side count and a wide outline. The space before a bar's tip can now go down to 4 px, from 7, where the bar is overfull; no drawn state is.
- `components/ui/table.tsx`, which nothing used, is gone.
- The avatar's tooltip "Account" is built here (12f), from 02. The storage line and its loading bar are 37's, the New document dialog 36's.

Not in the frames, so the plainest thing: a document without a picture on the account has Copy share link disabled, with "Not synced" and a tooltip; "Share link copied" and "Could not copy a link to Koi." as toasts; "Updating" in place of "Edited …" while a newer picture is on its way; a hairline block while a picture loads, which then fades in; "just now", minutes, and the year for another year's date; three, two and one columns on narrower windows, and wider cards on wider ones; More actions always shown on a touch screen; the focus going to the next card after a delete; the failed state at once when the device is offline, or after 10 s without reaching the account, and going away by itself when the account answers; a card staying pressed until its document opens; the signed-out notice, which keeps its words.
