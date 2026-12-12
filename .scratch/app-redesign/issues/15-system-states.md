# 15: System states

**What to build:** States around the editor itself: unsupported browser, GPU lost and retry, document loading (visible area first), offline and sync failures.

**Blocked by:** 01

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [x] Unsupported browser page naming what is missing and which browsers work
- [x] GPU lost with retry
- [x] Loading states for opening a document
- [x] Offline and sync-failed states, and recovery

## Design decisions

- Page "Studio — system states": 15a unsupported browser, 15b–d Copy link hovered, pressed, keyboard focus, 15e link copied; 15f GPU lost, 15g–i Restart canvas hovered, pressed, keyboard focus, 15j restarting, 15k restart failed (Reload page); 15l opening (paper and title first), 15m blurred preview of the visible area, 15n visible area drawn while the rest loads, 15o couldn't open; 15p offline, 15q offline with Share & export enabled and hovered, 15r back online syncing, 15s recovered, 15t sync failed, 15u–w Retry hovered, pressed, keyboard focus, 15x retrying, 15y failed again. Behaviour note at x −800.
- Unsupported browser has its own illustration: a browser window with the sheet and the graphics chip missing (dashed), the brush set down beside it.
- Unsupported browser names WebGPU as missing and lists Chrome or Edge 113+, Safari 26+, Firefox 141+. Copy link is fixed width so "Link copied" doesn't move it.
- GPU lost keeps the last frame under the paper veil (85%); text and a single button, no card.
- Opening shows the visible area first: paper and title, then the thumbnail blurred, then the visible area sharp, then the rest in the background. Painting is allowed once the visible area is sharp.
- Offline and sync use the existing sync slot (foundations sync icons). Share & export stays enabled because exporting works offline. Only Create link in the card is disabled, with the reason shown in 27d.
- Everything is centred or uses existing slots, so 1280 wide changes nothing and has no frame. No empty states apply.
- Foundations → "Controls · System states (ticket 15)": top-bar icon chip states, sync-slot spinner, Restart canvas button, veil, preview blur and Copy link rules.
- 15o has no sync icon: nothing is synced until the document opens. Its buttons reuse the states drawn in 15g–i.
- Restart canvas, Restarting… and Reload page share one fixed-width button so the label change never moves it.
- Code changes are in app redesign code 04.
