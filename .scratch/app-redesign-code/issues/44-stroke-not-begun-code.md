# 44: "The stroke has not begun." when zooming right after a stroke

**What to build:** A stroke can be followed at once by a zoom key without an error in the console.

**Blocked by:** nothing

**Status:** ready-for-agent

- [ ] Pressing − (zoom out) straight after the pen lifts no longer throws "The stroke has not begun." (`engine/geom/path.ts`)
- [ ] The stroke that was just painted, and one begun during the zoom, are both kept whole
- [ ] A browser test does this and fails on any page error

## Notes

Found while building 06, which doesn't touch the engine: 4 runs of 4 with the zoom keys, none without them. The browser suite logged the same message on the base branch while 26 was built. Nothing looked wrong on the canvas, but that was not studied.
