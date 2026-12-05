# 01: Logo code changes

**What to build:** Put app redesign 32's logo into the app.

**Blocked by:** app redesign 32 (design)

**Status:** ready-for-agent

- [ ] Header logo from `.scratch/app-redesign/assets/velura-logo.svg` (vermilion V, "elura" in ink, paper on dark), with the accessible name "Velura", replacing `/velura-logo-pressure-stroke.png` in `components/layout/topbar.tsx`
- [ ] Sign-in title: "Sign in to" then the logo at the title size (32 px), one heading whose accessible name is "Sign in to Velura"; no logo top-left on the sign-in page (`features/library/components/sign-in-panel.tsx`, frames 13a–13p and 13w)
- [ ] Favicon and app icons from the V alone (`velura-mark-small.svg`) on a paper-raised tile, with a dark variant
- [ ] Old rainbow logo PNGs in `public/` and `public/test-assets/` removed once nothing uses them
