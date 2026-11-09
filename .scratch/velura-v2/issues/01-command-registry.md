# 01: Command registry and default keybinds

**What to build:** Every existing user-facing action (tool switches, undo/redo, layer operations, navigation) becomes a named command in one registry — id, label, category, availability predicate, run function, default keybinds. Keyboard handling goes through a keybind resolver reading the registry. Behaviour is unchanged for the artist; shortcuts are just rerouted. Foundation for every later ticket (PRD: `docs/design/prd-v2.md`).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] All existing keyboard shortcuts work identically, now resolved through the registry
- [x] Keybinds do not fire while focus is in a text input
- [x] Hold-to-use (momentary) bindings work, e.g. hold for eyedropper, release to return
- [x] Menus and tooltips read keybind labels from the registry
- [x] Registry stays outside the engine; engine remains free of React/DOM imports
- [x] Unit tests: chord normalisation, resolution, text-input suppression, momentary bindings
- [x] Studio Playwright spec presses real keys and observes tool/undo changes
