# 01: Logo code changes

**What to build:** Put app redesign 32's logo into the app.

**Blocked by:** app redesign 32 (design)

**Status:** done: branch `app-redesign-code/logo`

- [x] Header logo from `.scratch/app-redesign/assets/velura-logo.svg` (vermilion V, "elura" in ink, paper on dark), with the accessible name "Velura", replacing `/velura-logo-pressure-stroke.png` in `components/layout/topbar.tsx`
- [x] Sign-in title: "Sign in to" then the logo at the title size (32 px), one heading whose accessible name is "Sign in to Velura"; no logo top-left on the sign-in page (`features/library/components/sign-in-panel.tsx`, frames 13a–13p and 13w)
- [x] Favicon and app icons from the V alone (`velura-mark-small.svg`) on a paper-raised tile, with a dark variant
- [x] Old rainbow logo PNGs in `public/` and `public/test-assets/` removed once nothing uses them

## Notes

- `components/logo.tsx` is the logo. It is set in the type around it: the font size sizes it and it sits on the text's baseline, so 35 and 03 give it 20 px in their headers.
- Nothing renders `topbar.tsx` today, so its logo shows nowhere until a page takes the header. The sign-in title is the one place the logo is seen.
- The sign-in title takes `ink` itself: in dark it was still the old white, next to a paper "elura".
- Tab icons are `public/icon-light.svg` and `public/icon-dark.svg`, picked by `media` in `app/layout.tsx`; `app/favicon.ico` (16, 32, 48, light) is for browsers that take neither. The tiles are the "App icon" frames on "Brand — logo": paper-raised with a 1 px hairline, or ink.
- The 180 px Apple icon uses `velura-mark.svg`, not the small cut, as DESIGN.md keeps the heavier cuts for 48 px and under. It fills its square, as the home screen rounds it, and is light only, as is the `.ico`: neither can carry a dark variant.
- `public/test-assets/` is ignored by git, so its old logos were never in the repo; copies may still be on a machine.
- The sign-in test needs `NEXT_PUBLIC_CONVEX_URL` and skips without it, as in CI.
