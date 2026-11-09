# 11: Groups, clipping and masks

**What to build:** The artist organises related layers into groups that can be moved, hidden and blended as one element. Clipping confines shading and texture to the shape of the layer below, so highlights stay inside the form they belong to. Masks hide parts of a layer reversibly rather than erasing them, and are painted into with any brush, so masking is as nuanced as painting.

**Blocked by:** 09, 10

**Status:** ready-for-agent

- [ ] Layers nest into groups, and groups nest into groups
- [ ] A group has its own blend mode, opacity and visibility, applied to its flattened contents
- [ ] A layer can be clipped to the one below, confining it to that layer's non-transparent area
- [ ] Clipping works inside groups
- [ ] A layer can carry a mask that hides parts of it without destroying pixels
- [ ] Masks are painted into with any brush, including pressure and texture
- [ ] Masks can be toggled off to reveal the unmasked layer, and removed
- [ ] Groups, clipping and masking are resolved during cache construction, so frame cost stays flat
- [ ] Golden images cover nested groups, clipping inside a group, and a partially masked layer
