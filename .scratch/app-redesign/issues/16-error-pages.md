# 16: Error pages

**What to build:** Page not found (404), the global server error page, a share link that is invalid or expired, and a document that is missing or not yours.

**Blocked by:** 01

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [x] 404 page
- [x] Global server error page with retry
- [x] Invalid or expired share link
- [x] Document missing or no access

## Design decisions

- Page "Errors — pages": 16a page not found, 16b–d Open Velura hovered, pressed, keyboard focus; 16e server error, 16f–h Try again hovered, pressed, keyboard focus, 16i trying again, 16j still not working (Reload page); 16k share link unavailable, 16l the same on phone; 16m document missing or not yours, 16n–p Use a different account hovered, pressed, keyboard focus, 16q the signed-in address still loading. Behaviour note at x −800.
- Every error page is the same stack as 15a: the logo top left, one illustration, a 15 Medium title, 13 ink-2 body, buttons. No card, no 404 number, no eyebrow.
- Each page has its own illustration: a sheet with a dashed trail that leads off it (not found), the sheet torn in two (server error), an empty frame on its cord with the wall label beside it (share link), library cards with one place empty (document).
- Open Velura goes to `/`, so it works signed in (the library) or out (a fresh canvas). It is the outline button with the label first and ArrowRight; on the server error page it is the ticket 14 text button beside Try again.
- Server error: Try again, Trying… and Reload page share one fixed 128-wide button, as Restart canvas does in 15. The body says paintings are safe and shows no error details.
- An unknown link and a revoked link show the same page, and so do a deleted document and someone else's: the wording gives a stranger nothing. Links don't expire on a timer today; the same page would cover it.
- Document missing names the signed-in address and offers Use a different account (sign out, sign in, back to this document), for someone with two accounts. Until the address loads its line keeps its slot as a hairline bar (16q), so the stack never moves. Back to library uses the 16b–d states; Use a different account is the text button (ink-2, ink on hover, pressed and focus).
- Only "not found or not yours" shows 16m; any other failure opening a document is 15o.
- The stack is centred, so 1280 wide changes nothing and has no frame. Only the share link page gets a phone frame, since share links are opened on phones. No icon-only controls, so no tooltips; no empty or disabled states apply.
- Foundations → "Controls · Error pages (ticket 16)": the four illustrations, Open Velura and Back to library outline states, the fixed-width Try again, Trying… and Reload page, Use a different account text button states, and the page layout rules.
- Code changes are in app redesign code 05.
