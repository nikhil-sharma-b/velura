# 08: Ruler visibility survives a reload

**What to build:** Whether rulers are shown is an app preference: toggling rulers is remembered locally across reloads and synced with the rest of the user's preferences when signed in, the same way keybind overrides are.

Found in browser QA of v2 (ticket 16): guides persist across a reload, but rulers turned on before the reload come back off.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Rulers toggled on stay on after a reload
- [ ] Ruler visibility is stored with the other preferences and synced for signed-in users
- [ ] The local cache applies before sync resolves, so rulers don't flash off then on
- [ ] Test covering preference persistence of ruler visibility
