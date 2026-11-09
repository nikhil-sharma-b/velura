# 08: Built-in wet brushes

**What to build:** The library ships wet brushes, so an artist can paint wet without building a brush first. Four, committed as data beside the existing presets and grouped in their own set: an oil round (soft round tip, high flow, moderate pickup, pressure on flow), an oil flat (bristle tip, angle following direction), a blender (flow zero, pressure on pickup), and a dry bristle (low flow, high pickup, grain).

Spec: the live brushes PRD in the design docs.

**Blocked by:** [04](04-pickup-control-and-dynamics.md), [06](06-grain-on-wet-brushes.md), [07](07-brush-reservoir.md)

**Status:** done

- [x] The library has a set of four wet brushes: oil round, oil flat, blender, dry bristle
- [x] Each is found by name in library search and shows a preview stroke
- [x] The blender lays no colour on an empty layer
- [x] Each opens in the brush editor with wet on and can be duplicated into the artist's own brushes
- [x] Any tip or grain they use ships with the app and is credited where bundled assets are credited
- [x] A browser spec selects a wet brush from the library and draws a mixing stroke with it

**Not in this ticket, by decision:** brushes that depend on scatter or colour jitter ([12](12-scatter-on-wet-brushes.md), [13](13-colour-jitter-on-wet-brushes.md)).
