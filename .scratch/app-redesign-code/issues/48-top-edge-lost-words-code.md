# 48: What the top edge no longer says

**What to build:** A place in the redesign for three things the old top bar said in words and the drawn one leaves out.

**Blocked by:** app redesign 40 (design), 39 (document card)

**Status:** done: branch `app-redesign-code/top-edge-lost-words`

- [x] Signed out, "On this device only" and a Sign in button follow the document name whenever the top edge shows, then the pin (40k, 40l, 38c, 38e)
- [x] Sign in opens the sign-in page, and the painting comes along as it does from the documents icon today
- [x] While drying is paused, the Drying paused pill sits after the pin, in the same place with the top edge shown or hidden (40m, 40n), and signed out too (40o). Zen hides it. A click resumes drying; tooltip "Resume drying"
- [x] The pill follows the painting's paper, takes the keyboard focus in the top edge's order, and nothing on the edge moves when it appears
- [x] Matches 40k–40o, 38c and 38e, light and dark; DESIGN.md Edge reveal rules 10, 13 and 14, and Drying paused pill in Components

## Notes

Found while building 39, which follows 38c and 38d.

Decided while building it:

- The top edge now fades in two parts, not as a whole, so the pill can stay in the same row and keep its place and its turn under Tab. It is after the pin, before undo.
- The painting on its way open says "On this device only" with Sign in too, so nothing moves when it opens.
- No frame has a tool's bar beside the pill or, signed out, at 1280. The bar stands under the top edge there, as it already does in a narrow window: whenever the pill would reach it (measured, as it follows the title), and signed out under 1440 wide. The title is never cut shorter for the pill.
- The documents icon keeps its way to sign in and its tooltip from 39.
- A loading spinner, signed out, comes after the pill, so its going moves nothing.
- While an earlier version is on the canvas the engine takes no change, so the pill is held back (disabled look) until Back to now.
- Older specs that had the pin next to the name, the top edge fading as a whole, or a signed-out bar at y=28 at 1280 were brought up to date.
