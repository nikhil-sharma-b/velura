# 10: Layer panel

**What to build:** The artist manages layers from a panel: create, rename, reorder by dragging, hide and show, lock, duplicate, delete, set opacity and choose a blend mode. A complex document stays comprehensible and safe to work in — locked layers cannot be painted on by accident.

This is the first substantial UI surface, and the first real exercise of the commands-in, snapshots-out contract.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Layers can be created, renamed, reordered, duplicated and deleted
- [ ] Layers can be hidden and shown, and the change is immediately visible
- [ ] Layer opacity and blend mode are adjustable from the panel
- [ ] A locked layer rejects painting and says why
- [ ] The panel reflects engine state through snapshots and never re-renders during a stroke
- [ ] The panel is built on the existing component library and icon set
- [ ] The full-bleed canvas layout with a floating tool rail and collapsible right-hand panel stack is established here
