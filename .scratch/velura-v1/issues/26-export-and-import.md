# 26: Export and import

**What to build:** The artist exports a flattened image to post or print, exports a full-fidelity file with all layers as a real backup outside the service, and can import that file later to carry on working. What comes out matches what they saw on the canvas.

**Blocked by:** 19

**Status:** ready-for-agent

- [ ] Export a flattened image, at document resolution, with correct colour
- [ ] Export a smaller lossy image where quality permits, with a quality control
- [ ] Export uses the same display transform as the canvas, verified against a canvas capture
- [ ] Export a full-fidelity file containing all layers, groups, masks and their settings
- [ ] Import a previously exported full-fidelity file and continue working, with everything intact
- [ ] Import validates the file and fails clearly rather than partially loading a corrupt one
- [ ] Export of a large document does not freeze the interface
