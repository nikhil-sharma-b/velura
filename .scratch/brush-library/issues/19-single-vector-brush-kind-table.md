# 19: A single vector brush kind table

**What to build:** 16 gathered each vector brush kind into tables, but there are three: `KIND_FIELDS` (parsing, `engine/brush/vector-brush.ts`), `ART_OUTLINES` (`engine/doc/vector-brush.ts`) and `KINDS` (editor, `vector-brush-library.tsx`), plus the `VectorBrush` union and `ArtBrushKind`/`ART_KINDS`. Adding a kind still touches all of them. Fold the engine side into one kind table (parser + outlines), derive `ArtBrushKind` and `ART_KINDS` from it, and drop the correlated-union casts (`parseVectorBrush`, `describe`, `make*Brush`, `remake`) where a typed helper can.

**Origin:** Code review of 16.

**Blocked by:** 16

**Status:** done

- [x] Engine kind behaviour (parse, outlines) lives in one table; `ArtBrushKind` is derived from it
- [x] The editor's `KINDS` is the only other per-kind entry a new kind needs
- [x] The `as` casts added in 16 are gone or confined to one typed helper
- [x] Existing vector brush unit and browser specs pass unchanged
