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
- Chosen: A, the Pressure V. One pen stroke that lands with a round head, swells through the turn and lifts to a hairline, the idea of the old pressure-stroke logo drawn in the new palette.
- The pen stroke is the V of the wordmark: a vermilion V, then "elura" in ink (paper on dark), so there is only one V. Vermilion as a graphic: 3.5:1 on paper, 4.3:1 on ink.
- Lockup: V at 78% of the type size, sitting on the baseline; "elura" in Inter Medium −1%, starting 5% of the type size past the stroke at mid x-height. 20 px in page headers, and never smaller (below that the V reads as a lowercase v). Arms 28 either side of centre on a 100 grid, about the opening of Inter's V. The V alone is the app icon.
- 24 px and under use a heavier cut so the hairline exit survives.
- SVGs for code: `.scratch/app-redesign/assets/velura-logo.svg` (the whole logo, outlined), `velura-mark.svg` and `velura-mark-small.svg` (the V alone).
- Foundations → "Logo (Brand — logo page)". Sign-in (13) and shared view (14) frames swapped to the logo. Code changes are in 33.
