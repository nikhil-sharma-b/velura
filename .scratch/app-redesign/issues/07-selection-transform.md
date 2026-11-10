# 07: Selection, transform and guides

**What to build:** Selection tools (rectangle, ellipse, lasso, magic wand, add/subtract modes), the selection outline, transform handles with snapping, rulers, guides and the straight-edge assist.

**Blocked by:** 02

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (focus, lasso in progress, subtract and intersect results, feather dialog, empty selection moved to 23)
- [x] Each selection tool and its mode switches
- [x] Selection outline readable over light and dark art
- [x] Transform handles: move, scale, rotate, flip, with snap indicators
- [x] Rulers, guides and straight-edge states

**Design decisions that change behaviour (carry into DESIGN.md, ticket 18):**

- One fixed-width contextual bar at the top centre for selection tools and transform; switching tools never moves a button.
- Modifier-held modes light the matching mode button and badge the cursor.
- With rulers on, the top and left edges move in by 24 px.
- Snapped handles turn vermilion.

- Bars end in a quiet tip (12px, muted, right-aligned) that fills the free space: modifier keys for the current tool. Kept to a few words so it never cuts off; left out when the bar is full (magic wand, vector brush, node tool). A divider sets the tip apart from the controls.
