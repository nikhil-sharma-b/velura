# 01: Node editing is its own engine module

**What to build:** Prefactor, no behaviour change. Node-tool editing (picking a node, starting and running a node drag, adding a node on double-click, the smooth/corner and delete commands, the selected-node state) moves out of the engine's main file into its own engine module with a small interface: the engine hands it pointer presses, moves, releases and commands, and it returns scene edits and node-selection changes. The pure path geometry (node edits, splitting, picking, flattening) stays in the vector path module. This gives every later node-tool ticket one place to change.

**Blocked by:** None (can start immediately)

**Status:** done (06fc263)

- [x] Node-tool logic lives in its own module; the engine only routes events and commands to it
- [x] Existing node-tool browser specs pass unchanged
- [x] New unit tests drive the module directly (press on anchor → drag → release gives one scene edit)
