# 47: Brush textures are carried over once

**What to build:** An artist who imported brush textures signed out has each of them once on their account, however often they open the library.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/carried-textures-sent-again`

- [x] A texture that has reached the account is not sent again on the next visit to the library
- [x] A brush held back because it failed still finds its texture on the next try, under the id the account gave it
- [x] A texture that failed stays in this browser and is tried again
- [x] Copies already on an account are left alone, or removed only where no brush names them
- [x] Unit tests cover two visits in a row, and a brush that fails after its texture went up

## Notes

Found while building 41. `migrateLocalBrushes` in `features/studio/lib/brush-migration.ts` sends every texture in `velura.brushes` each time it runs, and it runs on every visit to the library. `keepOnly` in `features/studio/lib/local-brush-store.ts` drops the brushes and stars that moved but never the textures, and `brushes.saveTexture` inserts a new row each time. So an account gains a copy of each local texture per visit.

Done (no frames: nothing anyone sees changes):

- A texture is sent only if the account has none with the same name, size, frame count and texels; otherwise the account's id is used. No mark is kept here and nothing in `convex/` changed. This also covers textures sent before this change, an answer lost on the way back, and another account signing in.
- Once on the account, a texture leaves `velura.brushes`, as a brush does, unless a brush still waiting names it: that one keeps it, to draw with signed out.
- If the account cannot list its textures, none is sent and the brushes naming them wait.
- Copies already on an account are left alone.
