# 15: Document-level paper

**What to build:** The paper is chosen per document from three built-in procedural presets, Hot press, Cold press and Rough, in place of the one built-in paper. Each preset is its own seed, `OCTAVES` and `CONTRAST` for `paperHeights()` in `engine/gpu/paper.ts`; Cold press is today's paper and the default. The choice is an optional `paper` preset id (`"hot-press" | "cold-press" | "rough"`) in `DocumentStructure`, beside `guides`, written only when it is not Cold press, so it needs no Convex schema change and travels with every flush, device and version. A missing or unknown id reads as Cold press on the way in, as `normaliseGuides` checks guides. Changing the paper settles wet paint first, as a layer switch does, then swaps the paper texture; the change is one step that undoes, like a guide. Paper settle has baked into dry pixels is never touched. A document-level picker in the studio shows each paper's name with a small swatch drawn from its heights.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** none (the fluid brushes milestone, [14](14-architecture-document-catches-up.md), is done)

**Status:** done

- [x] `paperHeights()` takes a preset; Cold press gives byte-for-byte today's heights, so existing documents and the built-in fluid brushes ([12](12-built-in-fluid-brushes.md)) are unchanged
- [x] A dried wash with `granulation` up on Rough shows coarser, stronger speckle than the same wash on Hot press
- [x] The paper is saved in `DocumentStructure` only when it is not Cold press; a tree saved before this ticket and one on Cold press compare the same
- [x] A missing or unknown paper id loads as Cold press
- [x] Flush and reload, and a document opened on another device, show the chosen paper; restoring a version restores its paper (the paper is part of the structure every one of those paths restores; save and reload is tested, the others ride the same tree)
- [x] Changing the paper with wet paint present settles it first; the settled pixels equal the last wet frame on the old paper
- [x] Dry paint is unchanged by a paper change; only wet paint laid afterwards and new strokes read the new paper
- [x] Undo and redo of a paper change swap the paper back and forth
- [x] The studio has a document-level paper picker with a swatch for each paper; the new-document dialog is unchanged
- [x] Brush previews in the library and the editor always use Cold press (they are a 2D canvas and read no paper at all, so the document's cannot reach them)
- [x] Only fluid brushes read the paper; other brushes are unchanged
- [x] The architecture document §6.2 records the three presets' parameters and that the paper is a document setting

**What was built:** `PAPERS` and `normalisePaper` in `engine/doc/paper.ts`; `paperHeights(paper)` with a recipe per paper, `writePaper` and `paperSwatch` in `engine/gpu/paper.ts`; `paper` on `PaintDocument` and in `DocumentStructure`; the engine's `setPaper` command and `snapshot.paper`, the renderer's `setPaper`, called from `syncComposition` so every path that restores a tree reaches it; `PaperPicker` in the studio's document bar. The presets' parameters are in the architecture document's paper section.

**Not in this ticket, by decision:** per-paper engine constants (`FLUID_HOLDS`, `RELIEF` and lift-back stay global; a rougher paper gets more effective relief from its contrast); user sliders for the paper; imported paper textures; the paper as a visible canvas texture or as grain for non-fluid brushes; choosing a paper in the new-document dialog.
