# 03: Recognise a layer by looking at it

**What to build:** Every row in the layer list shows a small live picture of what is on that layer, so a document is navigated by recognising work rather than by remembering which name holds what.

Today each row carries a name and a dot. Past four or five layers the artist is guessing, hiding and showing layers to find the one they mean.

The constraint that makes this interesting is that a thumbnail must cost nothing while painting. Regenerating one per stroke on a document with many layers would trade the responsiveness the tool is built around for a convenience. The work is as much about when thumbnails are produced as about producing them.

**Blocked by:** None (can start immediately)

**Status:** done (87e0aa0, fd623d2, d1a420f, b3bd797, 1203ea9)

- [x] Each layer row shows a thumbnail of that layer's own contents, not of the composited image
- [x] A thumbnail catches up with painting on its own, without the artist doing anything to refresh it
- [x] Frame time while painting is unchanged on a document with many layers, measured against the same document before the change
- [x] Groups, masks, and clipped layers each show something a reader can interpret, decided deliberately rather than falling out of the implementation
- [x] An empty layer and a hidden layer are each distinguishable at a glance from a layer with work on it
