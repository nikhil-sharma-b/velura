# 16: One table per vector brush kind

**What to build:** Adding the `scatter` kind (12) meant editing the same list of kinds in many places: `DrawnVectorBrushKind`, the `includes([...])` check and the `pattern`/`scatter` parse ternaries in `parseVectorBrush`, `vectorBrushObject`'s early return, `brushArtOutlines`' switch, and the `describe` and editor-section ternaries in `vector-brush-library.tsx`. Gather each kind's parser, outline function, summary and editor section in one per-kind table, so a new kind is one entry. Make `VectorBrush` a discriminated union on `kind`, so a scatter brush always has `scatter` and the `kind !== "scatter" || !scatter` double checks go away.

**Origin:** Standards review of 12 (scatter vector brushes).

**Blocked by:** 12

**Status:** done; single table tracked in [19](19-single-vector-brush-kind-table.md)

- [x] Kind-specific behaviour lives in one table; adding a kind touches no switch or ternary elsewhere — finished in [19](19-single-vector-brush-kind-table.md)
- [x] `VectorBrush` is a union on `kind`; saved brushes still parse unchanged
- [x] An exported `ArtBrushKind` (`"pattern" | "scatter"`) replaces the inline unions in `vector-brush-library.tsx` and `canvas-host.tsx`
- [x] A shared `PercentInput` replaces the repeated `Math.round(x * 100)` / `/ 100` number inputs in the profile, calligraphy and scatter sections
- [x] Existing vector brush unit and browser specs pass unchanged
