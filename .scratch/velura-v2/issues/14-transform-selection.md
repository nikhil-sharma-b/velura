# 14: Transform selected pixels

**What to build:** With a selection active, transform lifts the selected pixels into a floating buffer, transforms them with the shared session, and resamples once on commit, leaving the vacated area empty.

**Blocked by:** 13, 11

**Status:** done

- [x] Selected pixels lift into floating buffer, respecting feather
- [x] Transform handles operate on selection bounds
- [x] Commit resamples once and merges into layer; cancel restores
- [x] Selection mask follows the transformed pixels
- [x] One undo step; facade golden images
