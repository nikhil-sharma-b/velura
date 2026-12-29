# 57: A stroke made right after picking a wet brush is sometimes lost

**What to build:** A stroke drawn as soon as the library closes is painted and can be undone.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] A stroke made right after picking any of the four wet brushes from the library lands, with its undo step, every time
- [ ] `tests/browser/built-in-wet-brushes.spec.ts` ("… paints with its shipped tip") passes 100 runs in a row

## Notes

Seen while building 53, and present on `studio/app-redesign` without it: 4 of 90 runs failed (`--repeat-each=30`), Dry brush and Oil flat among them. Undo stays disabled for 5 s, and in the one trace looked at the canvas is still blank, so the stroke is gone rather than late. The cause was not studied; the tip and grain are still being fetched at that moment.
