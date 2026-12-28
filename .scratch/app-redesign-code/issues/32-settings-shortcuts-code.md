# 32: Settings and shortcuts

**What to build:** One settings dialog with a section for each kind of preference, a switch to keep each edge visible, and a shortcut list that handles conflicts in place.

**Blocked by:** 19 (studio edges), app redesign 10 and 38 (design)

**Status:** done: branch `app-redesign-code/settings-shortcuts`

- [x] 720 × 560, centred, opened with ⌘, or from the palette; sections General, Tools, Pen, Canvas and Keyboard shortcuts; × ("Close · Esc") or Esc closes
- [x] Tools: one Keep tools visible switch per edge, the same setting as that edge's pin (`usePinnedEdges` in `studio-edges.ts`), so changing either changes both (10e)
- [x] Pen: the pressure steps from Light to Heavy, the curve with a box to try it in and Clear, Reset (disabled at the default), and the Pen tilt switch (38m, 38n). It stays on this device, and existing pen settings are kept
- [x] On the curve: drag a point, click the line to add one, arrow keys nudge the focused point, Delete removes it, the ends stay
- [x] The palette opens this section as "Pen settings", and the pen settings button 19 left at the bottom left (`quick-settings.tsx`) is gone
- [x] The switches are stored with the account's preferences, cached on the device, and work signed out
- [x] Shortcuts are grouped by category and searchable by name; click a key to change it, + adds another, Reset shows on hover, and a vermilion dot marks a change from the default (10f)
- [x] Recording outlines the key field and reads "Press keys" and Esc Cancel, Esc in a small keycap (10g)
- [x] A conflict opens under the row with "Swap: Smudge gets B", "Take it from Smudge" and Cancel; Swap shows only when the row had a key to give (10h)
- [x] Sync line at the foot of the sections: synced, saving, signed out, failed; a failure shows a banner with Try again and loses nothing (10i)
- [x] The old Preferences dialog is gone, and existing rebinds are kept

## Notes

- The frames (10e–10i, 26a, 26b, 38m, 38n) draw no veil behind the dialog, so there is none, over the library either. ⌘, opens it at General.
- "Preferences" keeps its id, `preferences.open`, so a key given to it still opens Settings. "Keyboard shortcuts" and the new "Pen settings" open their sections. The library's menu item is now "Settings…".
- Keybinds, rulers and pinned edges share `createAccountPreference` (`features/commands/lib/account-preference.ts`): a copy on the device, one with the account, and a mark on a change the account has yet to confirm. So a change that failed is still there after a reload, and is sent again when the connection is back or by Try again. The toasts that said a preference wasn't saved are gone for the sync line and the banner.
- Pins go to the account as the whole set (`preferences.setPinnedEdges`, new optional field `pinnedEdges`). Pins made signed out go up only if the account has none; otherwise the account's stand. **Convex has to be pushed**: until then a changed pin says "Not synced" and stays on the device.
- "Not synced" also shows when a change has waited 4 s for a connection. The banner is in every section, as it is about them all.
- Reset shows on every changed row, as 10f, 10h and DESIGN.md's rule 15 have it, not only on hover.
- ⌫ or Delete on a focused key removes it: the frames draw no cross on a key. Where there is no hover, + is always there.
- Zen mode stays under View, as in the palette; 10f's rows are samples.
- The steps are Light, Default, Firm and Heavy; 38m names only Default and the two ends. Under a curve of the artist's own the slider rests on the last step taken. The box starts with 38m's stroke, which goes when the artist draws.
- Two texts are ink-2 in light where 10f draws ink-3, the search placeholder and "No shortcut": ink-3 is under 4.5:1, which `design-tokens.test.ts` holds text to, as in 25 and 31.
- On a phone's width, which isn't drawn, the sections are a row along the top.
- Also gone: `components/layout/topbar.tsx` and `features/topbar/`, a top bar and its settings dialog that nothing showed.
- Left to 14: Undo after Reset all, searching by pressed keys (the placeholder already says it, as drawn), and arrow keys through the shortcut list.
