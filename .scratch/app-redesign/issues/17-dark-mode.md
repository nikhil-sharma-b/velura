# 17: Dark mode pass

**What to build:** A dark version of every designed surface, derived from the same foundations, so painting at night keeps the same calm feel.

**Blocked by:** 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16

**Status:** done

- [x] Dark tokens added to the foundations page
- [x] Dark frames for every surface from tickets 02–16
- [x] Contrast checked in dark (≥4.5:1 text, ≥3:1 icons)
- [x] Paper fade (veil) and brush cursor work over dark art

## Design decisions

- Each surface page from tickets 02–16 has a dark twin right after it, named "<page> (dark)", with the same frames, frame names and positions on a #121110 page. "Studio — variants" (an early exploration with its own E · Sumi dark) and "Brand — logo" (which already has its dark marks) have no twin.
- Foundations → "Dark mode (ticket 17)": every light token has a dark twin. paper #1A1917, paper-raised #24221F, hairline #3A3631, ink #ECE6DA (14.1:1), ink-2 #A8A094 (6.8:1), ink-3 #5E5950 (disabled only, 2.5:1 on paper, 2.3:1 on raised), vermilion unchanged #D9542B (marks 4.4:1, never text), vermilion-ink #EC7A52 (6.3:1), mist as text #8E9BA3. A design turns dark by swapping each token for its twin and keeping its opacity, so ink 6% hover stays ink 6%.
- The primary button and the tooltip invert: ink fill with a paper label. Primary hover #D8D1C4, pressed #C9C1B3. Shadows are black at 2.5× the light opacity, at most 60%. Dialog scrims (paper 70%) use dark paper.
- Art is never recoloured: paintings, layer and document thumbnails, paint swatches (recent, palettes, the bottom-edge colours, fill and outline chips, the sage avatar), the lightness ramp, the eyedropper loupe, paper samples, and strokes and paths on the canvas. A swatch under 1.6:1 against dark paper or paper-raised (ink, for one) gets a 1px inner ring of ink at 24%. A document's paper is art too, so a new blank document (4a) and opening (15l) show it as it is. Couldn't open (15o) has no document, so it is dark.
- On the canvas, everything follows the painting's paper, not the theme. The paper fade (veil), edge icons and title, tooltips and pills on the canvas, selection marks, rulers and the GPU-lost veil use the light rules on light paper and the dark rules on dark paper: whichever ink has more contrast against the paper decides. Cards, sheets, bars, menus and dialogs float above the painting and stay dark. A dark fade over a light painting looked heavy in review. Narrower, eased versions still framed the art in grey, and one light enough not to show dropped vermilion marks under 3:1.
- The dark fade, used on dark paper: dark paper at 96% at the edge, 92% halfway, 0 at the inside end. Over dark art it is close to the ground (ink 14:1).
- The brush cursor doesn't change between themes, because it sits over the art and not the chrome. 17a on "Studio — empty paper (dark)" shows a night painting under the dark veils, with the two-ring cursor at 6, 22 and 96 px: the white 70% ring holds where the ink ring disappears.
- Contrast: every dark page passes the FigCraft contrast check at the accessibility preset, apart from disabled, busy and hidden-layer text, which stays ink-3 as in light. The light design uses ink-3 for placeholders, empty-state lines, shortcut hints and the hex "#", and #8A8378 for tool tips. Both fail on dark raised (ink-3 2.3:1, #8A8378 4.2:1), so the dark frames use ink-2 for them. The sage avatar's letter stays ink, as it is on the sage paint.
- The canvas surround (the light paper ground) is dark paper in dark mode.
- The theme follows the system (prefers-color-scheme), and D toggles it as it does today.
- Tickets 19–29 add frames to the light pages. Each of them now also asks for dark twins of its new frames.
- Light mode has the same low-contrast placeholders and hints (ink-3 2.4:1, #8A8378 3.6:1 on paper-raised). This ticket left light mode as it was.
- Code changes are in app redesign code 06.
