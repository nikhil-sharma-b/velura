# 08: Deleting nodes keeps the shape

**What to build:** Delete / Backspace removes the selected nodes and refits the surrounding curve so it keeps its shape as closely as it can, as Inkscape does: each run of consecutive deleted nodes is replaced by one cubic segment fitted to the removed stretch, with its end directions kept. Ctrl+Delete removes them without refitting (today's behaviour). A path left with fewer than two nodes is removed as an object. Both are palette entries; the hint bar's delete button refits, and shows the Ctrl+Delete alternative in its tooltip. One undo step.

**Blocked by:** 02

**Status:** done

- [x] Refit stays within a set tolerance of the original curve (unit test)
- [x] Runs fitted once; a run wrapping a closed path's start handled
- [x] Ctrl+Delete plain removal
- [x] Path with fewer than two nodes removed, one undo step
