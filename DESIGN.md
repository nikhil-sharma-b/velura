# DESIGN.md — Velura

The design system for the redesigned app, written from the finished frames in `design.figcraft`. When this file and a frame disagree, the frame wins; fix this file.

**Direction: empty paper.** The painting owns the screen. Rice paper and sumi ink, one vermilion accent, tools that appear only when asked. Every surface is built from the tokens below.

## Where the frames live

Open `design.figcraft` in FigCraft and pick the page by name; FigCraft has no per-page URL, so the page name and id are the link (ids work with FigCraft tools and scripts). Each surface page has a dark twin right after it with the same frame names and positions, on a #121110 page background. Frames are 1440×900; a 1280 frame exists only where layout changes. Frame names start with an id (`2c`, `11g`, `15o`) that tickets and notes cite.

| Ticket | Page                              | Page id | Dark twin · id                                   | What is on it                                                                                                         |
| ------ | --------------------------------- | ------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| 01     | Foundations                       | 1587    | —                                                | Every token, control and motion rule                                                                                  |
| 01     | Icons                             | 1137    | —                                                | Final Phosphor Light set; brush-drawn set archived                                                                    |
| 02     | Studio — empty paper              | 1049    | Studio — empty paper (dark) · 19592              | Edge reveal, pin, zoom, sync, signed out, drying paused, Zen, brush dot and card, brush cursor, document card, eraser |
| 03     | Studio — brushes                  | 2025    | Studio — brushes (dark) · 20322                  | Current brush, quick picker, raster and vector library                                                                |
| 04     | Studio — brush editor             | 2811    | Studio — brush editor (dark) · 21097             | Brush editor sheet, for raster and vector brushes                                                                     |
| 05     | Studio — colour                   | 4099    | Studio — colour (dark) · 22330                   | Colour picker, eyedropper, recent, palettes                                                                           |
| 06     | Studio — layers                   | 5023    | Studio — layers (dark) · 23244                   | Layer sheet                                                                                                           |
| 07     | Studio — selection & transform    | 6447    | Studio — selection & transform (dark) · 24676    | Selection bar, transform, rulers, guides, straight-edge                                                               |
| 08     | Studio — vector                   | 7480    | Studio — vector (dark) · 25680                   | Vector tools, pen, node tool, style panel                                                                             |
| 09     | Studio — filters                  | 8703    | Studio — filters (dark) · 26405                  | Filter card                                                                                                           |
| 10     | Studio — commands & settings      | 9800    | Studio — commands & settings (dark) · 27415      | Command palette, settings, shortcuts                                                                                  |
| 11     | Studio — export, share & versions | 11559   | Studio — export, share & versions (dark) · 28611 | Export/share card, version history                                                                                    |
| 12     | Library — documents               | 13402   | Library — documents (dark) · 30333               | Document library, new document, storage                                                                               |
| 13     | Account — sign in                 | 14957   | Account — sign in (dark) · 31480                 | Sign-in, account menu, carry-over                                                                                     |
| 14     | Share — view                      | 15905   | Share — view (dark) · 32127                      | Public shared view                                                                                                    |
| 15     | Studio — system states            | 17380   | Studio — system states (dark) · 32452            | Unsupported browser, GPU lost, opening, offline/sync                                                                  |
| 16     | Errors — pages                    | 19144   | Errors — pages (dark) · 33860                    | 404, server error, share unavailable, document missing                                                                |
| 32/34  | Brand — logo                      | 16612   | —                                                | Logo construction and exports                                                                                         |

Not handoff: "Page 1", "Story", "Mood board - redesign" and "Studio — variants" (an early exploration). Tickets 19–29 added the remaining states to these pages.

## Tokens

### Colour

| Token             | Light   | Dark                                    | Use · contrast on paper (light / dark)                |
| ----------------- | ------- | --------------------------------------- | ----------------------------------------------------- |
| `paper`           | #F4F0E8 | #1A1917                                 | Ground, canvas surround                               |
| `paper-raised`    | #FBF9F4 | #24221F                                 | Dialogs, popovers, bars                               |
| `hairline`        | #DED7C9 | #3A3631                                 | Dividers and outlines only                            |
| `ink`             | #1E1C19 | #ECE6DA                                 | Text, icons · 15.0:1 / 14.1:1                         |
| `ink-2`           | #6B655C | #A8A094                                 | Secondary text · 5.1:1 / 6.8:1                        |
| `ink-3`           | #A39C90 | #5E5950                                 | Disabled on paper · 2.4:1 / 2.5:1 (2.3:1 dark raised) |
| `vermilion`       | #D9542B | #D9542B                                 | Accent marks, pin on · 3.5:1 / 4.4:1 · **never text** |
| `vermilion-ink`   | #B8431F | #EC7A52                                 | Accent text, errors · 4.8:1 / 6.3:1                   |
| `sage`            | #9AA38E | unchanged                               | Swatch, success mark · decorative                     |
| `stone`           | #B8AE9C | unchanged                               | Swatch · decorative                                   |
| `mist`            | #5E6B73 | unchanged (as text: `mist-ink` #8E9BA3) | Swatch · 4.8:1                                        |
| `primary-hover`   | #3A3631 | #D8D1C4                                 | Primary button fill, hover                            |
| `primary-pressed` | #000000 | #C9C1B3                                 | Primary button fill, pressed                          |

- Overlays are a token at an opacity: hover ink 6%, pressed ink 10%, active row ink 6%, active tool disc ink 8%, drop-inside target vermilion 10%, text selection vermilion 20%, modal scrim paper 70%, blocking veil paper 85%.
- Dark mode swaps each token for its twin and **keeps the opacity**.
- Menu shortcuts and contextual bar hints use `ink-2` in both themes. Tooltip hints use the `ink-3` that suits the pill: #A39C90 on the dark pill, #5E5950 on the light pill (dark mode, over chrome). In dark mode, placeholders, empty-state lines and the hex "#" use `ink-2`.
- Shadows: dialog shadow in light; in dark, black at 2.5× the light opacity, at most 60%.

### Type

Inter, two weights only (Regular 400, Medium 500).

| Role         | Spec                | Used for                                   |
| ------------ | ------------------- | ------------------------------------------ |
| Page title   | 32 / Medium / −1%   | Page and wall-label titles                 |
| Dialog title | 20 / Medium         | Dialogs                                    |
| Body         | 15 / Regular / 150% | Running text                               |
| Label        | 13 / Regular        | Document title, layer names, settings rows |
| Meta         | 12 / Regular        | Tooltips, hex values, zoom %               |

- Numbers use tabular figures (sizes, zoom, opacity).
- Key symbols (⌘ ⇧ ⌥ ⌫ ↵ and the arrows) are Inter's own, set as text, never drawn as icons.
- No uppercase labels, no eyebrows.

### Spacing

- 4-point scale: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64.
- Screen-edge inset 28. Icon rhythm 48 (24 icon + 24 gap). Pin sits 16 from the first icon.

### Radii

- 2 shared painting · 6 inputs and outline buttons · 8 top-bar icon chips · 10 swatch chips and document cards · 12 dialogs, popovers, toasts · full for tooltips, swatches, thumbnails, pills.

### Motion — quiet fades, nothing bounces

