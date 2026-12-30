# 56: The library shows a logo its frames don't draw

**What to build:** The library and its frames agree on whether the logo sits above "Documents".

**Blocked by:** app redesign 40 (the owner's word: drop the logo)

**Status:** ready-for-agent

- [ ] `features/library/components/document-library.tsx` no longer draws the logo; "Documents" stays where 12a (`13460`) draws it
- [ ] On a phone New document and the avatar stay on their own line at the top right, with the title under it, and nothing sits where the logo was
- [ ] No other page loses its logo; matches DESIGN.md Document library rule 1 and Logo in Components

## Notes

Found while comparing every surface in 38. 35 added the logo (20 px at the page's margin, 28 from the top) because its acceptance criteria asked for one and no frame drew it.
