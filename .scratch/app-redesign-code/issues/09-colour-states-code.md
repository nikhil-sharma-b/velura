# 09: Colour picker states code changes from the design

**What to build:** The code changes app redesign 21's design needs, and the palette … menu from 05 that 21's focus states rely on.

**Blocked by:** app redesign 21 (design), 25 (colour picker)

**Status:** ready-for-agent

- [ ] Each palette's trash button becomes the … menu from app redesign 05 (5c): Rename and Delete palette…, tooltip Palette options
- [ ] Keyboard focus shows the foundations ring (2 px vermilion, 2 px gap) outside the wheel thumb, lightness thumb, hex field, swatches, palette name, New palette, Add current colour and the palette menu; on the wheel and lightness thumbs the gap is paper-raised with a 1 px paper-raised halo outside the ring
- [ ] The wheel thumb shows a tooltip on keyboard focus, "Hue ← →" with "Saturation ↑ ↓", 8 px right of the picker at the thumb's height
- [ ] Icon buttons (New palette, Add current colour, palette menu) show their tooltips on keyboard focus as on hover: New palette, Add current colour, Palette options
- [ ] Swatches in a row are one Tab stop, with arrow keys moving between them; a focused palette swatch shows its remove badge, ⌫ or Delete removes the colour, and the badge leaves the tab order; its tooltip is "Remove from <palette>" with ⌫
- [ ] While palettes load (`loaded` false): placeholders in the shape of the last read, remembered in this browser: as many placeholder swatches under Recent as it held, and per palette a name bar (10 high, radius 5, in the 24 px name row) over as many placeholder swatches as it held, all hairline, still (a first visit: one row of 8 and one palette of 5), so the picker does not change height when they land; keep the space of the … menus and Add current colour but don't draw them, and disable New palette until they land; fade colours and names in over 120 ms. Recent's empty line waits for the read too
- [ ] A palette change that fails (create, rename, delete, add, remove, reorder) shows a card 8 px right of the picker, top-aligned, 300 wide, in the import report style: Warning icon, a title naming the change ("Couldn't rename Dusk"), what happened, what to do, one button and Dismiss; role="alert"; it replaces the error line at the top of the picker, so nothing in the picker moves
- [ ] Card copy: a connection failure says the change wasn't saved and the palette is as it was, then "Check your connection, then try again." with Try again repeating the same change; a server rule keeps the server's words and adds what to do ("A palette holds at most 256 colours." → "Remove one you no longer use, or start a new palette for this colour." with Start a new palette); signed out → "You've been signed out, so palette changes can't be kept." / "Sign in again, then make the change once more." with Sign in
- [ ] The card stays until dismissed, the change goes through, or the picker closes; a failed rename puts the old name back in the field
