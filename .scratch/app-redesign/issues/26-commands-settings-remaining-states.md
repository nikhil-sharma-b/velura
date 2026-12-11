# 26: Commands and settings, remaining states

**What to build:** The palette, shortcut and settings states ticket 10 left undrawn.

**Blocked by:** 10

**Status:** done

- [x] General and Canvas sections drawn in the settings-row pattern (theme, raster magnification)
- [x] Settings opened before the account's preferences have loaded: loading state for the sync line and the switches
- [x] Reset all disabled (no changes) and pressed
- [x] Shortcut search matched by pressed keys, and no match
- [x] Keyboard focus moving through the sections column and the shortcut rows
- [x] Dark twins of the new frames on the matching "(dark)" page, using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Page "Studio — commands & settings": 26a General, 26b Canvas, 26c opened before the account's preferences have loaded, 26d Reset all disabled (hovered: its tooltip), 26e Reset all pressed, 26f search by pressed keys (⇧⌘Z finds Redo), 26g search by pressed keys with no match, 26h keyboard focus in the sections column, 26i keyboard focus in the shortcut rows. Rows from y 5000, two to a row, as the 10x frames.
- General and Canvas (26a, 26b): each section has a line of text, a group label (Appearance, Magnification) and one settings row: label and hint on the left, a segmented control on the right (the foundations one, hugging its labels), applied at once. Theme: Match system · Light · Dark, hint "Match system follows your device's light or dark setting"; D still toggles it. Raster layers when magnified: Pixels when zoomed in · Smooth, hint "Past 200%, Pixels shows each pixel as a square; Smooth blends them". Labels and choices are the code's (`preferences-panel.tsx`). Both stay on this device as the code keeps them (next-themes, `velura.magnification`), and the section text says so ("How Velura looks on this device", "How the painting is drawn on this screen"), so the "Synced to your account" line never claims them.
- Loading (26c): drawn for the first open on a device, signed in, before the account's preferences arrive: the four switches are ink 6% pills with no knob and take no clicks; the sync line reads "Getting your settings…" with ArrowsClockwise. The canvas edges use the defaults (none pinned) meanwhile, so 26c uses 10f's chrome. Keep tools visible isn't stored in the code yet (ticket 10's code adds it, synced cache-first as keybinds and rulers already are in `preferences-sync.tsx`); once it is, a copy on this device shows at once and only the sync line waits. (new: the code shows nothing while loading.)
- Reset all (26d, 26e): disabled with no changes: label ink-3, hairline kept, no hover fill; hover or focus shows "Nothing to reset · every shortcut is the default", right-aligned under the button so it stays inside the dialog. Pressed: ink 10%, the outline button rule. It resets at once, with no confirm; a toast, "Shortcuts back to the defaults", offers Undo for 12 s (the foundations toast with an action). (new: the code resets with no way back.)
- Search by keys (26f, 26g): with the field focused, a chord with ⌘, ⌃ or ⌥ becomes a keycap token in the field, with "Keys pressed · ⌫ clears" right-aligned in ink-3; plain keys and Shift-keys type and search by name, so a shortcut with no ⌘, ⌃ or ⌥ (B, [, ⇧M) is found by its command's name, not by pressing it. The field shows the foundations ring while it listens. A chord belongs to at most one command, so the list shows that one row under its category, with the matching key outlined in ink. No match (26g): "No command uses ⌥⌘P" and "It's free to use. Clear the search, click a key on any command and press ⌥⌘P to give it." A name with no match keeps the code's "No shortcuts match “…”." in the same place. (new: the code searches by name only.)
- Focus (26h, 26i): the foundations ring (2 px vermilion, 2 px gap in the surface colour). Sections column (26h): one Tab stop; ↑ ↓ move and select (tabs pattern), the ring round the row inside the column's 12 padding. Shortcut rows (26i): the list is one Tab stop; ↑ ↓ move between rows, ← → along a row's keys, + and Reset; Enter records into the focused key, ⌫ removes it; the focused key has the ring and the tooltip "Change shortcut · Enter"; the focused row shows its + as on hover (Reset shows whenever the row is changed, as today). (new: the code tabs through every key, cross, Add and Reset button.)
- Dark twins of 26a–26i are on "Studio — commands & settings (dark)" at the same positions. The painting and edge chrome stay as in light; the dialog and its tooltips take the dark tokens (ink-3 text becomes ink-2 except the disabled Reset all label, as 10f dark does).
- Foundations → "Controls · Commands & settings (ticket 26)": settings row with a segmented control, loading switch and sync line, Reset all default / disabled with tooltip / pressed, the field with pressed keys and its matched key, the no-match message, and the two focus rings, with the rules under them. DESIGN.md gains the settings-row component and the disabled outline button.
- The behaviour notes on both pages gain points 11–15.
- Code changes are in app redesign code 14.
