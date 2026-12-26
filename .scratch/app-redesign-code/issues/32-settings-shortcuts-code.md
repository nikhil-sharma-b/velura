# 32: Settings and shortcuts

**What to build:** One settings dialog with a section for each kind of preference, a switch to keep each edge visible, and a shortcut list that handles conflicts in place.

**Blocked by:** 19 (studio edges), app redesign 10 and 38 (design)

**Status:** ready-for-agent

- [ ] 720 × 560, centred, opened with ⌘, or from the palette; sections General, Tools, Pen, Canvas and Keyboard shortcuts; × ("Close · Esc") or Esc closes
- [ ] Tools: one Keep tools visible switch per edge, the same setting as that edge's pin (`usePinnedEdges` in `studio-edges.ts`), so changing either changes both (10e)
- [ ] Pen: the pressure steps from Light to Heavy, the curve with a box to try it in and Clear, Reset (disabled at the default), and the Pen tilt switch (38m, 38n). It stays on this device, and existing pen settings are kept
- [ ] On the curve: drag a point, click the line to add one, arrow keys nudge the focused point, Delete removes it, the ends stay
- [ ] The palette opens this section as "Pen settings", and the pen settings button 19 left at the bottom left (`quick-settings.tsx`) is gone
- [ ] The switches are stored with the account's preferences, cached on the device, and work signed out
- [ ] Shortcuts are grouped by category and searchable by name; click a key to change it, + adds another, Reset shows on hover, and a vermilion dot marks a change from the default (10f)
- [ ] Recording outlines the key field and reads "Press keys" and Esc Cancel, Esc in a small keycap (10g)
- [ ] A conflict opens under the row with "Swap: Smudge gets B", "Take it from Smudge" and Cancel; Swap shows only when the row had a key to give (10h)
- [ ] Sync line at the foot of the sections: synced, saving, signed out, failed; a failure shows a banner with Try again and loses nothing (10i)
- [ ] The old Preferences dialog is gone, and existing rebinds are kept
