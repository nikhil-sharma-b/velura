# 03: Anything that needs final pixels dries the layer first

**What to build:** Wet paint is only ever on the active layer and only in the session. Everything wet settles before: a flush, a layer switch, export, a filter, a transform, a fill, a stroke by any tool or brush that is not fluid, the tab going hidden, and leaving the canvas. A fluid brush used on a layer mask ignores `fluid` and paints as the brush otherwise is.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [02](02-paint-stays-wet-and-bleeds.md)

**Status:** done

- [x] Each of flush, layer switch, export, filter, transform, fill and a non-fluid stroke settles wet paint first, and then acts on the settled pixels
- [x] A dry brush, a wet brush, the eraser and smudge each land on top of paint that was wet a moment before
- [x] Hiding the tab and leaving the canvas settle wet paint
- [x] A flush made while paint was wet, followed by a reload, shows the dried paint
- [x] After a layer switch the layer left behind holds the settled paint and no wet tiles remain
- [x] A fluid brush on a layer mask paints the mask as a dry brush and allocates no wet tile
- [x] The architecture document's write path and stroke pipeline sections say what forces a settle

**Not in this ticket, by decision:** a tool that works on wet paint, such as blotting ([17](17-blotting-wet-paint.md)); fluid on masks ([16](16-fluid-brushes-on-layer-masks.md)).

**Left as it is, with where it goes:** there is no fill command to dry ahead of; one added later dries by default, since the list kept is of the commands that leave wet paint alone. A forced settle is an undo step of its own beneath the action that forced it ([04](04-undo-redo-and-cancel-while-paint-is-wet.md) owns what undo does with wet strokes). An image export reads the screen, so the export dialog dries ahead of it and the engine's `readPixels` does not.
