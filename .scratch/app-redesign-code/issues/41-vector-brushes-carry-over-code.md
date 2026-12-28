# 41: Vector brushes come along when signing in

**What to build:** An artist who made vector brushes signed out finds them in their account after signing in, in their sets and still starred, as their raster brushes already are.

**Blocked by:** 23 (full brush library)

**Status:** done: branch `app-redesign-code/vector-brushes-carry-over`

- [x] Signing in moves this browser's own vector brushes to the account, each with its name, definition, set and place in the set
- [x] Stars come along: on shipped vector brushes as they are, on own ones under the id the account gives them
- [x] A brush that fails stays in this browser with its set and star, and is tried again next time; one already moved is not moved twice
- [x] The toast that counts moved brushes counts vector ones too
- [x] Drawings that use a moved vector brush look the same afterwards
- [x] Unit tests cover a whole move, a partial failure and a second try, beside those for raster brushes

## Notes

Found while building 23. `features/studio/lib/brush-migration.ts` moves raster brushes, their textures and favourites; nothing has ever read `velura.vector-brushes` on sign-in, so the brushes stay in the browser, out of sight of the signed-in library. `features/library/components/anonymous-migration.tsx` is where the moves are run. The stores have what this needs since 23: `save(name, set, brush)` and `setFavourite` on both.

Decided while building it:

- Nothing in `convex/` changed. The account's functions had what this needs since 23.
- One toast counts both kinds, in the code's words, as the note beside 13w asks ("Palettes and brushes move the same way, with the code's toasts"). No frame draws a brush toast.
- 13s draws the error toast as one 655 wide line. The shared toast stopped at 544 and wrapped it, so it may now be 768 wide. Every long message gets this.
- What the browser keeps is rewritten as each brush arrives, not once at the end, so a tab closed halfway does not move a brush twice. Raster brushes go through the same code and gain this too.
- One move at a time in a browser: the library opened again, or in a second tab, waits for the first move and then reads what is left.
- A brush moved on a second try goes to the end of its set, as raster ones do. On a first try the order in the set is kept, behind whatever the account already had there.
- A stroke holds the whole brush it was drawn with, so a new id changes nothing in a drawing.
- Not closed: if the tab closes after the account has saved a brush and before it answers, that one brush is moved again. Closing it needs a source id on the account's rows, as documents have.
- Found, not fixed: textures are sent again on every visit to the library: 47.
