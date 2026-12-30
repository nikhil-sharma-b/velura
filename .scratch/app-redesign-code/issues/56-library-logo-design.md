# 56: The library shows a logo its frames don't draw

**What to build:** The library and its frames agree on whether the logo sits above "Documents".

**Blocked by:** app redesign 40 (the owner's word: drop the logo)

**Status:** done: branch `app-redesign-code/library-logo-design`

- [x] `features/library/components/document-library.tsx` no longer draws the logo; "Documents" stays where 12a (`13460`) draws it
- [x] On a phone New document and the avatar stay on their own line at the top right, with the title under it, and nothing sits where the logo was
- [x] No other page loses its logo; matches DESIGN.md Document library rule 1 and Logo in Components

## Notes

Found while comparing every surface in 38. 35 added the logo (20 px at the page's margin, 28 from the top) because its acceptance criteria asked for one and no frame drew it.

Decided while building it:

- On a phone the buttons and the title stay where 53 put them (20 and 72 from the top). That leaves the drawn 12 between them, so the title is not moved up to 64.
- Compared with 12a and 12p, light and dark; the header is where the frames draw it. Sign-in, the shared view and the error pages keep the logo.
