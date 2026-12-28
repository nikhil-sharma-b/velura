# 14: Commands and settings states code changes from the design

**What to build:** The code changes app redesign 26's design needs.

**Blocked by:** app redesign 26 (design), 31 (command palette), 32 (settings and shortcuts)

**Status:** done: branch `app-redesign-code/commands-settings-states`

- [x] General and Canvas sections use the settings row: label and hint left, a segmented control right, applied at once: Theme (Match system · Light · Dark, the next-themes value) and Raster layers when magnified (Pixels when zoomed in · Smooth, `writeRasterMagnification`); each section's text says it is kept on this device (today they are two Selects in separate Appearance and Canvas sections of one dialog)
- [x] `PreferencesSync` exposes whether the account's preferences have arrived (today `useQuery` undefined is used only inside its effects); Keep tools visible is stored and synced with the preferences (a field in the `preferences` table and its mutation, cached on the device as keybinds and rulers are) if ticket 10's code hasn't added it; while the account's preferences haven't arrived and this device has no copy, the switches render as ink 6% placeholders with no knob, not focusable, and the sync line reads "Getting your settings…" with ArrowsClockwise; with a device copy the switches show it and only the sync line waits
- [x] The palette gains its footer: ↑↓ Move, ↵ Run, Esc Close on the left and ⌘K opens this anywhere on the right, each key in a keycap (`Kbd`) with its word beside it in ink-2 (today it has no footer); ↵ is drawn as an icon, as `Kbd` does the arrows, so it is centred by its shape and not by its text line
- [x] Reset all, disabled, has label ink-3 and a tooltip on hover or focus, "Nothing to reset · every shortcut is the default" (a disabled button gets no pointer events, so the tooltip hangs on a wrapper); pressed is ink 10%
- [x] Reset all keeps the overrides it cleared and shows a toast, "Shortcuts back to the defaults", with Undo for 12 s that writes them back (today it calls `writeKeybindOverrides({})` with no way back)
- [x] The shortcut search field records a chord with ⌘, ⌃ or ⌥ (`chordFromEvent`) as a keycap token instead of typing it, with "Keys pressed" and ⌫ Clear (⌫ in a small keycap); ⌫ on an empty text clears the token; with a token the list filters to the command whose `registry.keybinds` include that chord, the matching keycap outlined in ink; with none, "No command uses <chord>" and "It's free to use. Clear the search, click a key on any command and press <chord> to give it." (today the search is `fuzzyScore` on the label only)
- [x] The sections column is a vertical tab list: one Tab stop, ↑ ↓ move and select, the foundations ring (2 px vermilion, 2 px gap) on the focused row
- [x] The shortcut list is one Tab stop with a roving focus: ↑ ↓ between rows, ← → along a row's keys, + and Reset; Enter records into the focused key, ⌫ removes it; the focused key shows the ring and the tooltip "Change shortcut · Enter"; the focused row shows + as on hover, Reset stays shown whenever the row is changed (today every key, cross, Add and Reset button is its own Tab stop)

## Notes

- The palette's footer was done in 31. General and Canvas, the pins' place with the account and their loading, a disabled Reset all, and the sections as a tab list were done in 32.
- Reset all's tooltip now sits under the button, right-aligned and in two tones, as 26d draws it. 32 had it above, in one.
- Undo puts back what was cleared. A key another command was given in between stays, unless it is one coming back (`restoreOverrides`). The toast can only be reached by keyboard once Settings is closed (⌥T, then Tab), as the dialog keeps the focus.
- The search holds a name or keys, never both: a chord takes the place of the words, and typing takes the place of the chord. So ⌫ clears the keys at once. ⌘A, ⌘V and the like are taken as keys too; Tab, Esc and AltGr are not. "⌫ Clear" can also be clicked.
- A Mac's ⌥ types another character (⌥P is π), so 26g would have said "⌥⌘Π". `chordFromEvent` now reads the letter or digit itself there, by its place on a US keyboard. ⌥J, a default that could not work on a Mac, should now work. A shortcut already stored as "⌥Π" still answers (`chordIn`).
- ↑ and ↓ come to a row at its first key, or at its + without one. Tab comes back to where the list was left, or to the first key if the search left that out.
- "Change shortcut · Enter" shows for the keyboard only: 10f draws a hovered key without one.
- Radix takes a tooltip down on any scroll, so a key the arrows scrolled into view lost its own. In `components/ui/tooltip.tsx` a tooltip now stays while the keyboard is on its control, everywhere in the app.
- Changing the key that was searched for takes its row off the list; the focus goes to the search field.
- The key symbols are still 51's.
