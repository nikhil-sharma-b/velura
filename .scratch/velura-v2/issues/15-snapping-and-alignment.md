# 15: Snapping and alignment

**What to build:** One pure snap resolver (canvas edges and centre lines, content bounds) used by transform, with visual indicators, a toggle and a hold-to-suspend modifier. Align commands move content to canvas or selection bounds at any of six anchors.

**Blocked by:** 13

**Status:** done

- [x] Snap resolver is a pure function with unit tests
- [x] Transform drags snap to canvas edges, centre lines and other content bounds
- [x] Snap indicators shown when engaged
- [x] Snapping toggle command and hold-to-suspend modifier
- [x] Align left/hcenter/right/top/vcenter/bottom against canvas or selection
- [x] Facade tests for alignment results
