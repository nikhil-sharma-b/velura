# 13: Sign-in and keeping anonymous work

**What to build:** Signing in with an emailed code, and carrying anonymous work into the new account.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Email entry, code entry, wrong code, expired code, resend
- [ ] Signed-in confirmation
- [ ] Anonymous work carried over, and conflict states if any
- [ ] Sign out