- Ease: `cubic-bezier(0.3, 0.2, 0.2, 1)` for everything that appears. It starts gently: a quicker start has half of a fade there in one frame, which reads as a flash.
- Edge reveal: 400ms dwell, then the paper fades in over 280ms while it spreads from the edge, from 60% of its reach to all of it over 420ms. The tools follow 40ms behind, with the same fade and an 8px slide from the edge that settles over 420ms. Hide: 220ms, back the way they came. When a stroke starts: a 100ms fade in place.
- Tooltip: 400ms delay, 120ms fade; moving between icons swaps instantly.
- Popovers, menus and panels: 200ms fade and an 8px slide from the control or the edge they open from; close: 140ms fade, 4px back that way. Dialogs do the same, rising from below. What a panel lies over fades out in 100ms as it comes, and back in as it goes.
- Picked: the fill behind the one picked (tools, a bar's icons, tabs, segmented controls) glides from the last one to the next in 220ms, and a label changes colour as the fill passes its middle. With nothing picked before, it is there at once.
- Toast: fades in 200ms, stays 4s (errors stay until dismissed). Duplicated card thumbnail fades in 200ms.
- Pressed: an icon goes to 88% of its size in 80ms and comes back in 200ms, and so does a swatch; a button with words goes to 98%. One that opens a menu or a popover holds still, as they are placed by it.
- Layer rows: 220ms to a new place, a new row fading in where it lies and one that goes fading out where it lay. One let go of goes there from under the hand, over the others.
- Reduced motion: fades only, no slides, glides or give; delays stay.

## Icons

- Phosphor **Light**, 24px on a 24 grid; 16px for pins and inline marks; 12px only inside a 16px thumbnail badge (layer kind, ticket 22).
- Colour `ink`; disabled `ink-3`.
- Custom icons only where Phosphor has none, drawn to the same rules: 256 viewBox, stroke 12, round caps and joins. Smudge (`SmudgeA2` on the Icons page) is the first.
- Hit target 40×40 even when the icon is 24.
- Every icon-only control has a tooltip with name and shortcut.
- Final set: Icons page → "Final icon set · Phosphor Light 24px" (PaintBrush, Eraser, Lasso, ArrowsOutCardinal, Eyedropper, PaintBucket, Stack, ArrowCounterClockwise, ArrowClockwise, Export, SquaresFour, Plus, CloudCheck, smudge, pin off/on). Added by later surfaces: DotsThree, UserCircle, HardDrives, X, Warning, ArrowsClockwise, EnvelopeSimple, ArrowLeft, ArrowRight, CheckCircle, SignOut, CloudArrowUp, CloudSlash, CloudWarning, Copy, Drop, ArrowArcRight, AlignLeft, AlignCenterHorizontal, AlignRight, AlignTop, AlignCenterVertical, AlignBottom.
- "(archived) Brush-drawn icons" and the exploration board are not to be used.

### Illustrations

- ink-2 strokes 1.5 with round ends, paper-raised sheets, hairline fills, hairline shadow offset 5, dashes 5/5 for what is missing or leads nowhere. Vermilion only for an accent mark. Pictures only, never clickable.
- Set: empty library, failed to load, unsupported browser, page not found, server error, share link unavailable, document missing.

## Components

Drawn on Foundations ("Velura · Foundations" and the "Controls · …" frames).

The **Velura controls** collection in FigCraft supplies the following overrides to the general overlay rules. See Foundations → Shared controls · Interaction tokens. Dark pages inherit Dark mode. Keep paint samples independent of these variables.

| Control token          | Light   | Dark    |
| ---------------------- | ------- | ------- |
| `choice/track`         | #E8E4DB | #35312D |
| `choice/selected`      | #1E1C19 | #ECE6DA |
| `choice/on-selected`   | #FBF9F4 | #24221F |
| `choice/idle`          | #6B655C | #C4BCB0 |
| `brush/current`        | #E8E4DB | #45403A |
| `brush/hover`          | #EFEBE3 | #38342F |
| `brush/preview`        | #DED7C9 | #696358 |
| `brush/preview-active` | #8C857A | #B3ADA0 |
| `picker/rim`           | #FBF9F4 | #FBF9F4 |
| `picker/hover`         | #1E1C19 | #ECE6DA |
| `picker/keyline`       | #6B655C | #A8A094 |
| `focus/ring`           | #D9542B | #D9542B |

- **Tabs and segmented controls** use an opaque track, selected fill with on-selected text, and idle labels for the remaining choices, which take ink 4% on hover and 8% pressed. A mixed value leaves all choices idle.
- **Segmented control with pictures** (Line ends and Corners in the style panel, 8c; Caps in the brush sheet, 39a): 58 high, segments 54, a 56 × 24 picture 4 above the word. The picture is the result at a 12 px outline, filled in the label's colour, with the path as a 1 px line and its ends or corner as 5 px rings in the segment's own fill. The path is the same in all three, so butt (stops at the end) and square (runs half a width past it) can be told apart. Shape style, which takes the shape's own Line ends, shows the round and square ends ghosted at 40% and 25%.
- **Warning icons** use a 0.45 px reinforcing stroke matching the icon fill. Centre the 16 px icon on the first line of a multiline heading.
- **Tooltip:** render above edge veils and blur. Use ink at 90%, pill, 12px label plus shortcut in ink-3; 8px from the control; never covers the canvas point under the pen, and takes no press from what it lies over. Dark: inverts over cards, sheets, bars, menus and dialogs (ink 90%, paper label, ink-3 #5E5950 hint); mostly over the painting, it follows the painting's paper.
- **Key hint:** a keycap (ink 6%, hairline, radius 4, the key in ink-2) with its word beside it in ink-2 12; the word is the action (Save, Cancel, Add), never run together with the key. Two sizes:
  - Palette footer: 20 high, key 12, word 6 apart, hints 16 apart.
  - Small, everywhere else: 16 high, key 10, padding 4 (a single key is about square), word 4 apart, hints 12 apart. Used while renaming (12c, 38o), in the tips of the selection and vector bars, in the key recorder and the key search (10g, 26f, 26g) and in the Zen pill (5), where it is paper at 10% and its words are 6 apart. Key 10 is only for keys in this keycap; Meta 12 stays the smallest text. Name the action, not a sentence: ↵ Save, not "Enter saves".
- **Key hint pill:** the Zen pill (ink 90%, radius 14, padding 6 × 12, small keycaps, here 18 high) under the selection, transform or vector bar, 8 px below it and centred, its hints 12 apart and each word 6 from its key. It names the keys that change what the pointer is on or what is being dragged (7c, 7d, 8d, 40h, 40i), goes when that ends, and never takes a press.
- **Drying paused pill:** 28 high, radius 14, paper-raised with a hairline, Drop 16 and "Drying paused" in label 12 ink; hover ink 6%, pressed 10%, focus ring, tooltip "Resume drying". It follows the painting's paper (40m–40o).
- **Pin:** 16px. Outline ink at 60% = off; filled vermilion = on. Tooltip "Pin tools" / "Unpin tools".
- **Active tool:** 36px ink disc at 8% behind the icon.
- **Focus ring:** 2px vermilion ring with a 2px gap in the colour of the surface under it (over the painting, the painting's paper), keyboard only, never clipped. A row that runs edge to edge in its sheet takes the ring 2px inside the row (radius 8) instead.
- **Paper fade (veil):** paper 96% at the edge, thinning to 0 on an eased curve (from 5% of the way in: 91, 78.6, 62.6, 45.6, 30, 17.2, 8, 2.6, 0.4, 0% at even steps), so no line shows where it starts or ends. It reaches 360px in from the left edge, 340 from the right, 240 from the top and 260 from the bottom, and ignores the pointer. Dark fade (on dark paper only): the same curve, held at 96% for the first 15%. An unpinned edge hides once the pointer is 220, 200, 120 or 140px in (left, right, top, bottom), short of the end of the fade.
- **Top-bar icon control:** 36×36 chip, radius 8; hover ink 6%, pressed ink 10%, focus ring; disabled icon ink-3.
- **Primary button:** ink fill, paper-raised label; hover `primary-hover`, pressed `primary-pressed`; busy keeps its width with spinner and "…ing…" label (a button too narrow for the label shows the spinner alone); disabled: hairline fill, label ink-3, and a tooltip says why. Inverts in dark.
- **Outline button:** hairline, radius 6, 32 high (40 on phone); hover ink 6%, pressed 10%, focus ring; disabled: label ink-3, no hover fill, and a tooltip says why.
- **Text button:** ink-2 label turning ink on hover; hover ink 6%, pressed 10%.
- **Destructive button:** vermilion-ink fill, paper-raised label; hover lays ink 6% over the fill, pressed 10%, as on every other control. No frame draws its hover.
- **Field:** paper-raised (paper when it sits on a paper-raised card or dialog), hairline, radius 6 (40 high on sign-in); error swaps the hairline for vermilion-ink; the help line and error share one fixed slot.
- **Slider:** knob travels inside the rail ends; a vermilion dot beside a setting marks a change from saved/default. The value is a field with no box until hovered; a click selects the number, Enter or a click away sets it, Esc drops it.
- **Settings row:** label 13 ink and hint 12 ink-2 on the left, the control on the right (a switch, or a segmented control for two or three choices), hairline under; it applies at once. Before its value has loaded a switch is an ink 6% pill with no knob.
- **Brush dot and brush card:** see behaviour rule 12; card holds Size, Opacity (Strength for smudge), Smoothing, then what the tool in hand needs and "Edit brush…" (see "Document card, brush card and eraser").
- **Document card (studio):** 320 wide, paper-raised, radius 12, dialog shadow, 8 under the document name; name, paper, board, drying, new artwork, backups. Not the library's card below.
- **Board dial:** 64px round, paper fill, hairline; an ink hand points which way is down, a short line at the foot is the paper's bottom edge. Flat: hand ink-3, takes no input.
- **Pressure curve:** a hairline grid of four, ink line 1.5px, points 10px paper-raised with an ink line; the focused point has the focus ring.
- **Menu and confirm dialog:** as the layer menu and "Delete Sky?" on Foundations (a confirm's title is Inter Medium 15, not the 20 of other dialogs); modal dialogs sit on a paper veil (paper 70%). Destructive confirms say "You can undo it afterwards." where true. A disabled item keeps its place: label ink-3, the reason in ink-2 at the row's end (in place of › or a key); hover or focus shows a tooltip, what is wrong · what to do.
- **Document card (library):** 4:3 thumbnail, radius 10, hairline inside edge; DotsThree on hover.
- **Storage meter:** 120px; turns vermilion at 90%, vermilion-ink when full.
- **Toast:** paper-raised, radius 12, dialog shadow, 28 above the bottom edge, centred. A click on an error dismisses it, and so does Esc when nothing else has a use for the key. A toast with actions puts its outline buttons under the message and stays 12s.
- **Brush cursor:** inner ring ink 1px, outer ring white 70% 1px, 6px minimum, centre dot over 60px; same in both themes.
- **Selection cursor:** ink crosshair 16px with a paper 70% halo; a held mode adds a 13px ink badge beside it (cursor art, not a type role): + add (⇧), − subtract (⌥), × intersect (⇧⌥). Same in both themes.
- **Outline being drawn:** the selection outline; the line that would close it is a 2/4 ink dash at 60%. Polygon points (and vector polygon corners) are 6px paper squares; the first point grows to a 12px vermilion ring (2px) when the pointer is on it.
- **Mixed value:** when selected things differ, a field reads "Mixed" in ink-2, a swatch is paper-raised with an ink 24% ring and an 8px ink-2 dash, a slider has no thumb, a segmented choice has nothing picked. A change sets them all.
- **Fill or outline off:** the switch is off and the swatch keeps its colour at 35%; settings that need the paint dim to 35% and stay in place.
- **Logo:** vermilion painted V then "elura" in Inter Medium −1%, ink (paper on dark). 20px in page headers, never smaller, top-left at the screen inset. The library and the studio have none, as their frames draw none. The V alone is the app icon; 48px and under use heavier cuts.
- **Loading placeholders:** hairline blocks and bars at the final size (e.g. 180 × 10), so nothing moves when content arrives.

## Global rules

- **No layout shift.** Opening, closing or changing state never moves the canvas or neighbouring controls. Busy labels change inside fixed widths; reserved slots stay reserved. One exception: the filter card grows upward from its fixed bottom edge for "Preview stopped" (25d), since it is rare and nothing outside the card moves.
- **Every state drawn:** default, hover, focus, active, disabled, empty, loading, error where they apply. Disabled is shown, never hidden.
- **Dark mode:** follows `prefers-color-scheme`; D toggles it. Art is never recoloured (paintings, thumbnails, paint swatches, lightness ramp, loupe, paper samples, canvas strokes and paths). In the picker, recent and palette colours under 1.6:1 against dark paper-raised get a 1 px inner ring in `picker/keyline`. Keep the actual paint colour unchanged.
- **On the canvas, follow the painting's paper, not the theme:** the veil, edge icons and title, canvas tooltips and pills (a card's or menu's tooltip too, when it sits mostly over the painting), selection marks, rulers and the GPU-lost veil use whichever rules (light or dark) give more contrast against the paper. Cards, sheets, bars, menus and dialogs float above and follow the theme. A dark fade over a light painting never happens.
- **Contrast:** text ≥ 4.5:1, icons ≥ 3:1; only disabled, busy and hidden-layer text may use ink-3.

## Edge reveal and pin behaviour

From "Note · Edge reveal behaviour" on Studio — empty paper (frames 1–5, 2a–2e, 4a).

1. Never mid-stroke. While the pen or mouse button is down, edge tools stay hidden, even if the stroke reaches the edge.
2. Reveal on purpose. Tools fade in only when the pen hovers or the mouse rests in a ~24px edge strip for ~400ms with nothing pressed. Each edge reveals on its own (frames 2, 2a, 2c, 2d). A finger does it by resting in the strip for as long, which leaves no mark. A stroke that ends in the strip has to leave it first.
3. Draw through it. Only the icons are hit targets; the paper veil ignores the pointer. Starting a stroke anywhere else paints on the canvas and hides the tools at once, all but a pinned edge.
4. No layout shift. Tools float over the canvas and never move or resize it.
5. Manual control. ` (backtick) shows or hides every edge, pinned ones too, which stay away until it is pressed again; panning the canvas away from an edge works as usual. Tab is left alone: it moves keyboard focus, and focusing a control reveals its edge.
6. Pin per edge. Every revealed edge shows its pin. Outline ink pin = off (edge auto-hides); filled vermilion pin = on (edge stays visible). Clicking toggles; tooltip reads “Pin tools” / “Unpin tools”. Also in Settings as “Keep tools visible”, for keyboard, touch and motor needs.
7. Active tool. A soft ink disc (8%) sits behind the active tool icon.
8. Zoom. Bottom edge, right: zoom % (click to type a value) and fit-to-screen. Pinch, Ctrl/⌘+scroll and the existing zoom keys work everywhere.
9. Sync. Icon after the document title: saved, saving, offline, failed. Work that has not gone yet, with nothing wrong, is the saving icon at rest: "Saved on this device". A failed sync keeps the top edge revealed until it is seen: until the pointer or the keyboard is at the icon. It is not shown again for the same failure until a sync lands or the artist retries. One that fails mid-stroke waits for the stroke to end. Work kept while offline syncs by itself once back.
10. Zen. F (existing keybind) hides everything, including pinned edges and the Drying paused pill; a hint pill shows for 2s. Esc or F returns; Esc goes first to an open dialog or a tool in the middle of something. Edge reveal stays off in Zen; `still shows everything for a moment, until the next stroke or` again.
11. Brush cursor. Two-ring outline of the true brush size (see states sheet), in place of the pointer, for the brush, the eraser, smudge and the vector brush. The centre dot is ink with a white edge, so it reads on any art too. A Blot brush with nothing wet to disturb keeps its crossed dot in the middle of the ring.
12. Brush dot. Bottom edge, centred: pin, current brush, swatches, brush dot; no sliders on the edge. The dot's inner disc shows size and opacity. Drag sideways on it to resize (the canvas cursor follows, drawn in the middle of the canvas while the pointer is on the dot); [ and ] still work. With a vector tool in hand all three set the outline width. Tooltip "Brush settings". Click opens the brush card above it (frame 2e): Size, Opacity (Strength for smudge) and Smoothing, then what the tool in hand needs and "Edit brush…". It closes when a stroke starts or on Esc.
13. Signed out (40k, 40l, 40o). In place of the sync icon the bar says "On this device only" (ink-2, 12) and has a Sign in button (28 high, label 13 Medium; hover ink 6%, pressed 10%, focus ring), then the pin. Both show whenever the top edge does. Sign in opens the sign-in page, and this painting comes along.
14. Drying paused (40m–40o). While Pause drying is on, the Drying paused pill sits after the pin, in the same place whether the top edge is shown or hidden; only Zen hides it. A click resumes drying. A tool's bar that the pill would run into stands under the top edge until there is room; signed out, so does every tool's bar under 1440 wide, where it would run into the words.

Related: the layer sheet follows the right edge's pin (pinned stays open, unpinned closes when the pen returns to the canvas); Settings → "Keep tools visible" has one switch per edge, and the switch and that edge's pin are the same setting. Rulers move the top and left edges in by 24.

## Surface behaviour notes

Each is the behaviour note on that surface's page, condensed to the rules code must follow. Read the frames for layout.

### Document card, brush card and eraser (38)

From the note of the same name on Studio — empty paper (frames 38a–38l, 38o, 38p).

1. Document card (38a–38d, 38o, 38p). The document name in the top bar is a button: hover ink 6%, pressed 10%, focus ring, tooltip "Name, paper, board and drying". The card closes on Esc, a click on the canvas or a stroke, and grows downward only.
2. Name (38o, 38p) is the first row of the card, a field as in New document. A click selects the whole name; opening the card doesn’t, so shortcuts keep working. While typing, the label line shows ↵ Save and Esc Cancel, each key in a small keycap (16 high). Enter or clicking away saves; Esc puts the old name back and the card stays open. A blank name becomes “Untitled”. The name in the top bar changes once it is saved, so the bar doesn’t move while you type. If it can’t be saved the label line says so, what you typed stays in the field and the painting keeps its old name. Signed out, the name stays on this device with the painting.
3. Paper: Hot press, Cold press, Rough, with real grain. ← → move and choose. A change is one undo step and dries wet paint first.
4. Board: steepness (Flat to 100%) and the dial. Drag the dial, or ← → by 15° and ⇧ by 1°. A change is one undo step, and wet paint runs the new way at once.
5. Drying: Pause drying is a switch ("Wet paint stays workable until you dry it"); Dry now dries at once. While it is paused, the pill by the name says so with the card closed (40m–40o). With nothing wet, Dry now is disabled: "Nothing is wet · paint with a fluid brush first" (38c).
6. Import a Velura backup… picks a file, then asks before it replaces the painting, because undo can't bring the painting back (38f). A file that can't be read says so under the row and changes nothing (38g).
7. New artwork… is in the card signed in or out. Signed in it opens the New document dialog (12i), and this painting stays in the library. Signed out there is no library, so it asks first (38e, the code's words; Keep artwork has focus), then clears this canvas and sets the name back to Untitled. Signed out nothing syncs, so in place of the sync icon the bar says On this device only, with Sign in, then the pin (40k).
8. Brush card. Wet brush (38h): Brush load (Clean or Dirty), Clean brush ("Undo leaves the brush load as it is"), Clean after each stroke, Sample. Smudge (38i): Strength in place of Opacity, and Sample. Sample hides while painting a mask. Vector brush (38j): Start and End taper, 0–50%; disabled for a pressure brush ("Pressure shapes the ends of this brush"). The card grows upward from its fixed bottom edge.
9. Edit brush… is the last row and opens the brush editor, closing the card. It opens for a raster brush and for the vector brush (39a–39p). For the eraser and any other vector tool ("Vector tool") it stays, disabled, with the reason at the row's end, and an open editor steps aside while one of them is in hand.
10. Eraser. With the eraser in hand the bottom edge shows its tip; clicking it offers Solid and Pressure (38k). On a vector layer the card adds Erases: Pixels · Shapes (38l), and pressing E again swaps them.
11. Keys and palette only, no button: Zoom in, Zoom out, Rotate left, Rotate right, Flip canvas horizontally, Reset view, Move selection outline (⇧V). They are rare or already have a gesture; zoom % and fit to screen stay on the bottom edge.
12. The pen's pressure curve and tilt are in Settings → Pen (Commands & settings, rule 16).
13. Same at 1280, so there are no 1280 frames. Foundations → "Controls · Leftover studio controls (ticket 38)" has every state.

### Brushes (03)

- Current brush sits on the bottom edge (3a), bare on the paper; while its picker is open it has a 64 × 28 pill, radius 14, ink 8% (3b). Hover ink 6%, pressed 10%. The quick picker (3b) shows stroke previews. It opens on the current brush's set and is one height for every set. Picking takes up the tool that draws with the brush, unless shapes are selected, and closes it; so do Esc (after ending a search) and a stroke. On a vector layer it lists vector brushes. The full library (3c raster, 3d vector) has sets (Favourites, Built-in, Imported, own sets, New set…), search, and card menus differing for built-in (3f) and own brushes (3g). No-results search: 3e.
- Loading (19a–c): use `brush/preview` for placeholder strokes and `brush/preview-active` on current and hovered cards and rows. Fade in the preview in the same box over 120 ms. Built-in names show at once, loading counts and own sets are hairline bars. Nothing moves when they land.
- Import (19d–i): the report is a card at the bottom of the sets column. Importing: Import icon is the spinner and disabled ("Wait for this import to finish"). Done: "Imported N brushes", each with what carried over; the first new brush is chosen. Failed: "Couldn't import <file>", the reader's reason, what to do, Choose other files…. Partly: "N imported, M failed" (brushes in, files out) with Came in / Didn't come in.
- Focus (19j–o): the foundations ring outside cards, set rows, Raster/Vector, search, menu items, picker rows. Disabled (19p): Move to set… with "No other set" when the brush's set is your only one.
- Import failures (35a–c) leave the brush list unchanged. List every rejected file and reason when all fail, show “Those files could not be imported.” on an exception, and use 19h’s recovery advice for “A .kpp must be a PNG.”
- Every full library with import shows the Krita watercolour option below New set… in both themes (35d–h). Disable it during import and keep its value. Only Krita presets use it. Keep long reports scrollable below the option. New set… expands inline and explains why Add set is disabled for blank or built-in names. Search spans every set, so dim and disable set rows until it clears.
- Foundations → "Controls · Brush library (ticket 19)": placeholder stroke on a card and a picker row, import report (busy, done, failed, partly imported), disabled menu item with its reason.

### Brush editor (04)

1. A sheet on the right edge, 360 wide, inset 28. It sits over the painting: the canvas never moves and the bottom edge stays live. Same size at 1280, so there is no separate 1280 frame.
2. The preview redraws on every change with the brush's own engine. It sits above the tabs so every control is in view of it.
3. Six tabs in two rows of three (Shape, Scatter, Colour, Grain, Rendering, Dynamics), so no name is cut. A vector brush has three in one row (rule 16).
4. A vermilion dot beside a setting means it differs from the saved brush. Centre Edited and Built-in beside the name at 15 px Regular in ink-2. Allow 12 px extra space between the Dynamics axis labels and Range.
5. Save overwrites your own brushes. A built-in brush only offers Save as new. Reset goes back to the saved brush. All three are disabled until something changes.
6. Settings that don't apply are shown disabled, never hidden (grain sliders with no paper, Hardness on a textured tip, Thrown with no scatter amount), so the panel doesn't jump.
7. A problem with a control (import failed) is said in that control's label line, in vermilion ink, so nothing below moves. Import… is an item in the Tip and Paper lists, which leaves the label line free for it. Frame selection is the last row of Shape, disabled for a tip with one frame.
8. Mappings: one open at a time, the rest fold to a row with a curve thumbnail. On the curve: drag a point, click the line to add one, Delete removes the focused point, arrow keys nudge it, ten times as far with Shift.
9. Slider knobs travel inside the rail ends, so a knob at 0% or 100% is never cut off.
10. Escape closes the editor. Tooltips: Close brush editor (Esc), Reset to saved, Remove mapping.
11. Scatter (20a, 20b): Scatter amount, Dabs per step, Thrown; an old distance-style scatter mapping gets a card at the top with Convert to an amount. Colour (20c): three jitter sliders, each with a fixed 24 px slot under it holding "Vary <target> per dab" or "<input> → <target> under Dynamics", so adding a mapping moves nothing.
12. Rendering (20o–20r, 4d): one Paint switch, Dry · Wet · Fluid · Blot, with a one-line summary. Dry: dabs within a stroke, opacity, flow. Wet: pickup, flow (colour laid), and the Blender line at flow 0. Fluid: water, drying, bleed, edge, granulation, opacity, flow. Blot: water taken, pigment taken, opacity, flow. When the body outgrows the sheet it scrolls under fixed preview, tabs and footer, with a 32 px fade at its foot.
13. Reading an imported tip or paper (20l, 20m): the select shows the spinner and "Reading <file>…" and takes no choice until it lands; the brush and preview keep the old texture meanwhile. Opening on a brush whose textures aren't read (20n): ticket 19's placeholder stroke in the preview, fading to the drawn stroke in 120 ms.
14. Hover and focus (20d–20k): tabs hover ink 4%, pressed 8%, focus on the selected tab; outline buttons and icon buttons ink 6% / 10%; Save #3A3631 / #000000; selects hover ink 6%. Icon-button tooltips show on keyboard focus too. Foundations → "Controls · Brush editor (ticket 20)" has every state.
15. Opening: Edit brush…, the last row of the brush card (2e, 38h–38j), opens the editor and closes the card. There is no edge button for it, and no Edit in the library's menus (3f, 3g).
16. Vector brush (39a–39p): the same sheet, preview, header and footer, with three tabs. Width (39a): Pressure controls width, Pressure curve, Velocity thinning, Minimum width, Start and End taper, Caps (with pictures: Shape style, Round, Flat). Texture (39b): Smoothing, Tremor, Wiggle, Paper grain, Grain at a light touch or taper, Lighter at a light touch or taper. The third is named after the brush: Nib, Pattern or Scatter.
17. Nib (39c, 39d): the switch turns a plain brush into a calligraphy brush and back; Nib angle, Nib edge and Fixation are disabled while it is off. Nib edge is the nib's minimum width, so with a nib on, Minimum width under Width is disabled.
18. Pattern (39e–39i, 39o): Fit and Corners, each with a one-line summary, Spine axis, then each shape with its picture and its role: Tile, Start cap or End cap. The axis can run along a shape that is an open line; only those are listed, and that shape then reads "Axis", disabled. A choice that would leave no tile is refused in the label line, "Shapes · One shape has to stay the tile.", and the shape keeps its role (39g). A built-in pattern keeps no shapes, so its axis and caps are fixed, and a line says so.
19. Scatter (39k): Spacing, Size, Size jitter, Rotation jitter, Offset jitter, Align to path. Spacing (10–5000%) and Size (5–1000%) move by ratio along the slider, and so does Pressure curve (0.25–4, 1 in the middle); Offset jitter (0–1000%) moves by the square, finer near 0.
20. What does not reach a vector brush is disabled, with one line at the top of the tab saying why (39j, 39p). A pattern or scatter brush draws its own shapes, so only Pressure controls width, Velocity thinning, Smoothing and Paper grain reach it. With pressure off, Pressure curve, Velocity thinning and Minimum width are disabled (39m).
21. Shapes already drawn keep the vector brush they were drawn with, while it is edited and after it is saved; to change them, select them and apply the brush again. New strokes use the edited brush at once, as with a raster brush.
22. A new brush made from selected shapes (39n) opens in the sheet as "New", with Save alone, and is saved as "Pattern brush" or "Scatter brush". A brush's name is changed only by Rename in the library. Foundations → "Controls · Vector brush sheet and lost controls (tickets 39, 40)" has the new states.

### Colour (05)

1. Click the current swatch on the bottom edge and the picker opens in place, above the swatches, 16 above the edge. Nothing on the edge moves. Escape or a press on the canvas closes it; the press still paints. It and the brush card give way to each other, and Escape closes it before the brush editor's sheet.
2. Wheel: hue round the rim, saturation out from the centre, drawn at the lightness below (as the code does). Lightness is a ramp through the current hue. Both knobs stay inside their track.
3. Hex: the colour applies as soon as the text is one. Until then the field says Not a colour inside itself, so nothing moves; on leaving it, the field goes back to the last good colour.
4. Eyedropper button arms one pick. The picker hides while it is armed and is back after the pick, Escape or a click on the current swatch. Holding ⌥ still works anywhere and leaves the picker open. Its tooltip says Eyedropper · Hold ⌥.
5. Over the art the loupe shows the sampled colour on top and the current colour below, with the hex pill centred 8 px below the lens in both states. On pick both halves take the new colour for a moment and the bottom-edge swatch updates. A mouse picks on press; a pen or finger aims with the loupe and picks on lift. A second finger moves the view and picks nothing. By the bottom of the window the hex goes above the lens.
6. Recent: the last colours painted with, newest first, one row of 8. A colour chosen in the picker is not in it until it is painted with.
7. Palettes: + makes a new palette from the current colour and opens its name for typing (the rename state in 5c). The dashed + adds the current colour. Centre the Inter + glyph with 3 px bottom padding, including Add shortcut. Hovering a swatch shows a concentric 30 px ring in `picker/hover` around the 24 px swatch and a remove badge, 16 px with a 6 px ×, which takes a press only where it is drawn. Swatches sit 8 px apart, so the dashed + has a 32 px target rather than 40. The … menu holds Rename and Delete palette…, which asks first, as deleting a brush does.
   With more palettes than fit the window, only their list scrolls; the hex, wheel, lightness and Recent stay in view.
8. Empty: Recent and Palettes each say one line about how they fill.
9. The picker is the same size at 1280, so there is no separate 1280 frame.
10. Keyboard focus (21a–21i): the foundations ring on every control; wheel and lightness thumbs have a 2 px `picker/rim` stroke. On focus the gap is paper-raised with a 1 px halo so it reads over any hue. Tab goes eyedropper, hex, wheel, lightness, Recent, New palette, then each palette's name, …, swatches and Add. The wheel thumb's tooltip names its keys (Hue ← →, Saturation ↑ ↓). Swatches in a row are one Tab stop with arrow keys between them, up and down a row of 8 at a time; a focused palette swatch shows its remove badge and ⌫ or Delete removes it. The next colour then has the focus. Icon buttons show their tooltips on focus too.
11. Loading (21j): placeholders in the shape of the last read (swatches under Recent, a name bar and swatches per palette), so the picker is its final height before they land. Where the last read held none, a hairline bar (10 high, radius 5) stands in the empty line's own height. New palette waits until they land.
12. Save failed (21k–21p): a card beside the picker, top-aligned, says which change failed, what happened and what to do. Bold palette names, including both names after a failed rename. Offer recovery with Try again (or Start a new palette, or Sign in). The picker shows the palettes as saved and nothing in it moves. Without a connection a change is refused at once rather than queued. While Try again is at work its button is busy and the card stays. A palette deleted elsewhere offers only Dismiss. Where the window has no room beside the picker, the card lies over its side, 8 from the window's. A change that fails after the picker has closed is an error toast. Foundations → "Controls · Colour (ticket 21)" has every state.

### Layers (06)

1. Collapsed, the right edge shows round thumbnails; the stack icon (tooltip Show layers) opens the sheet. The sheet replaces the thumbnails in the same place: 320 wide, inset 28, over the painting. The canvas never moves.
2. The sheet follows the right edge's pin: pinned, it stays open; unpinned, it closes when the pen goes back to the canvas. The caret closes it.
3. A row: thumbnail, name, blend and opacity, then lock and visibility. The lock shows on hover or when the layer is locked; its space is always kept so the eye never moves.
4. Active row has an ink 6% fill. The row whose menu is open has a 1 px ink-2 outline, radius 8, 2 px inside the row (9f, 22j, 25a–c); it takes no fill unless it is also the active row. Hidden rows fade to ink-3 with the eye crossed out. Rows hidden by their group say so in their tooltip (as the code does).
5. Groups have a caret and a folder tile; children indent 16. A clipped layer shows the elbow arrow in the lead column. A mask shows its own thumbnail beside the layer's.
6. Drag: the row lifts with a shadow, its slot stays at 35%, and a vermilion line marks where it lands. Over the middle of a group row, the group itself highlights instead: drop inside.
7. Double-click a name to rename in place; Enter keeps it, Escape cancels.
8. Blend and opacity under the list apply to the active layer, or to the group that is selected (rule 16). The blend list is grouped like the engine's modes: Normal, darken, lighten, contrast, difference, colour.
9. Footer: Add layer, Add vector layer, Group, Place an image, Add mask, Duplicate, Delete, each with a tooltip. Delete and Clear always confirm, with the code's wording: You can undo it afterwards.
10. Same size at 1280, so there is no separate 1280 frame.
11. Keyboard focus (22a–22e): the foundations ring; a row's ring sits 2 px inside the row. The list is one Tab stop (↑ ↓ rows, → ← open and close a group, Enter makes active, F2 renames), then the row's lock and eye, whose tooltips show on focus; the lock shows while focused.
12. Drop inside (22f): over the middle of a group row, a vermilion 10% fill, a 1 px vermilion line and "Drop to move inside"; no drop line. A closed group opens after 600 ms.
13. Thumbnails (22g, 22h): a hairline tile until each is drawn, names at once; a layer with nothing on it is a dashed ink-2 outline.
14. Kinds (22i–22k): a 16 px badge on the thumbnail, PenNib for vector, Image for a placed photo; the meta line starts with Vector or Photo. A photo's Move, scale or rotate and Paint on it live in the row menu, where Filters is disabled with "Image" (22j). A stroke on the photo brings a toast with Add mask and Paint on it; it stays 12 s.
15. Painting a mask (22l, 40d): a 2 px vermilion ring on the mask thumbnail, "Painting mask" in the meta line, the footer's mask button on. The words fit beside two thumbnails inside a group. Foundations → "Controls · Layers (ticket 22)" has every state.
16. Group (40a): a click on a group's row selects it. Blend and opacity under the list are then the group's, and its meta line gives them ("Multiply · 80%") in place of "Group · 2 layers" once they differ from Normal · 100%. A group takes no paint: strokes still go to the layer that was active, whose thumbnail has the vermilion ring and whose meta line reads "Painting here". A click on any layer selects that layer.
17. Mask (40b, 40c): the row menu of a layer with a mask holds Paint mask, Disable mask and Remove mask. Off, the mask's thumbnail is at 35% with an ink-2 line across it, the layer shows whole, the item reads Enable mask, and Paint mask is disabled ("Mask is off"). Disabling and removing are each one undo step.

### Selection & transform (07)

1. Picking a selection tool shows one bar at the top centre: the five tools (M, ⇧M, L, ⇧L, W), the four modes, then that tool's options. The bar is a fixed 636 wide so switching tools never moves a button.
2. Modes: Replace, Add (hold ⇧), Subtract (hold ⌥), Intersect (hold ⇧⌥), as in the engine. While a modifier is held, the cursor carries a +, − or × badge (Selection cursor) and the mode button lights.
3. The outline is a 1 px paper line under 4/4 ink dashes, so it reads on light paper and on dark ink alike.
4. Magic wand adds Tolerance and Sample (Active layer or All layers) in place of nothing: the tools never move.
5. Transform uses the same bar: X, Y, W, H and angle, Rotate 90°, flip horizontally, flip vertically, snapping (⌘;), Cancel (Esc), Apply (Enter). Handles are 8 px paper squares with an ink line; rotate is the circle above the top edge; the pivot sits at the centre.
6. Snapping: a handle that lands on a guide or the canvas edge turns vermilion. Rotating shows the angle beside the cursor; ⇧ steps by 15°. While a handle is held the key hint pill names the key that changes the drag: ⇧ Free proportions on a corner (7c), ⇧ Step by 15° on the circle (7d).
7. Rulers (⇧R) are 24 px paper bands on the top and left; when they're on, the top and left edges move in by 24 so nothing hides. Drag from a ruler to make a guide: dashed while dragging, with its position; solid once placed. Guides are vermilion, 2 px on hover. Show or hide guides with ⌘'.
8. The straight-edge is a translucent paper ruler on the canvas: drag the middle to move it, the end circles to turn it, with the angle shown. A stroke that starts near it is held to its edge.
9. Same at 1280, so there is no separate 1280 frame.
10. Keyboard focus (23a, 23b): the foundations ring round the bar control, inside the bar. Tab reaches the tools, the modes, then each option; ← → move within tools and within modes, Enter or Space picks; tooltips show on focus. The transform bar tabs through X, Y, W, H, angle, Rotate 90°, flip, snapping, Cancel and Apply; Enter applies and Esc cancels from anywhere in it; in a number that has been typed in, they set it or drop it instead (rule 15).
11. Drawing (23c, 23d): the lasso shows a dashed line back to its start and closes on letting go. The polygonal lasso's first point rings vermilion under the pointer; a click there or a double-click closes, Esc cancels.
12. Subtract and intersect (23e, 23f): one outline for the result; the crosshair carries − or × while ⌥ or ⇧⌥ is held, and the mode button lights.
13. No selection (23g, 23h): the bar's Feather field stays, dimmed, tooltip "Feather selection · Needs a selection"; the palette lists Deselect, Invert selection, Copy selection to new layer and Feather selection after the commands that can run, in ink-3, with "Needs a selection". The feather card is 9d and 9g.
14. Placed photos and vector objects (23i, 23j) transform with the same box, handles and bar as painted pixels. Foundations → "Controls · Selection (ticket 23)" has every state.
15. Place and quarter turn (40e, 40f): X and Y are the box's top-left corner on the canvas, in pixels. Each number is a field with no box until hovered: a click selects it, Enter or a click away sets it, Esc drops it. A clicked field has no focus ring. A turned box reads the corner of the upright box round it. Rotate 90° (ArrowArcRight) turns the box a quarter clockwise about its pivot in one press.

### Vector (08)

1. On a vector layer the same fixed 636 bar holds the vector tools: Object selection (V), Rectangle (U), Ellipse, Line, Polygon, Pen (P), Node (N), Vector brush. Tooltips give name and key.
2. Shape tools: a dashed box follows the drag with the shape drawn live inside, and a size pill by the cursor. Fill, outline and width in the bar set the next shape.
3. Pen: placed nodes are paper squares; the current node is ink; dragging pulls a handle; a dashed line runs to the cursor. Hovering the first node closes the path.
4. Style panel opens under the Fill or Outline chip for the selected objects: Fill and Outline each with a colour and an on/off switch, one Opacity, Line ends (Butt, Round, Square) and Corners (Miter, Round, Bevel) as in the code, each a segmented control with pictures (Components), Align to canvas (rule 14), then Transform, Duplicate, Bring to front, Send to back and Delete. Join appears only for curves.
5. Node tool: each type has its marker, as in the code: a cusp is a diamond, a smooth node a square, a symmetric one a square with a dot, an auto node a circle; the selected node is ink with its handles. Hovering a segment shows a vermilion insert point and a + on the cursor. The bar shows the node type as a list (Cusp, Smooth, Symmetric, Auto), Break, Join (dimmed until two ends are selected) and Delete.
6. Vector brush draws a pressure stroke with the brush, colour and size on the bottom edge; its bar only says so.
7. Same at 1280, so there is no separate 1280 frame.
8. Keyboard focus (24a, 24b): the foundations ring, inside the bar or panel. The bar: the tools are one stop (← → move), then Fill, Outline, Width and options. The panel: Fill colour and switch, Outline colour and switch, Opacity, Line ends and Corners (one stop each, ← → pick), then the actions; tooltips show on focus.
9. Drawing (24c–24e): the ellipse draws in the dashed box with its size (⇧ circle); the line shows length and angle by the cursor (⌥ no snapping). The polygon is clicked corner by corner: paper corners, the last ink, a 2/4 dash to the pointer, the fill of what ↵ closes, a Sides readout in the bar; a click on the first corner, a double-click or ↵ closes.
10. Node type (24f–24h): the bar field opens a menu of Cusp ⇧C, Smooth ⇧S, Symmetric ⇧Y, Auto ⇧A that sets every selected node. Several nodes of differing types read Mixed; the tip counts them, of one type too (rule 16). Join lights when the engine can join (two open ends, or one or two whole open paths), tooltip "Join curves ⇧J"; ⌥J joins with a segment, which keeps its place in the style panel.
11. Fill or outline off (24i, 24j): Fill or outline off (foundations); with the outline off, Line ends, Corners and Width dim.
12. Mixed (24k): Mixed value in the panel and the bar; a change sets every selected object.
13. Empty vector layer (24l): the bar's tip reads "Empty layer, U Draw"; the chips set the next shape. Foundations → "Controls · Vector (ticket 24)" has every state.
14. Align to canvas (8c, 40g): six 36 px buttons in the style panel, left, centre, right, a 14 px gap, then top, middle, bottom, with tooltips Align left, Align centre, Align right, Align top, Align middle, Align bottom. The selected shapes move together, as one box, to that edge or the middle of the canvas; one undo step.
15. Keys of the node tool (8d, 40h, 40i), in the key hint pill. Over a segment: "Double-click to add a node". Over a node with no handles: ⇧ Drag out a handle. Over a handle: Ctrl Click to take it back. While a handle is pulled: Ctrl Step by 15°, ⌥ Keep length, and on a cusp ⇧ Mirror; a key that would change nothing is not named (⌥ on a handle only now pulled out, ⇧ on a cusp with no other handle). A node with no handles is lined in vermilion while the pointer is on it (40i).
16. Count (40j): with two or more nodes selected the bar's tip always counts them ("2 of 3 nodes"); the list names their type when it is the same, or reads Mixed.

### Filters (09)

0. Opening. Filters: right-click a layer row (or its …) → Filters → one of three (9f); it runs on that layer. Feather: click the Feather field in the selection bar (9g). All four are also in the command palette (ticket 10).
1. One card for all four: Hue/saturation, Brightness/contrast, Gaussian blur and Feather selection. 320 wide, centred, 12 above the bottom bar (78 above the edge), so the painting stays in view and the edge never moves.
2. Sliders use the code's ranges: hue −180–180°, saturation, lightness, brightness and contrast −100–100, blur radius 0–100 px, feather 1–200 px.
3. Live preview. Every change redraws the layer at once. The Preview switch shows the untouched pixels while off; settings are kept. Feather previews as a soft band where the edge will fade (9d).
4. Selection. With a selection the filter works only inside it, feather included, and a “Within selection” chip says so (9b). Feather is always about the selection, so it has no chip.
5. Apply makes the change one undo step; Cancel, Esc or a click on the canvas puts every pixel back. The pen can't paint the layer while the card is open.
6. A slow preview (big blur on a large layer) shows “Previewing…” in place of the chip and dims Apply until the redraw lands (9e).
7. Keyboard: Tab moves through the "Empty selection" chip when it shows, sliders, the switch, Cancel and Apply, wrapping while the card is open; arrows nudge a slider, ⇧ by 10; Space toggles the switch. Enter applies (on Cancel it cancels), Esc cancels.
8. Can't run (25a–c): Filters stays in the layer menu, disabled, with the reason at the row's end (Group, Locked, Hidden, Vector, Image, Empty); hover or focus gives what is wrong · what to do ("Sky is a group · pick a layer in it", "Branches is locked · unlock to filter", "Wash is hidden · show it to filter", "Shapes is a vector layer · rasterise to filter", "Photo is a placed image · filter a painted layer", "Nothing on Glow yet · paint first"). The palette lists the filters in ink-3 with the reason as a phrase, worded as in 10c: "Sky is a group", "Branches is locked", "Wash is hidden", "Shapes is a vector layer", "Photo is a placed image", "Nothing on Glow yet". A group's menu says Duplicate group and Delete group (25a).
9. Preview failed (25d): a graphics card reset mid-preview brings the canvas back from what was saved, so the layer is as it was. The card stays with its settings: "Preview stopped" (vermilion-ink) and the reason under the title, growing upward; Apply dims; Cancel and Esc close. The preview redraws itself once the canvas is back; a failed restart hands over to 15k and the card closes.
10. Empty selection (25e): a selection holding none of the layer reads "Empty selection" in the chip, in vermilion-ink so it is not read as "Within selection" (tooltip "None of Sun is in the selection · nothing will change", on hover or keyboard focus); nothing changes and Apply dims.
11. 1280 (25f): same card, same place; a pinned layer sheet clears it by 132.
12. Focus (25g–i): the foundations ring on the Preview switch, Cancel, Apply and the "Empty selection" chip, keys as rule 7. Foundations → "Controls · Filters (ticket 25)" has every state.

### Commands & settings (10)

1. Palette. ⌘K anywhere. 560 wide, 120 from the top, centred; it grows downward only, so nothing under it moves and the painting stays in view. No scrim. The footer puts each key in a keycap and its word beside it in ink-2, so key and command read apart.
2. Empty query lists recent commands (last five run). Typing ranks by label, then category; Enter runs the selected row, ↑↓ move, Esc closes. Hovering a row selects it, so hover and keyboard share one highlight (10b).
3. Commands that can’t run now stay listed in ink-3 with the reason in place of the category, and can’t be selected (10c).
4. No match says so and points to where the thing lives (10d). The palette is local, so it has no loading or error state.
5. Settings (⌘, or the palette). 720 × 560, centred; sections on the left: General (theme), Tools, Pen, Canvas (raster magnification), Keyboard shortcuts. General and Canvas set their rows in the settings-row pattern. Close with × (tooltip “Close · Esc”) or Esc.
6. Keep tools visible: one switch per edge (10e). A switch and the pin on that edge are the same setting; on, the edge’s tools stop fading and its pin turns vermilion.
7. Shortcuts (10f): grouped by category, searchable by name or by pressing keys. Click a key to change it, + to add another, hover shows Reset on a changed row; a vermilion dot marks a change from the default. Reset all is disabled with no changes.
8. Recording (10g): the key field outlines in vermilion and reads “Press keys, Esc Cancel”. A key already in use opens the conflict inline under the row (10h): Swap (the other command takes the old key), Take it (the other command loses it) or Cancel. Swap only shows when the row had a key to give.
9. Sync, bottom of the sections column: synced (cloud check), saving (arrows), signed out (“On this device. Sign in to keep them everywhere.”), failed (10i: cloud slash, “Not synced” in vermilion-ink and a banner with Try again). Failure never loses a change: the device copy keeps working.
10. At 1280 wide both surfaces keep their size and stay centred, so no separate 1280 frames.
11. General (26a) and Canvas (26b): settings rows with a segmented control. Theme: Match system · Light · Dark (D toggles it). Raster layers when magnified: Pixels when zoomed in · Smooth. Both stay on this device, as today, and the section text says so.
12. Loading (26c): opened before the account's preferences arrive, with no copy on this device, the switches are placeholders (ink 6%, no knob, no clicks) and the sync line reads "Getting your settings…" with the arrows; the edges use the defaults meanwhile. Once Keep tools visible is stored (10's code, cache-first like keybinds), a device copy shows at once and only the sync line waits.
13. Reset all (26d, 26e): disabled with nothing changed (label ink-3; hover or focus: "Nothing to reset · every shortcut is the default"), pressed ink 10%. It resets at once and a toast, "Shortcuts back to the defaults", offers Undo for 12 s.
14. Search by keys (26f, 26g): in the focused field a chord with ⌘, ⌃ or ⌥ becomes a keycap ("Keys pressed, ⌫ Clear"); plain keys and Shift-keys search by name, so B or ⇧M is found by its command's name. The command using it shows with that key outlined in ink; none gives "No command uses ⌥⌘P" and how to give it one. A name with no match keeps the code's words.
15. Focus (26h, 26i): the foundations ring. The sections column is one Tab stop, ↑ ↓ move and select. The shortcut list is one Tab stop: ↑ ↓ rows, ← → along a row's keys, + and Reset, Enter records into the focused key (tooltip "Change shortcut · Enter"), ⌫ removes it; the focused row shows + as on hover (Reset shows whenever the row is changed). Foundations → "Controls · Commands & settings (ticket 26)" has every state.
16. Pen (38m, 38n): how the pen on this device is read, for every brush; it is not synced. Pressure: four steps from Light to Heavy, or your own curve (drag a point, click the line to add one, arrow keys nudge the focused point, Delete removes it, the ends stay), a box to try it in with Clear, and Reset, disabled at the default. Pen tilt: "Shading follows how far you lean" / "Every stroke draws upright". The palette lists it as "Pen settings".

### Export, share & versions (11)

1. The Export button (top right, tooltip “Share & export · ⇧⌘E”) opens one card, 340 wide, hung 8 under the button. Two tabs: Export and Share link. The card grows downward only.
2. Export: format (PNG, JPEG, SVG, Velura backup; the code’s names and descriptions), JPEG quality with a size estimate, and size ½× / 1× / 2× with the pixels. Size is hidden for SVG and backup.
3. Exporting (11c): choices lock, a progress line runs under the footer, the button becomes Cancel. Done (11d): “Downloaded · 4.1 MB” and Export again; the card stays open. Failed (11e): the code’s message in vermilion-ink and Try again.
4. Share link: not shared (11f) explains what the link shows and offers Create link. Created (11g): the link, Copy (“Copied ✓” for 2 s), when it was shared, and Revoke link. Revoke confirms in place (11h); focus starts on Revoke, Keep or Esc backs out. Today sharing lives only in the library; the card adds it to the studio.
5. Versions: click the sync icon (or the palette) for Version history, a 300-wide panel under it on the left. Now first, then points grouped Today / Yesterday / weekday / date, labels from restore-point-label.ts.
6. Click a point to preview it (11j): the canvas shows that version, painting is off, the bottom bar dims, and a bar at the top offers Back to now (Esc) and Restore this version. Restore asks first (11k) and saves Now as a version before it restores.
7. Loading (11l): Now is real, the rest are placeholder rows. A point that fails to open says so on its row (11m) and the canvas stays as it was.
8. At 1280 the card and panel keep their size and anchors, so there are no 1280 frames.
9. SVG (27a, 27b): Size hides. Paint layers: Embed as PNG images · Leave out (the code's words) as a segmented control, with a line saying what the choice does ("Paint layers go in as pictures; shapes stay sharp." / "Only shapes go in. Paint layers are left out."); Keep brush settings is a switch with "Larger file". Velura backup (27c) has no size and no options. Importing one is in the document card, not here (38b).
10. Share link offline (27d) or signed out (27e): Create link is disabled (hairline fill, ink-3 label) and the footer line says why: "Offline. Links need a connection." / "Signed out. Links belong to your account."; hover or focus shows "You're offline · connect to create a link" (signed out: "Signed out · sign in to share"), beside the button over the empty field. Signed out offers Sign in in Revoke link's place and the sync slot is empty (nothing syncs, so no versions). Signing in from there comes back to the same painting, now on the account. Offline the Share & export button stays live: exporting needs no connection.
11. Creating (27f): the field reads "Creating link…" (the code's) with the turning arrows, the button "Creating…" at its own width. Create failed (27g): "The link could not be created." in vermilion-ink in the footer line; the button becomes Try again. Revoke failed (27h): the confirm stays with "Not revoked. The link still works." and Try again; Keep or Esc backs out.
12. No versions yet (27i): Now, then the code's "No earlier versions yet. One is kept each time this document syncs to the cloud."; the panel hugs it.
13. Restoring (27j): Restore shows the turning arrows at its own width; Cancel, the preview bar and the panel take no clicks until it lands. Restore failed (27k): the dialog stays and the code's "That version could not be saved. Try restoring it again." takes the body's slot in vermilion-ink; focus goes back to Restore. The version stays on the canvas on trial.
14. Tooltips (27l–27n): Export "Share & export · ⇧⌘E", right-aligned under the button; sync "Version history" with the sync state as the secondary words; the panel's × "Close · Esc", beside the panel. All show on keyboard focus too.
15. Dark twins of 27a–27n sit on the (dark) page: card, panel and dialog take the dark tokens and so do tooltips over them; a tooltip over the painting (top bar, and the panel's × tooltip, which hangs beside the panel) follows the painting's paper. Foundations → "Controls · Export, share & versions (ticket 27)" has every state.

### Document library (12, 28)

1. The library is its own screen (the SquaresFour icon top-left of the studio opens it). It has no logo: "Documents" is the first thing on the page. Documents are a 4-column grid of 4:3 thumbnails, most recently edited first. Name in label 13, then "Edited … · width × height" in meta 12. A document without a preview shows "Blank canvas" (the code's words). On a phone (under 440 wide, which no frame draws) New document and the avatar go up to a line of their own, 20 from the top at the right margin, with the title under it.
2. Pressing a card darkens the thumbnail and insets it by 4 px (12q). Hover a card: a More actions button (DotsThree) appears in the thumbnail's top-right corner. Click the thumbnail to open the document. The keyboard focuses whole cards (the vermilion ring, 2px with a 2px gap, goes round the thumbnail); Enter opens, F2 renames, ⌘D duplicates, ⌫ asks to delete, Shift+F10 or the context key opens the menu.
3. Card menu: Open, Rename, Duplicate, Copy share link, Delete. Share link reuses ticket 11's create-and-copy; signed out it is hidden (ticket 13).
4. Rename happens in place: the name becomes a field of the same height, its text selected, with ↵ Save and Esc Cancel as key hints under it. Enter saves, Esc puts the old name back, clicking away saves. A blank name becomes "Untitled" (normaliseDocumentName). Nothing else on the card moves.
5. Duplicate: the copy is named "<name> copy", then "copy 2"… (duplicateName). It is the most recently edited document, so it lands first and the grid shifts by one card; its thumbnail reads "Copying" until the server answers, then fades in (200 ms).
6. Delete asks first with the foundations confirm dialog over a paper veil. Copy is the code's: "Delete <name>?", "The document and everything in it goes. This cannot be undone.", Keep it / Delete. Keep it has focus because this cannot be undone.
7. New document: one dialog, 480 wide, centred over a paper veil. Name (placeholder Untitled), Size (the code's five presets plus Custom; choosing one fills Width and Height, typing in either selects Custom), and Paper (Hot press, Cold press, Rough with real grain, as the studio's paper picker). Arrows move the focus over sizes and papers; Space or Enter chooses. The Width and Height fields are always there, so choosing Custom moves nothing. The help line and an error share one line: "Up to 8192 pixels on a side." becomes the code's "Width must be at most 8192 pixels." and Create is disabled while it shows. Creating: fields, radios and the chosen paper's border go to ink-3, Create reads "Creating…". Failure: "Could not create that document." beside Try again.
8. Storage quota sits bottom-left, 48 above the foot, on the page's margin: HardDrives icon, a 120 px meter, then the words. Under 90%: ink-2, and at least 2 px of the meter filled; with nothing stored it reads "Nothing stored yet · 5 GB free" (12f). From 90%: the meter turns vermilion, the icon and words vermilion-ink, and the line says to delete or export. Full: meter, icon and words in vermilion-ink, New document and Duplicate disabled with the reason (tooltip, menu label). Opening, renaming, exporting, deleting and syncing still work. While it loads it is a 272 × 8 block (12g); a library that failed to load has none (12h).
9. Empty: an ink illustration drawn straight on the paper (a blank sheet, a brush and an inkstone with vermilion ink), "No documents yet", "Create one and it appears here." (the code's words) and a New document button. Loading: hairline skeletons where cards will be, same grid, so nothing jumps when they arrive. Failed: the same illustration with the sheet missing (dashed outline) and the ink dried, "Couldn't load your documents.", Try again. The illustrations are pictures only, not clickable. A painterly pair is kept aside on the "Illustration options" board next to 12f.
10. At 1280 the grid stays at 4 columns with a 64 margin (cards 264 wide); see 12p.
11. New document (28a–h). Each pair shows hover then keyboard focus for Postcard, Rough, Cancel and Close. Hover adds 6% ink. The preset ring sits 2 px inside the row. Paper focus surrounds the grain sample. Square and Cold press stay selected. Close shows its Esc tooltip.
12. Card menu (28i). Keyboard focus on Duplicate uses the inset ring in place of the hover fill in 12b.
13. Failures (28j–l). Rename keeps the draft and replaces the hint with the error. A failed duplicate removes the temporary copy, restores the count and grid, and names the source in an error toast. Click the toast or press Esc to dismiss it. A failed delete keeps the dialog open and the document intact. The dialog confirms the document is still in the library and asks whether to try deleting it again. Cancel and Retry replace Keep it and Delete in place. Cancel has focus.
14. Empty and failed library (28m–p). The central New document and Try again buttons use outline hover and keyboard focus. The header stays unchanged.

### Sign-in (13)

- The sign-in page is plain paper: one 400-wide column. The logo is the last word of the title, "Sign in to Velura" (painted V, "elura" set in the title type), so the page needs no logo top-left. Every slot is fixed (title, body, label, field, one help-or-error slot two lines tall (a long address can wrap without crowding the button), 24 above the button, button, link row, carry-over note), so moving between email and code, or into an error, moves nothing.
- Copy is the code's where it exists: "Sign in to Velura", "Send me a code", "Velura emails a one-time code. There is no password to remember.", "Enter the email address you want the code sent to.", "Could not send that code. Check the address and try again.", "Sent to <email>. It expires in fifteen minutes.", "The code is the eight digits from the email.", "Use a different address".
- Wrong and expired codes are split (13i, 13j). Expired disables Sign in and points to Send a new code.
- Email and code fields (29a–b) swap the hairline for ink-2 on hover. The caret and vermilion ring appear on focus.
- Resend: "Send a new code" waits 60 s after each send, counting down in its own label (ink-3, disabled); the label is right-aligned so its width change moves nothing. A new code makes the old one stop working; the helper only says where the new one went (13l). Keyboard focus rings the enabled link (29c). Hover during the countdown leaves the disabled label unchanged (29d).
- Buttons keep their width while busy: "Sending…", "Signing in…" with the spinner. While signing in the field and links are disabled.
- Carry-over: if this device holds anonymous drawings, a hairline note under the form says how many move into the library (13a). With none, the slot is empty (13p).
- Signed in lands in the library (from the studio's Share link tab, back on the painting). A toast confirms "Signed in as <email>"; drawings being moved show at the front of the grid as dimmed cards, "Moving from this device…" (13q), then "2 local drawings are now in your library." (13r, the code's copy). A drawing that fails stays dimmed with "Not uploaded yet · safe on this device" in vermilion-ink, and the code's error toast stays until dismissed (13s).
- Conflicts: none to draw. Each local drawing is claimed by its device id, idempotently, and becomes its own document; a name already in the library is kept as is (same as Duplicate). Palettes and brushes move the same way, with the code's toasts.
- Account: the avatar opens a menu with the address and Sign out (13t). Keyboard focus moves the ring from the avatar to Sign out when navigating the menu (29e). Avatar hover adds 6% ink over sage (29f). Hover and keyboard focus show the tooltip "Account" (13u); it has no shortcut, so the tooltip shows the name only. Signing out shows "Signing out…" in place (13v) and lands on sign-in with "You are signed out. Your documents stay in your account." and the address kept (13w).
- Layout does not change at 1280: the column is centred and the library keeps ticket 12's 1280 frame, so no 1280 frames are added.
- Foundations → "Controls · Sign-in (ticket 13)": 40 px field states, primary button hover/pressed/disabled/busy, text button states, toast (info, error), account menu, carry-over note, new icons.
- The body says why to sign in ("Your drawings follow you to every device you sign in on."); how it works stays in the helper line, so the two don't repeat. The carry-over note sits 24 below the last control of each step.

### Shared view (14)

- Plain paper, like a wall label beside a hung painting: the logo top-left (the vermilion pen-stroke V starting the wordmark), the painting contained in a fixed stage on the left, a label column on the right whose bottom sits level with the painting's. No mat, no shadow, so the painting stays the only object.
- Label: a 24 × 2 vermilion accent mark, the document name (32 Medium with no tracking, two lines at most, then an ellipsis; on a phone 20 Medium, one line), "Shared from Velura", "<width> × <height> · view only", a hairline, then "Open Velura →" (to "/"), the one quiet way in. The logo is not a link.
- Stage: x 80, y 128, 880 × 692 at 1440×900, the painting aligned bottom-left; label column x 1008, 352 wide. Phone 390×844: stage 16 / 72, 358 × 520, the painting centred and bottom-aligned; the label sits under it at fixed slots. Nothing moves between states or image shapes. At 1280 only the stage narrows, so there is no 1280 frame. Under 1024 wide the page takes the phone layout.
- Painting: hairline inside edge, radius 2, never upscaled past its own pixels, never cropped. "Its own" are the document's: a shared document keeps a second picture that fits 1760 × 1384, twice the stage, beside the 512 preview, which a link's card elsewhere still uses (app redesign code 54).
- Loading (14f, 14n): hairline block (#262420 in dark) at the painting's size and bars for the name (200 × 20, phone 140 × 14) and the two lines (140 × 10, 180 × 10). The accent mark sits lower over the shorter name bar. The page needs the name and size before the image (app redesign code 03).
- Image failed (14g–14k, 14o): the library's failed-to-load illustration in the stage, "Couldn't load this painting.", "Check your connection and try again.", Try again; busy reads "Trying…", same width. The label stays.
- No empty state: a blank painting shows as blank paper. Revoked or unknown links are ticket 16.
- No icon-only controls, so no tooltips. Phone targets are 40 high.

### System states (15)

1. Unsupported browser (15a–e). Shown before the studio loads when navigator.gpu or a GPU adapter is missing. Names what is missing (WebGPU) and the browsers that work: Chrome or Edge 113+, Safari 26+, Firefox 141+. Copy link copies the document URL; the label turns to "Link copied" for 2 s at the same width slot, so nothing moves.
2. GPU lost (15f–k). On device loss the last frame stays under the paper veil (paper 85%) and edges stay hidden. Restart canvas asks for a new device and replays the document; the button shows a spinner and "Restarting…" in place. A second failure offers Reload page. Strokes are saved to the device as they are made, so nothing is lost. Recovery returns straight to 1 · Painting.
3. Opening a document (15l–o). Paper and title show at once (spinner in the sync slot, tooltip "Opening…", undo, redo and share at ink-3). Then a blurred preview of the visible area (the saved thumbnail, layer blur 24), then the visible area drawn sharp, then the rest of the painting in the background (tooltip gives the percent). Painting is allowed once the visible area is sharp. If opening fails: Try again and Back to library; their hover, pressed and focus states are those of 15g–i.
4. Offline and sync (15p–y). Offline: CloudSlash in the sync slot, painting carries on and saves to the device, the Share & export button stays live (exporting needs no connection) and only its card's Create link is disabled, with the reason (27d). Back online: CloudArrowUp breathes while changes sync, then CloudCheck at 50% (15s, recovered). Sync failed: CloudWarning in vermilion-ink and the top edge stays revealed until seen; click or Enter retries; hover 6% ink, pressed 10% ink, focus ring as foundations. A failure after retrying says the changes are safe on the device.
5. No layout shift: every state uses the existing top-bar slots and the canvas never moves. Layout is centred, so 1280 wide changes nothing and has no frame. No empty states apply.

### Error pages (16)

1. Page not found (16a–d). Any address Velura doesn't serve. The logo, the illustration, "There's nothing at this address." and Open Velura, which goes to / (someone signed in lands in their library, anyone else on a fresh canvas). Hover 6% ink, pressed 10% ink, focus ring as foundations. The page answers 404.
2. Server error (16e–j). The global error page, shown when a page fails to render. "Something went wrong on our side." with Try again and Open Velura. Try again retries in place: a spinner and "Trying…" in the same fixed width. Success returns to the page; a second failure says "Still not working." and offers Reload page in the same slot. No error details are shown, and saved work is never touched.
3. Share link unavailable (16k–l). An unknown or revoked link shows the same page, so guessing a link learns nothing. Links don't expire on a timer today; if they ever do, this page covers it. Open Velura uses the states of 16b–d. On phone the stack narrows to 358 and the button is 40 high. The page answers 404 and isn't indexed.
4. Document missing or not yours (16m–q). A deleted document and someone else's document read the same, so a stranger learns nothing. The signed-in address is named so someone with two accounts can tell which one they're in; until it loads its line keeps its slot as a hairline bar (16q), so nothing moves. Back to library (states as 16b–d) and Use a different account, which signs out, goes to sign in and comes back to this document. Someone signed out goes to sign in first, so they never see it.
5. No layout shift: one centred stack, and labels change inside fixed widths (Try again, Trying…, Reload page). 1280 wide changes nothing, so there is no 1280 frame. No icon-only controls, so no tooltips. Beyond Trying… and the address bar, no empty, disabled or loading states apply. Only "not found or not yours" shows 4; any other failure on a document is 15o (Couldn't open).
