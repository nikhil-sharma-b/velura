# 04: Full-strength marks from a mouse or trackpad

**What to build:** An artist on a laptop with no tablet picks up any built-in brush and gets a solid, usable mark on the first stroke.

Today the expressive brushes map pressure onto flow and size, and a device with no pressure sensor drives those mappings from the bottom of their range. Charcoal and pencil come out as faint grey dust. The first stroke a trial user makes is the one that decides whether the tool looks finished or broken, and on a machine with no pen that stroke currently looks broken.

The care needed is in not flattening the response for artists who do have a pen: a stylus that genuinely reports zero pressure as it lands must keep its zero, or the taper at both ends of a stroke disappears. The question is how a device with no sensor is told apart from a sensor reading zero, and that distinction already exists in the input path — this is about what the answer is used for.

**Blocked by:** None (can start immediately)

**Status:** done (commits e3008c4, 338563a)

- [x] With a device that reports no pressure, every built-in brush produces a mark at its nominal size and opacity rather than at the bottom of its pressure range
- [x] A pen that reports a genuine zero still tapers; pen strokes are unchanged by this work
- [x] The decision is made per device, so plugging in a tablet mid-session starts honouring pressure without a reload
- [x] Switching back from pen to trackpad mid-session returns to full-strength marks
- [x] Velocity, tilt, and randomness mappings still behave on a device that reports none of them

## Notes

A device is now taken to sense pressure only when `pointerType === "pen"`
(`engine/input/pointer-sampler.ts`); anything else drops the pressure
modulators for that stroke (`dynamicsForDevice` in `engine/brush/dynamics.ts`),
leaving those targets at the brush's own values. Decided per stroke, so a
device swap is honoured on the next mark.

The premise that a sensorless device was read at the bottom of the range was
already out of date: a mouse was being given a full press, which pinned the
mappings at the *top* (charcoal and marker drew 1.15x oversized, the pencil
thinned its grain). The faint dry media had a second cause, fixed in 338563a:
the build-up flows were too low and charcoal's grain too deep, so a single pass
never read as a mark. Pencil 0.18 -> 0.35, charcoal 0.16 -> 0.65 with grain
depth 0.9 -> 0.75, airbrush 0.025 -> 0.06, judged by drawing in the app.

The pen boxes were confirmed by hand on a tablet on 2026-09-20: strokes still
taper at both ends, and swapping between pen and mouse mid-session is honoured
on the next mark in both directions. No automated test drives `beginStroke`'s
`sensesPressure`; coverage stops at `dynamicsForDevice`.
