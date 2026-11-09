# 04: Feather is a registry command

**What to build:** Feathering the selection is a named command in the command registry, like every other v2 action: it appears in the command palette (unavailable without a selection), can be bound in the keybind editor, and asks for a radius before applying as one undo step. The Feather button in the selection tool options runs the same command.

Found in browser QA of v2 (ticket 11): searching "feather" in the palette finds nothing; feathering is only reachable through the tool options popover.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] "Feather selection" is listed in the palette and disabled when there is no selection
- [ ] It is bindable and unbindable in the keybind editor
- [ ] Running it prompts for a radius and feathers the mask as one undo step
- [ ] The tool options Feather button goes through the same command
- [ ] Studio spec: make a selection, feather it from the palette, verify a soft-edged stroke
