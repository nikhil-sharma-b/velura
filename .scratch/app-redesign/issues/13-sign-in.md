# 13: Sign-in and keeping anonymous work

**What to build:** Signing in with an emailed code, and carrying anonymous work into the new account.

**Blocked by:** 01

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (drawn for the main flow; field hover, Send a new code keyboard focus and the account menu's keyboard focus moved to 29)
- [x] Email entry, code entry, wrong code, expired code, resend
- [x] Signed-in confirmation
- [x] Anonymous work carried over, and conflict states if any
- [x] Sign out

## Design decisions

- Page "Account — sign in": 13a email empty and focused, 13b typed with Send hovered, 13c not an address, 13d sending, 13e could not send, 13f code entry with resend waiting, 13g Sign in pressed, 13h signing in, 13i wrong code, 13j expired code, 13k sending a new code, 13l new code sent, 13m code too short, 13n keyboard focus on Use a different address, 13o its hover, 13p nothing to carry over, 13q signed in and moving drawings, 13r drawings carried over, 13s one drawing could not upload, 13t account menu with Sign out hovered, 13u avatar keyboard focus with tooltip, 13v signing out, 13w signed out. Behaviour note at x 6160.
- The sign-in page is plain paper: one 400-wide centred column whose title ends in the logo ("Sign in to" + logo at 32 px, so no logo top-left) with fixed slots (title, body, label, field, one help-or-error line, button, link row, carry-over note), so changing step or state moves nothing. Layout is the same at 1280, so there is no 1280 frame.
- Copy is the code's where it exists. Wrong and expired codes get separate messages ("That code is wrong. Check the latest email and try again." / "That code has expired. Send a new one."); the code has one message for both, so it needs changing to match.
- Resend is new: "Send a new code" waits 60 s after each send and counts down in its own right-aligned label; a new code makes the old one stop working.
- Carry-over: a hairline note under the form says how many drawings on this device move into the library. After signing in they show at the front of the grid, dimmed, "Moving from this device…", with a "Signed in as <email>" toast, then the code's "2 local drawings are now in your library." A failed one stays dimmed with "Not uploaded yet · safe on this device" and the code's error toast stays until dismissed.
- No conflict states: each local drawing is claimed idempotently by its device id and becomes its own document; a name that already exists is kept as is.
- Sign out lives in the avatar's menu under the address. "Signing out…" shows in place, then sign-in with "You are signed out. Your documents stay in your account." and the address kept.
- Foundations → "Controls · Sign-in (ticket 13)": 40 px field states, primary button hover (#3A3631), pressed (#000), disabled and busy, text button states, toast (info, error), account menu, carry-over note, and the new Phosphor Light icons (EnvelopeSimple, ArrowLeft, CheckCircle, SignOut, CloudArrowUp).
