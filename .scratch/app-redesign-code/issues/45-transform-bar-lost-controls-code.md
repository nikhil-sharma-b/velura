# 45: What the transform bar no longer offers

**What to build:** A place in the redesign for what the old transform bar could do and the drawn one has no control for.

**Blocked by:** app redesign 40 (design), 28 (selection and transform bar)

**Status:** done: branch `app-redesign-code/transform-bar-lost-controls`

- [x] X and Y come before W, H and the angle: the box's top-left corner on the canvas in pixels, typed, set by Enter or a click away, dropped by Esc (40f)
- [x] Rotate 90° sits before the flips and turns the box a quarter clockwise about its pivot in one press (40e)
- [x] The ⇧ tip is no longer in the transform bar. The key hint pill under the bar says ⇧ Free proportions while a corner is held (7c) and ⇧ Step by 15° while the circle is (7d), and goes when it is let go
- [x] The bar is as drawn in 7c, 7d, 23b, 23i, 23j, 40e and 40f, light and dark, and still 636 wide; DESIGN.md Selection & transform rules 5, 6, 10 and 15, and Key hint pill in Components
- [x] The pill is one component that 46 uses too, if that one comes later

## Notes

Found while building 28, which follows the frames.

- X and Y are the top left corner of the upright box round the box, which is what moves already snap by. Upright or quarter turned, that is the corner seen. 7d still reads X 860, Y 590 at 15°, taken as the frame's placeholder numbers.
- A number tabbed to and not typed in hands Enter and Esc to the bar (apply, cancel). Typed in, Enter sets it and Esc drops it, and the field keeps the keyboard. A clicked one gives the keyboard back to the box, with no ring (40f).
- A press on the box while a number is being typed sets the number before the drag begins.
- The pill is `KeyHintPill` (`features/studio/components/key-hint-pill.tsx`), which takes a list of key and action pairs for 46. It is 8 under the bar with 18 px keycaps, as the frames draw; DESIGN.md said 6.
- No pill for an edge handle or a move, as no key changes those.
