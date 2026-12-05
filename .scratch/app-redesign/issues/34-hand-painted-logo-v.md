# 34: Hand-painted logo V

**What to build:** Replace the generated V in the logo with one painted in Velura with a stylus, following the generated shape.

**Blocked by:** 32

**Status:** done

- [x] Paint the V in Velura on the "Logo V" vector layer of `.scratch/app-redesign/assets/velura-logo-v-guide.velura` (3200×1400; guide image, cap-height and baseline guides, vermilion set), with the Brush pen vector brush at about 110 px
- [x] Export SVG with paint layers left out and hand it over
- [x] Swap the painted V into every logo in `design.figcraft` (sign-in, shared view, foundations, "Brand — logo") and re-export `velura-logo.svg`, `velura-mark.svg` and `velura-mark-small.svg`
- [x] Check it at 20 px and as the 16 px favicon

## Notes

- The guide is the frame "Guide · paint the V (3200×1400)" on the "Brand — logo" page, exported as `velura-v-guide.png`. The .velura was built with the engine itself (test harness: placeImage, addVectorLayer, addGuide, exportDocument) and checked by importing it back.
- The stroke: land with a round, light touch; press hardest just past the turn; lift off to a hairline, finishing a little higher than it started.

## Result

- Painted stroke: `.scratch/app-redesign/assets/my-storke.svg` (the Logo V layer; a stray dot off the canvas and two empty paths were dropped).
- Smoothed (centripetal Catmull-Rom) and thickened with Clipper2 round offsets: +12 px each side for the logo and large icons, +20 for 32–48 px icons, +32 for the 16 px favicon. As painted it was lighter than Inter Medium beside it.
- Swapped into 42 logos and 13 marks across sign-in, shared view, foundations and "Brand — logo"; `velura-logo.svg`, `velura-mark.svg` (+12) and `velura-mark-small.svg` (+32) re-exported.
