# 28: Non-separable blend modes and resilience

**What to build:** The remaining blend modes — Hue, Saturation, Colour and Luminosity — complete the layer system. Alongside them, the tool handles failure gracefully: a graphics driver hiccup does not cost the artist their session, failures are explained clearly enough to know whether to retry or reload, and failed uploads retry themselves.

**Blocked by:** 09, 18

**Status:** ready-for-agent

- [ ] Hue, Saturation, Colour and Luminosity blend modes, with full luminosity maths
- [ ] They compose correctly with groups, clipping and layer opacity
- [ ] A golden image per mode
- [ ] Losing the graphics device rebuilds it and restores the session from cached tiles without losing work
- [ ] Failed uploads retry automatically with backoff, and report if they keep failing
- [ ] Errors are surfaced in language that says whether to retry, reload, or stop
- [ ] Running out of storage quota is explained clearly rather than failing silently
- [ ] Device loss is verified by forcing it mid-session
