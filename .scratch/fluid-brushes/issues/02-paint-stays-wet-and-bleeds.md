# 02: Paint stays wet and bleeds

**What to build:** Paint laid by a fluid brush stays wet after the pen lifts and moves until it dries. This is the engine's first compute pipeline: one pass over every wet tile per step. Water levels by height difference (the overdamped rule from the prototype, with no cell giving more than a fifth of its water across a face), moves only between damp cells, and evaporates at the brush's `drying`. Suspended pigment rides the water that crosses each face, diffuses between cells that both hold water at the brush's `bleed`, and deposits completely once a cell's water is gone. Colours meeting in the simulation mix as pigments, by a new function beside the existing mix.

The clock is a fixed step, aimed at 120 steps a second, running only while a tile is wet. Wet tiles joined through neighbours form a **body** that shares one drying deadline, pushed by every dab that lands in it; a body settles and frees together when its deadline passes. A **Dry now** command settles everything. The engine facade gains "advance N steps" and "dry now" so tests never sleep.

The bookkeeping shape from the prototype, kept pure of GPU:

```
touch(tileX, tileY)            // a dab reached this tile: allocate it; false when out of slots
refresh(tileX, tileY, until)   // push the deadline of every tile in the same body
expired(step) -> slots         // whole bodies whose deadline has passed
release(slot)
```

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [01](01-a-fluid-stroke-lays-paint-that-dries-at-once.md)

**Status:** done

- [x] After N steps, a second colour laid into a wet wash has spread measurably further than the same stroke laid on dry paper
- [x] Yellow bleeding into wet blue reads green, not grey
- [x] A wash left alone settles into tiles by itself, and the pixels read back equal the last wet frame
- [x] Dry now settles everything at once with no change on screen
- [x] Dried paint under a later wash does not move
- [x] The same strokes and the same step count give the same pixels on every run
- [x] Pan, zoom and rotate work while paint is wet, and no compositor cache is rebuilt by the simulation
- [x] With nothing wet, no step runs and no frame is requested
- [x] Paint crosses a tile border inside a wet body with no seam, and a body settles as a whole
- [x] The architecture document describes the step, the clock and bodies

**Not in this ticket, by decision:** edge darkening ([06](06-washes-dry-with-a-darker-edge.md)); granulation ([07](07-paper-and-granulation.md)); blooms and the neighbour ring ([08](08-water-past-what-the-paper-holds-blooms.md)); selections ([09](09-a-selection-holds-fluid-paint-in.md)); the wet tile limit ([05](05-a-wash-larger-than-the-wet-tile-limit-keeps-painting.md)); undo while wet ([04](04-undo-redo-and-cancel-while-paint-is-wet.md)). Until 04, undo with wet paint present dries first.

**Left as it is, with where it goes:** a stroke cancelled into a wash already wet leaves its paint in it ([04](04-undo-redo-and-cancel-while-paint-is-wet.md) restores the pen-down copy); switching layer does not dry the one left ([03](03-anything-that-needs-final-pixels-dries-the-layer-first.md)); the two millisecond budget is a limit of two steps a frame, not a measured time ([13](13-fluid-brushes-hold-d30.md)); the whole wet surface runs at the `drying` and `bleed` of the brush last put to it ([22](22-each-body-keeps-its-own-brushs-rates.md)). The wet fields are 60 MiB, not the PRD's 48: a batch of dabs is laid into two targets of its own and poured in, so that paint landing on wet paint mixes as pigment.
