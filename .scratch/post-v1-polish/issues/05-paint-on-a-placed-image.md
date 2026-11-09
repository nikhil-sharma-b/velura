# 05: Turn a placed image into a layer you can paint on

**What to build:** An artist who wants to draw or erase directly on a photo they placed converts it in one action, and from then on the layer behaves like any layer they drew themselves.

A placed image currently refuses the pen, and the studio says so in a toast. That refusal is right by default — the pixels are the picture, and a stray mark on a reference is rarely what was meant — but it is currently a wall with no door. Someone who genuinely wants to paint over a photo, or rub a corner of it out, has no way through except starting again on a new layer. The conversion is the door: the artist says once, in the open, that this picture is now theirs to mark, and the layer stops being special.

The refusal toast is where most people will meet this, so the toast should offer the conversion rather than only naming it. The layer panel needs the same action for someone who decides before they pick up the brush.

Two things the conversion has to be honest about. It is destructive: once converted, erasing takes the picture's pixels away, and undo recovers them only while the session lasts. A layer mask is the non-destructive answer to the same wish — masks already take paint on an image layer, and hiding part of a photo through its mask can be undone at any time, including after a reload. The wording that offers the conversion should leave the artist knowing the mask exists, without turning the toast into a lecture. The conversion is also one-way as far as the artist is concerned: afterwards the layer accepts paint like any other, including by accident, and that is the trade being made.

The choice has to survive a save and a reload, in local documents and in synced ones.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] A placed image layer offers a conversion from the layer panel, named in the artwork's own terms rather than the implementation's
- [x] The refusal toast offers the same conversion as an action, so the artist can act where the refusal reached them
- [x] After converting, the brush and the eraser both work on the layer, and no refusal toast appears for it again
- [x] The conversion survives saving and reopening the document, both on this device and through sync
- [x] The conversion is one step of undo, and undoing it makes the layer refuse the pen again
- [x] A converted layer keeps its name, opacity, blend mode, mask, clipping and position in the tree
- [x] Duplicating an unconverted image layer still produces an image layer
- [x] The artist is left aware that a mask hides part of a picture without destroying it
