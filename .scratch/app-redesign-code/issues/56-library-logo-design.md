# 56: The library shows a logo its frames don't draw

**What to build:** The library and its frames agree on whether the logo sits above "Documents".

**Blocked by:** a design, or the owner's word to drop the logo

**Status:** needs-design

- [ ] Either the library frames (12a `13460` and the rest of "Library — documents", light and dark) draw the logo, or `features/library/components/document-library.tsx` drops it
- [ ] DESIGN.md says which

## Notes

Found while comparing every surface in 38. 35 added the logo (20 px at the page's margin, 28 from the top) because its acceptance criteria asked for one and no frame drew it.
