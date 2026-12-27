# 09: Colour picker states code changes from the design

**What to build:** The code changes app redesign 21's design needs, and the palette … menu from 05 that 21's focus states rely on.

**Blocked by:** app redesign 21 (design), 25 (colour picker)

**Status:** done: branch `app-redesign-code/colour-states`

- [x] Each palette's trash button becomes the … menu from app redesign 05 (5c): Rename and Delete palette…, tooltip Palette options
- [x] Keyboard focus shows the foundations ring (2 px vermilion, 2 px gap) outside the wheel thumb, lightness thumb, hex field, swatches, palette name, New palette, Add current colour and the palette menu; on the wheel and lightness thumbs the gap is paper-raised with a 1 px paper-raised halo outside the ring
- [x] The wheel thumb shows a tooltip on keyboard focus, "Hue ← →" with "Saturation ↑ ↓", 8 px right of the picker at the thumb's height
- [x] Icon buttons (New palette, Add current colour, palette menu) show their tooltips on keyboard focus as on hover: New palette, Add current colour, Palette options
- [x] Swatches in a row are one Tab stop, with arrow keys moving between them; a focused palette swatch shows its remove badge, ⌫ or Delete removes the colour, and the badge leaves the tab order; its tooltip is "Remove from <palette>" with ⌫
- [x] While palettes load (`loaded` false): placeholders in the shape of the last read, remembered in this browser: as many placeholder swatches under Recent as it held, and per palette a name bar (10 high, radius 5, in the 24 px name row) over as many placeholder swatches as it held, all hairline, still (a first visit: one row of 8 and one palette of 5), so the picker does not change height when they land; keep the space of the … menus and Add current colour but don't draw them, and disable New palette until they land; fade colours and names in over 120 ms. Recent's empty line waits for the read too
- [x] A palette change that fails (create, rename, delete, add, remove, reorder) shows a card 8 px right of the picker, top-aligned, 300 wide, in the import report style: Warning icon, a title naming the change ("Couldn't rename Dusk"), what happened, what to do, one button and Dismiss; role="alert"; it replaces the error line at the top of the picker, so nothing in the picker moves
- [x] Card copy: a connection failure says the change wasn't saved and the palette is as it was, then "Check your connection, then try again." with Try again repeating the same change; a server rule keeps the server's words and adds what to do ("A palette holds at most 256 colours." → "Remove one you no longer use, or start a new palette for this colour." with Start a new palette); signed out → "You've been signed out, so palette changes can't be kept." / "Sign in again, then make the change once more." with Sign in
- [x] The card stays until dismissed, the change goes through, or the picker closes; a failed rename puts the old name back in the field

## Notes

- Decided where the frames draw nothing: without a connection a change is refused at once (Convex would hold it and send it later, so Try again could make it twice), while one already on its way when the connection drops still lands; Delete palette… asks first, as deleting a brush does; where the window has no room beside the picker the card lies over its side, 8 px from the window's; a change that fails after the picker has closed is an error toast; "That palette does not exist." is followed by "It was deleted in another tab or on another device." with only Dismiss; where the last read held none, one hairline bar stands in the empty line's own height; while Try again is at work the card stays and its button is busy, and another failure is read out again.
- The card also goes when the same kind of change to the same palette goes through later, or that palette is deleted. A colour is taken out or moved by its hex as well as its place, which the server checks (`hex` on `removeColorAt` and `reorder`, optional so an open tab from before still works), so neither Try again nor a second change made before the first is saved can touch another.
- Any error the server does not explain gets the connection copy with Try again.
- Start a new palette starts it from the colour that did not fit.
- ↑ and ↓ stay put where there is no row to go to; a shorter row below is entered at its end.
- A name field left as it was opened renames nothing, even if another rename landed meanwhile.
- Recent's placeholders stop at 8, the one row Recent shows since 25, though 12 are kept.
- ⌫ held down, or pressed again before the first is saved, removes one colour. The next colour has the focus then, or the one before, or Add current colour.
- Tab goes hex, eyedropper, wheel, as they stand on screen. Design 21's note has the eyedropper before the hex.
- Dragging colours to another place in their row still works, and a drag that fails has a card too.
- The signed-out card is rarely seen: the studio goes to /signin as soon as it learns of it.
- What is stored for palettes and recent colours is unchanged. The remembered shape is a new key, `velura.palette-shape`, kept only for palettes read from an account.
- Escape within a few milliseconds of a tooltip starting to open under a mouse is taken by the tooltip (`components/ui/tooltip.tsx`), so whatever is under it needs a second press. It was there before this ticket and only the browser tests are quick enough to meet it; the one that did uses the keyboard.
