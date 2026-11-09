# 05: Left toolbar fits short windows

**What to build:** The left tool rail and tool options panel stay fully usable on short viewports. Whatever tool is active (including tools that add option rows, such as magic wand or the vector shape tools), every tool button is reachable, by scrolling the rail or collapsing it, and none sits under the bottom edge of the window.

Found in browser QA of v2: at about 860–920px viewport height with magic wand or vector options shown, the last rail buttons reach or pass the bottom edge; the rail has no overflow handling.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] At 700px viewport height, every rail button is reachable with every tool active
- [ ] Nothing in the rail is clipped by the window edge
- [ ] Layout is unchanged on tall viewports
- [ ] Studio spec at a short viewport checks the last rail button is visible or reachable by scrolling
