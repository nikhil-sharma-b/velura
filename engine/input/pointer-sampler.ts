import type { Curve } from "../brush/curve"
import { tiltFromAltitude } from "../brush/stamp-context"
import { createForceSensorWatch } from "./force-sensor"
import { DEFAULT_PRESSURE_CURVE, shapePressure } from "./pressure-curve"
import type { SampleBuffer } from "./sample-buffer"
import { isViewPanButton } from "./view-gestures"

/**
 * Pointer capture for the stroke pipeline (D26).
 *
 * `pointerrawupdate` fires at the device's rate rather than once per frame,
 * and `getCoalescedEvents()` recovers every sample the browser batched. A
 * 240 Hz stylus reports roughly four positions per frame; reading only the
 * latest `pointermove` turns curves into polygons.
 *
 * Nothing is drawn here. Samples land in the ring buffer and the engine's
 * frame loop decides what to do with them, which is what keeps input capture
 * independent of the frame rate.
 */

export interface StrokeHandlers {
  /**
   * The pen went down, in canvas backing-store pixels. `time` is zero, since
   * every sample's clock is relative to this one; `origin` is that zero read
   * on the page's own clock, which is the only way anything downstream can
   * say how old a sample is now. `sensesPressure` says whether the device
   * has a force sensor at all, decided per stroke so that a tablet plugged in
   * mid-session is honoured from its first mark. A pen that lands exactly on
   * the browser's stand-in opens as one without, and `pressureSensed` follows
   * if it turns out to have one.
   */
  begin(
    x: number,
    y: number,
    pressure: number,
    tiltX: number,
    tiltY: number,
    time: number,
    origin: number,
    sensesPressure: boolean
  ): void
  /** The pen lifted or the stroke was cancelled. */
  end(): void
  /**
   * A stroke that opened as one from a device with no force sensor has shown
   * a pressure that moves, so it is read as measured from here on.
   */
  pressureSensed?(): void
  /** A press picked up the colour here instead of opening a stroke. */
  sample?(x: number, y: number): void
  /**
   * Whether Shift, Alt/Option and Ctrl are held, told as the pen goes down and with
   * every move, so a drag can be constrained mid-gesture and a selection
   * know how to combine.
   */
  modifiers?(shift: boolean, alt: boolean, ctrl: boolean): void
}

export interface SamplerOptions {
  /**
   * The artist's pen response curve, read per sample rather than captured, so
   * that changing it in settings takes effect on the next mark instead of on
   * the next time input happens to be reattached.
   */
  pressureCurve?: () => Curve
  /**
   * Whether the pen's tilt is read at all. Off, every sample reports an
   * upright pen — read per sample for the same reason the curve is, so the
   * switch takes effect on the next mark.
   */
  tiltEnabled?: () => boolean
  /**
   * Whether the press picks up a colour rather than opening a stroke. A mouse
   * picks as it is pressed. A pen or finger, which may not have been seen
   * before it landed, aims until it lifts, and is asked again then: the
   * eyedropper may have been put down by that time.
   */
  eyedropper?: (event: PointerEvent) => boolean
}

/** Whether the browser reports raw pointer updates ahead of `pointermove`. */
const RAW_UPDATES = "onpointerrawupdate" in globalThis

