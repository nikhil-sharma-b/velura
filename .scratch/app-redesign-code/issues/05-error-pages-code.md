# 05: Error pages code changes from the design

**What to build:** The code changes app redesign 16's design needs.

**Blocked by:** app redesign 16 (design), 01 (the logo), 18 (shared controls)

**Status:** done: branch `app-redesign-code/error-pages`

- [x] Root `app/not-found.tsx` (16a–d): paper ground, the logo, the page-not-found illustration, "There's nothing at this address.", "The link may be mistyped, or the page has moved." and Open Velura (outline, label then ArrowRight) to `/`
- [x] `app/global-error.tsx` (16e–j) with its own `<html>`, `<body>`, styles and fonts: the torn-sheet illustration, "Something went wrong on our side.", "Your paintings are safe. Try again in a moment.", Try again and the Open Velura text button. Try again calls `retry()` and shows a spinner and "Trying…" in the same 128-wide button; `retry()` returns nothing, so count attempts outside the component; if it fails again the page says "Still not working.", "Your paintings are safe. Reload the page, or come back in a few minutes." with Reload page in that slot
- [x] Share page for an unknown or revoked token (`app/s/[token]/not-found.tsx`, 16k–l): the logo, the hanging-frame illustration, "This shared painting isn't available.", "The artist may have stopped sharing it, or the link is incomplete." and Open Velura (40 high on phone); it still answers 404 and isn't indexed
- [x] Document missing or not yours (`DocumentNotFound`, 16m–q): the logo, the document-missing illustration, "This document isn't here.", "It may have been deleted, or it belongs to another account.", "You're signed in as <email>." (a hairline bar 180 × 10 in that line until the address loads, 16q), Back to library (to `/library`) and Use a different account
- [x] `app/(cloud)/d/[documentId]/error.tsx` shows 16m only for the missing-or-not-yours error; any other error opening a document shows "Couldn't open" (code 04)
- [x] Use a different account signs out and opens sign in, and signing in returns to the document (sign in has no return path today)
- [x] The four illustrations come from Foundations → "Controls · Error pages (ticket 16)" as SVG

## Notes

- 04 built 15o as `OpeningScreen`'s `failed` (`features/studio/components/opening-screen.tsx`), for the studio's own failures. `error.tsx` shows it too.
- The four pages share `components/error-page.tsx`; the server error page is `components/server-error.tsx`, behind `app/global-error.tsx`. The illustrations are the Foundations SVG exports with the theme's colours in place of the hex ones.
- Attempts are counted in a module flag that `AppShown` in the root layout clears once the app renders again, so a later failure starts over at "Something went wrong".
- "Missing or not yours" is the `ConvexError` `DOCUMENT_MISSING`. `documents.get` now takes text and normalises it, so a mistyped address reads the same. That needs a Convex push; until then such an address shows "Couldn't open".
- A document that fails to open on a fresh load has no name yet, so 15o reads "Couldn't open this painting."
- Use a different account goes to `/signin?document=<id>` without the old address filled in. It forgets what Sign out in the library forgets.
- A signed-out visitor to a document still goes to plain sign in and ends in the library, as before: only Use a different account was asked to return.
- Only the share page has a phone frame. The other three follow 16l on a phone: logo at 16, 24, 358 text column, 40-high buttons.
