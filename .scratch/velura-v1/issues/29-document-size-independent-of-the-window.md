# 29: Document size independent of the window

**What to build:** A piece is a fixed number of pixels — the artist chooses them when the document is made, and they stay whatever happens to the browser window. Today the document is tiled at the size of the canvas backing store, so resizing the window re-tiles the artwork and clears the undo history, and the piece can never be larger or smaller than the window it is being viewed in.

This replaces the "document is the viewport" assumption established in ticket 02 and carried since. It is the reason fit-to-window from ticket 13 has nothing to fit: the view transform is in place and correct, but the document and the viewport are always the same size, so an overview is always the same as one-to-one. It is also what ticket 15 needs before an artist can create a document at a chosen size.

**Blocked by:** 13

**Status:** ready-for-agent

- [ ] A document has its own pixel size, chosen at creation, up to the maximum canvas size
- [ ] Resizing the window or changing device pixel ratio changes what is visible and nothing else — no re-tiling, no lost history, no altered pixels
- [ ] Layer surfaces, masks, the stroke buffer and the compositor caches are sized by the document rather than by the swap chain
- [ ] Fit to window shows the whole of a document larger than the window, and enlarges one smaller than it
- [ ] Painting is correct where the document extends past the window, at any pan, zoom, rotation and flip
- [ ] Export is at document resolution, whatever size the window happened to be
- [ ] A document at the maximum canvas size is allocated within the device's texture limits, or refused with a clear explanation rather than silently scaled
- [ ] All tests from tickets 02 through 13 still pass against the new model
