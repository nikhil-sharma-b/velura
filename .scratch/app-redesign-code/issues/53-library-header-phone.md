# 53: The library's header is cut off on a phone

**What to build:** At 390 px the account avatar stays on screen.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/library-header-phone`

"Documents", New document and the avatar are wider than a 390 px window, and the avatar runs off the right edge. Seen while building 37; it dates from 35. No frame draws a phone.

- [x] The title, New document and the avatar all fit from 320 px up

## Notes

Decided while building it:

- With Inter the row needs 437 px, so under 440 New document and the avatar go up to the logo's line, at the 28 margin. Title, button and avatar keep their words and sizes (the button is 40 high on a phone, as elsewhere).
- The title starts 8 lower there (72, not 64), keeping the drawn 12 between it and what is above it.
- From 440 up nothing changes; the 1280 and 1440 shots are pixel for pixel as before.
- If 56 drops the logo, the buttons can stay where they are.
