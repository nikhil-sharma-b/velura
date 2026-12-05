# 12: Document library

**What to build:** The library of documents as a thumbnail grid, creating a new document (size presets, paper choice), rename, duplicate, delete and storage quota.

**Blocked by:** 01

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (default, hover, focus, active, disabled, empty, loading and error drawn for the main flows; the dialog's control hover and focus states, card-menu keyboard focus, rename, duplicate and delete failures, and the empty tile's hover and focus moved to 28)
- [x] Grid with real-looking thumbnails, and the empty library
- [x] New document: presets, custom size, paper picker
- [x] Rename, duplicate, delete with confirmation
- [x] Storage quota, including near-full and full

## Design decisions

- Page "Library — documents": 12a grid with a card hovered, 12b card focused with its menu open, 12c rename in place, 12d duplicating, 12e delete confirm, 12f empty, 12g loading, 12h failed to load, 12i new document (preset, naming), 12j custom size too large, 12k creating, 12l could not create, 12m storage nearly full, 12n storage full (New document disabled, with tooltip), 12o storage full (Duplicate disabled in the menu), 12p 1280 wide, 12q a card pressed. Behaviour note at x 3080.
- The library is its own screen, opened from the studio's SquaresFour icon. It is a 4-column grid of 4:3 thumbnails, most recently edited first. At 1280 it keeps 4 columns with a 64 margin.
- Card actions sit in a hover or focus menu (DotsThree): Open, Rename (F2), Duplicate (⌘D), Copy share link, Delete (⌫). Rename happens in place instead of the code's dialog. A duplicate lands first because it is the most recently edited, so the grid shifts by one card, and that is the only move.
- Copy is the code's where it exists: "Blank canvas", "<name> copy", "Delete <name>?" with Keep it / Delete, "No documents yet. Create one and it appears here.", "Up to 8192 pixels on a side.", "Width must be at most 8192 pixels.", "Could not create that document." Keep it holds focus because deleting cannot be undone.
- New document is one fixed-size dialog over a paper veil. It has Name, the code's five presets plus Custom, and Width and Height fields that are always shown, so choosing Custom moves nothing. The help and error text share one line. Paper (Hot press, Cold press, Rough) is chosen here; that is new, since the code only sets paper in the studio.
- Icon-only controls: More actions (⇧F10, drawn in 12a and 12p), Account (12f), Close (Esc, 12j). The New document and Create buttons keep a fixed width, so "Creating…" and "Try again" don't move Cancel.
- Empty library: a painterly ink-and-wash illustration straight on the paper, with no card or border so it blends with the page (a blank sheet, a brush tipped with vermilion, an inkstone of vermilion ink, loose pencil construction lines and a sage wash), then "No documents yet", "Create one and it appears here." and a New document button. Failed to load is the same scene with only the pencil outline of the sheet, the ink dried and cracked and the brush frayed, so the two read as a pair. Both are pictures only (transparent PNG at 2×), not clickable.
- A clean-line version of both (option A) is kept on the "Illustration options" board at x 3080, y 2000, beside 12f, in case we go back to it.
- Rename in place moves nothing: the field sits over the name, with the text at the name's exact position, and the hint replaces the meta line in the same slot.
- Account is a 32 px avatar, the same height as New document.
- Storage quota is new (the code has none). It is a 120 px meter bottom-left: ink-2 normally, vermilion from 90%, vermilion-ink when full. When full, New document and Duplicate are disabled and say why.
- Foundations, Controls → "Library (ticket 12)": document card (normal, focused, loading), More actions button, preset row (selected, hover), number and text inputs (normal, error, empty, focused), paper tile (normal, selected), quota meter (normal, nearly full, full), the two painterly illustrations (empty, failed), and the new Phosphor Light icons (DotsThree, UserCircle, HardDrives, Plus, X, Warning, ArrowsClockwise).
