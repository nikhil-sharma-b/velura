# 47: Brush textures are carried over once

**What to build:** An artist who imported brush textures signed out has each of them once on their account, however often they open the library.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] A texture that has reached the account is not sent again on the next visit to the library
- [ ] A brush held back because it failed still finds its texture on the next try, under the id the account gave it
- [ ] A texture that failed stays in this browser and is tried again
- [ ] Copies already on an account are left alone, or removed only where no brush names them
- [ ] Unit tests cover two visits in a row, and a brush that fails after its texture went up

## Notes

Found while building 41. `migrateLocalBrushes` in `features/studio/lib/brush-migration.ts` sends every texture in `velura.brushes` each time it runs, and it runs on every visit to the library. `keepOnly` in `features/studio/lib/local-brush-store.ts` drops the brushes and stars that moved but never the textures, and `brushes.saveTexture` inserts a new row each time. So an account gains a copy of each local texture per visit.
