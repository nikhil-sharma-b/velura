# 21: Sync icon, Zen and brush cursor

**What to build:** The artist can tell at a glance that work is saved, can clear the screen completely, and sees the true brush size on any art.

**Blocked by:** 19 (studio edges), app redesign 02 (design)

**Status:** ready-for-agent

- [ ] Sync icon after the document name in one fixed slot: saved (ink 50%), saving (breathing 1.2 s), offline, failed (vermilion-ink), with the tooltips from "Studio states · sync and brush cursor"
- [ ] A failed sync keeps the top edge revealed until it is seen; clicking the icon retries. 04 adds the deeper opening and recovery states
- [ ] Zen (F) hides everything, pinned edges included; the pill "Zen", Esc or F to return, each key in a small keycap, shows for 2 s (frame 5); Esc or F returns and pins come back as they were
- [ ] Edge reveal is off in Zen; ` still shows everything for a moment
- [ ] Brush cursor: ink inner ring and white 70% outer ring at the true brush size, never under 6 px, a centre dot over 60 px, live while the size changes
- [ ] With reduced motion the saving icon does not breathe