export function attachPointerSampler(
  canvas: HTMLCanvasElement,
  buffer: SampleBuffer,
  handlers: StrokeHandlers,
  options: SamplerOptions = {}
): () => void {
  let activePointer: number | null = null
  /** The pen or finger that is aiming at a colour, until it lifts. */
  let aiming: Pick<PointerEvent, "pointerId" | "pointerType"> | null = null
  // Captured once per stroke: reading layout per event would force a reflow
  // several times a frame.
  let originX = 0
  let originY = 0
  let scaleX = 1
  let scaleY = 1
  // Timestamps are made relative to the pen going down. The document clock
  // runs to millions of milliseconds on a long session, and the ring stores
  // samples as float32: an absolute reading would lose the sub-millisecond
  // resolution that a velocity mapping is derived from.
  let strokeStart = 0

  function measure() {
    const bounds = canvas.getBoundingClientRect()
    originX = bounds.left
    originY = bounds.top
    // CSS pixels to backing-store pixels: the canvas is drawn at device
    // resolution, and strokes are authored in those same pixels.
    scaleX = bounds.width > 0 ? canvas.width / bounds.width : 1
    scaleY = bounds.height > 0 ? canvas.height / bounds.height : 1
  }

  const canvasX = (event: PointerEvent) => (event.clientX - originX) * scaleX
  const canvasY = (event: PointerEvent) => (event.clientY - originY) * scaleY

  // Only a pen is trusted to measure force, and only one whose pressure has
  // left the browser's stand-in: see `createForceSensorWatch`.
  const forceSensor = createForceSensorWatch()

  /**
   * Force, or a full press from a device that cannot report one. Whether
   * there is a sensor is a fact about the device, so it is decided here, for
   * every tool — a pen that genuinely reports zero as it lands must keep its
   * zero, or the taper a pressure mapping draws is inverted at both ends.
   *
   * A device that reports force has the artist's response curve applied to it
   * here, at the one place a raw reading enters the pipeline, so that nothing
   * downstream — the ring buffer, the stroke path, a brush's own dynamics —
   * has to know which hand is holding the pen. A mouse is exempt: its 1 is a
   * stand-in for a missing sensor, not a press, and shaping it would let a
   * curve the artist drew for their pen quietly thin every mouse stroke.
   */
  const canvasPressure = (event: PointerEvent, sensesPressure: boolean) =>
    !sensesPressure
      ? 1
      : shapePressure(
          options.pressureCurve?.() ?? DEFAULT_PRESSURE_CURVE,
          event.pressure
        )

  /**
   * The pen's orientation as a pair of axis angles.
   *
   * A device need only report one of the two forms the spec defines, and
   * WebKit prefers the spherical one for Apple Pencil. The axis angles win
   * where a device gives them, because a browser that reports both has
   * already done this conversion; the fallback is read only from a pen that
   * says it is upright on both axes, where deriving it either recovers a real
   * lean or agrees with the zeroes it replaces.
   */
  function canvasTilt(event: PointerEvent): readonly [number, number] {
    // Switched off, the pen reads as upright rather than as untilted-and-
    // unknown: zero is what an upright pen genuinely reports, so a brush that
    // shades with tilt falls back to its own size instead of to nothing.
    if (options.tiltEnabled?.() === false) return [0, 0]
    if (event.tiltX || event.tiltY) return [event.tiltX, event.tiltY]
    if (event.altitudeAngle === undefined) return [0, 0]
    return tiltFromAltitude(event.altitudeAngle, event.azimuthAngle ?? 0)
  }

  // Whether the stroke in hand is being read as measured force.
  let strokeSensesPressure = false

  /**
   * `lifting` is the sample the pen leaves on: every device reports zero
   * there, so it says nothing about a sensor, and a pen without one keeps
   * its full press to the end.
   */
  function record(event: PointerEvent, lifting = false) {
    if (!lifting && !strokeSensesPressure && forceSensor.read(event.pressure)) {
      strokeSensesPressure = true
      handlers.pressureSensed?.()
    }
    const [tiltX, tiltY] = canvasTilt(event)
    buffer.push(
      canvasX(event),
      canvasY(event),
      canvasPressure(event, strokeSensesPressure),
      tiltX,
      tiltY,
      event.timeStamp - strokeStart
    )
  }

  /**
   * Keeps the stroke alive when the pen leaves the canvas, so a gesture that
   * overshoots the edge still ends where the pen lifted. Capture throws for a
   * pointer the browser no longer considers active, and losing it is not a
   * reason to lose the stroke: without it the stroke simply ends where the
   * pen leaves the canvas.
   */
  function capture(event: PointerEvent) {
    try {
      canvas.setPointerCapture(event.pointerId)
    } catch {
      // Left uncaptured on purpose.
    }
  }

  function onPointerDown(event: PointerEvent) {
    if (aiming) {
      // A second finger makes it a pinch, which picks nothing. A palm that
      // lands under an aiming pen changes nothing.
      if (aiming.pointerType === "touch") aiming = null
      return
    }
    if (activePointer !== null || !event.isPrimary) return
    // No secondary mouse button paints; the barrel button is the equivalent
    // pen navigation input. Other pen buttons retain their device semantics.
    if (
      (event.pointerType === "mouse" && event.button !== 0) ||
      isViewPanButton(event)
    )
      return
    measure()
    if (options.eyedropper?.(event)) {
      event.preventDefault()
      if (event.pointerType === "mouse")
        handlers.sample?.(canvasX(event), canvasY(event))
      else {
        aiming = event
        capture(event)
      }
      return
    }
    activePointer = event.pointerId
    capture(event)
    event.preventDefault()
    buffer.clear()
    handlers.modifiers?.(event.shiftKey, event.altKey, event.ctrlKey)
    strokeStart = event.timeStamp
    strokeSensesPressure = forceSensor.begin(event.pointerType, event.pressure)
    const [tiltX, tiltY] = canvasTilt(event)
    handlers.begin(
      canvasX(event),
      canvasY(event),
      canvasPressure(event, strokeSensesPressure),
      tiltX,
      tiltY,
      0,
      event.timeStamp,
      strokeSensesPressure
    )
  }

  function onPointerUpdate(event: PointerEvent) {
    // The barrel pressed as the pen aims: it moves the view from here on.
    if (
      event.pointerId === aiming?.pointerId &&
      event.pointerType === "pen" &&
      (event.buttons & 6) !== 0
    )
      aiming = null
    if (event.pointerId !== activePointer) return
    event.preventDefault()
    handlers.modifiers?.(event.shiftKey, event.altKey, event.ctrlKey)
    // Coalesced events are the samples the browser withheld between frames.
    // The event itself is the last of them, so it is never read separately.
    const coalesced = event.getCoalescedEvents?.()
    if (coalesced && coalesced.length > 0)
      for (const sample of coalesced) record(sample)
    else record(event)
  }

  function onPointerFinish(event: PointerEvent) {
    if (event.pointerId === aiming?.pointerId) {
      aiming = null
      if (event.type === "pointerup" && options.eyedropper?.(event))
        handlers.sample?.(canvasX(event), canvasY(event))
      return
    }
    if (event.pointerId !== activePointer) return
    activePointer = null
    if (event.type !== "pointercancel") record(event, true)
    handlers.end()
  }

  const updateEvent = RAW_UPDATES ? "pointerrawupdate" : "pointermove"
  canvas.addEventListener("pointerdown", onPointerDown)
  canvas.addEventListener(updateEvent, onPointerUpdate as EventListener)
  canvas.addEventListener("pointerup", onPointerFinish)
  canvas.addEventListener("pointercancel", onPointerFinish)

  return () => {
    for (const pointer of [activePointer, aiming?.pointerId])
      if (pointer != null && canvas.hasPointerCapture(pointer))
        canvas.releasePointerCapture(pointer)
    activePointer = null
    aiming = null
    canvas.removeEventListener("pointerdown", onPointerDown)
    canvas.removeEventListener(updateEvent, onPointerUpdate as EventListener)
    canvas.removeEventListener("pointerup", onPointerFinish)
    canvas.removeEventListener("pointercancel", onPointerFinish)
  }
}
