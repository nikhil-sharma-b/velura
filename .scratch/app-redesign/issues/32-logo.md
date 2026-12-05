# 32: Logo

**What to build:** A Velura logo that fits the empty-paper foundations, to replace the rainbow pressure-stroke logo.

**Blocked by:** 01

**Status:** done

- [x] Logo options drawn in `design.figcraft` on the "Brand — logo" page
- [x] Chosen mark drawn at app icon, favicon and header sizes, on paper and on ink
- [x] Added to the foundations page
- [x] Headers already drawn (sign-in, shared view) use it

## Design decisions

- Page "Brand — logo": candidates (A Pressure V, B Seal, C Full stop), A in use (construction, app icons light and dark at 160/64/32/16, lockups), A in the shared view header.
- Chosen: A, the Pressure V. The V was painted in Velura (ticket 34): one stroke that lands round, presses through the turn and lifts off higher than it landed.
- The pen stroke is the V of the wordmark: a vermilion V, then "elura" in ink (paper on dark), so there is only one V. Vermilion as a graphic: 3.5:1 on paper, 4.3:1 on ink.
- Lockup: V at 80% of the type size, landing on the cap height, its turn on the baseline; "elura" in Inter Medium −1%, starting 5% of the type size past the stroke at mid x-height. 20 px in page headers, and never smaller. The V alone is the app icon.
- The painted stroke is thickened 28 px each side (at 690 px tall) so the V leads the word; icons at 32–48 px use +36 and the 16 px favicon +48. Weights compared in "Logo weights" on the "Brand — logo" page.
- SVGs for code: `.scratch/app-redesign/assets/velura-logo.svg` (the whole logo, outlined), `velura-mark.svg` and `velura-mark-small.svg` (the V alone).
- Foundations → "Logo (Brand — logo page)". Sign-in (13): the logo is the last word of the title "Sign in to Velura" at 32 px, with no logo top-left. Shared view (14): logo in the header. Code changes are in app redesign code 01.
