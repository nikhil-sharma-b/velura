# 16: Error pages

**What to build:** Page not found (404), the global server error page, a share link that is invalid or expired, and a document that is missing or not yours.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] 404 page
- [ ] Global server error page with retry
- [ ] Invalid or expired share link
- [ ] Document missing or no access
