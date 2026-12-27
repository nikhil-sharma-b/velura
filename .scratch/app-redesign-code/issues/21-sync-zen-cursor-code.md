# 21: Sync icon, Zen and brush cursor

**What to build:** The artist can tell at a glance that work is saved, can clear the screen completely, and sees the true brush size on any art.

**Blocked by:** 19 (studio edges), app redesign 02 (design)

**Status:** done: branch `app-redesign-code/sync-zen-cursor`

- [x] Sync icon after the document name in one fixed slot: saved (ink 50%), saving (breathing 1.2 s), offline, failed (vermilion-ink), with the tooltips from "Studio states · sync and brush cursor"
- [x] A failed sync keeps the top edge revealed until it is seen; clicking the icon retries. 04 adds the deeper opening and recovery states
- [x] Zen (F) hides everything, pinned edges included; the pill "Zen", Esc or F to return, each key in a small keycap, shows for 2 s (frame 5); Esc or F returns and pins come back as they were
- [x] Edge reveal is off in Zen; ` still shows everything for a moment
- [x] Brush cursor: ink inner ring and white 70% outer ring at the true brush size, never under 6 px, a centre dot over 60 px, live while the size changes
- [x] With reduced motion the saving icon does not breathe

## Notes

- The engine tells a sync that failed from one that has not gone yet (`SyncStatus` has `failed`). Reopening a document that is already in the account shows it as saved.
- A failed upload no longer raises the notice under the canvas. It never went away, and would say otherwise than the icon after a later sync landed.
- `engine.sync()` is the retry, and runs when the connection comes back. Unlike `save` it leaves wet paint wet.
- After a failed sync the icon retries instead of opening Version history, so nothing opens it while the icon says failed. 34 adds it to the command palette.
- The attempts Velura makes by itself after a failure leave the top edge as it is; one the artist asks for starts over.
- One Escape does one thing: an error toast goes before zen does.
- The icon breathes in 12 steps each way, not every frame. A frame every refresh, in a browser drawing without a GPU (as CI does), kept the preview's pixels from ever being read back, so the sync never ended and the icon never stopped.
- Zen's dot is gone: the pill says how to leave, and Esc or F does it. The pill is ink in both themes, as its dark frame is.
- The vector brush has the ring too, in place of its own cursor. The other vector tools keep theirs.
