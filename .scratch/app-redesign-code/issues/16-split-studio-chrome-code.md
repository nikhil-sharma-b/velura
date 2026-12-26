# 16: Split the studio chrome out of the canvas host

**What to build:** A prefactor with no visible change, so the redesign can replace the studio one edge at a time. The canvas host keeps the engine, the canvas and the pointer input; the top bar, tool rail, tool options, quick settings, view controls and floating panels each become their own component with explicit props.

**Blocked by:** None (can start immediately)

**Status:** done: branch `app-redesign-code/split-studio-chrome`

- [x] The canvas host renders the canvas and mounts the chrome; no toolbar, rail or panel markup is left in it
- [x] Top bar, tool rail, tool options, quick settings, view controls and panel placement are separate components, each taking only the engine state and commands it uses
- [x] Which panels are open lives in one place, so a later ticket can tie a panel to an edge
- [x] Nothing looks or behaves differently: the unit and browser tests pass without edits to their assertions, and no snapshot is updated
