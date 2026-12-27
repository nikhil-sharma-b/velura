# 41: Vector brushes come along when signing in

**What to build:** An artist who made vector brushes signed out finds them in their account after signing in, in their sets and still starred, as their raster brushes already are.

**Blocked by:** 23 (full brush library)

**Status:** ready-for-agent

- [ ] Signing in moves this browser's own vector brushes to the account, each with its name, definition, set and place in the set
- [ ] Stars come along: on shipped vector brushes as they are, on own ones under the id the account gives them
- [ ] A brush that fails stays in this browser with its set and star, and is tried again next time; one already moved is not moved twice
- [ ] The toast that counts moved brushes counts vector ones too
- [ ] Drawings that use a moved vector brush look the same afterwards
- [ ] Unit tests cover a whole move, a partial failure and a second try, beside those for raster brushes

## Notes

Found while building 23. `features/studio/lib/brush-migration.ts` moves raster brushes, their textures and favourites; nothing has ever read `velura.vector-brushes` on sign-in, so the brushes stay in the browser, out of sight of the signed-in library. `features/library/components/anonymous-migration.tsx` is where the moves are run. The stores have what this needs since 23: `save(name, set, brush)` and `setFavourite` on both.
