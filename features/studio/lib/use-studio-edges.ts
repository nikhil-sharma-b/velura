"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"

import {
  type Edge,
  EDGES,
  edgesWithin,
  pinEdge,
  stripAt,
  usePinnedEdges,
} from "./studio-edges"

/** How long the pen rests by an edge before it shows: `--transition-delay-edge`. */
const DWELL_MS = 400
/** How far a held finger may drift, in CSS px, before it is a stroke. */
const HELD_STILL = 8

/** What each edge shows for. None of it outlives the page; the pins do. */
type Showing = Readonly<{
  /** The pointer rested by these, and has not gone back to the canvas. */
  rested: readonly Edge[]
  /** Asked for by the key or a held finger, until the next stroke. */
  called: readonly Edge[]
  /** The keyboard's focus is in this one. */
  focused: Edge | null
  /** The key has put the pinned edges away as well. */
  pinsAway: boolean
  /** They went for a stroke, so at once rather than fading. */
  cut: boolean
}>

const AT_FIRST: Showing = {
  rested: [],
  called: [],
  focused: null,
  pinsAway: false,
  cut: false,
}

const withEdge = (edges: readonly Edge[], edge: Edge) =>
  edges.includes(edge) ? edges : [...edges, edge]

const edgeOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>("[data-edge]") : null

/** Whether something opened from an edge, a popover or a dialog, is still up. */
const hasOpened = (edge: Element) => !!edge.querySelector('[data-state="open"]')

const hasKeyboardFocus = (edge: Element) =>
  !!edge.querySelector(":focus-visible")

/** Lets go of a control that is going out of sight, so that no key works it. */
function dropFocus(staying: (edge: Edge) => boolean) {
  const focused = document.activeElement
  const edge = edgeOf(focused)?.dataset.edge as Edge | undefined
  if (edge && !staying(edge) && focused instanceof HTMLElement) focused.blur()
}

export type StudioEdges = Readonly<{
  shown: Readonly<Record<Edge, boolean>>
  pinned: Readonly<Record<Edge, boolean>>
  cut: boolean
  /** In zen, the key has every edge back for a moment. */
  peeking: boolean
  togglePin(edge: Edge): void
  /** Shows every edge, or with them all showing hides them all. */
  toggleAll(): void
  /** Keeps an edge for as long as the pointer that has come to it stays. */
  linger(edge: Edge): void
}>

/**
 * Which edges of the studio show their tools, and why (app redesign 02): the
 * pen or mouse rests by one with nothing pressed, a finger is held there, the
 * keyboard's focus is in it, the key asked for them all, or it is pinned.
 *
 * Listened for on the window, as a stroke that starts on the canvas is
 * captured by it and the edges are not in its way.
 */
export function useStudioEdges({
  studio,
  canvas,
  inset,
  zen,
  held,
  paints,
}: {
  /** What the edges are the edges of; only what is in it counts as resting. */
  studio: HTMLElement | null
  canvas: HTMLCanvasElement | null
  /** What the rulers take off the top and left. */
  inset: number
  /** Every edge is away, pinned ones too, and only the key shows them. */
  zen: boolean
  /** Edges that have to stay, whatever else, for what they opened or say. */
  held: Readonly<Partial<Record<Edge, boolean>>>
  /** Whether a press on the canvas starts a stroke, rather than a pan or pick. */
  paints(event: PointerEvent): boolean
}): StudioEdges {
  const pins = usePinnedEdges()
  const [showing, setShowing] = useState(AT_FIRST)
  /** Apart from `showing`, which zen leaves as it was. */
  const [peeking, setPeeking] = useState(false)
  if (peeking && !zen) setPeeking(false)
  /** `held` came in the middle of a stroke, and waits for it to end. */
  const [heldBack, setHeldBack] = useState(false)

  /** Whether an edge shows with nobody reaching for it. */
  const stays = (edge: Edge) =>
    !zen &&
    ((!!held[edge] && !heldBack) || (pins.includes(edge) && !showing.pinsAway))
  const isShown = (edge: Edge) =>
    zen
      ? peeking
      : stays(edge) ||
        showing.rested.includes(edge) ||
        showing.called.includes(edge) ||
        showing.focused === edge

  const current = { inset, isShown, paints, showing, stays }
  const latest = useRef(current)
  useEffect(() => {
    latest.current = current
  })
  /** A stroke is in flight: nothing is revealed until it ends. */
  const painting = useRef(false)
  const holding = EDGES.filter((edge) => held[edge]).join()
  // Before the edge it would reveal is painted.
  useLayoutEffect(() => {
    if (holding && painting.current) setHeldBack(true)
  }, [holding])

  useEffect(() => {
    if (!studio || !canvas) return
    // Measured as the studio changes size, never as the pointer moves: a
    // stroke moves it several times a frame.
    let box = studio.getBoundingClientRect()
    const observer = new ResizeObserver(() => {
      box = studio.getBoundingClientRect()
    })
    observer.observe(studio)

    /** An edge about to be revealed, for as long as the pointer stays by it. */
    let waiting: { edge: Edge; timer: number } | null = null
    /**
     * A finger's press in a strip, kept from the canvas until it is clear that
     * it does not ask for the edge. A press can do more than start a mark, end
     * a path or drop a selection, and not all of that can be taken back.
     */
    let kept: PointerEvent | null = null
    let givingBack = false
    /** The strip a press ended in: it has to be left before resting counts. */
    let spent: Edge | null = null
    const donePainting = () => {
      painting.current = false
      setHeldBack(false)
    }

    const at = (event: PointerEvent) => ({ x: event.clientX, y: event.clientY })
    const strip = (event: PointerEvent) =>
      stripAt(at(event), box, latest.current.inset)
    const stopWaiting = () => {
      if (waiting) window.clearTimeout(waiting.timer)
      waiting = null
      kept = null
    }
    /** Hands the canvas the press after all: a stroke, a tap or a pinch. */
    const giveBack = () => {
      const press = kept
      stopWaiting()
      if (!press) return
      givingBack = true
      canvas.dispatchEvent(new PointerEvent(press.type, press))
      givingBack = false
    }
    const waitFor = (edge: Edge, then: () => void) => {
      stopWaiting()
      waiting = {
        edge,
        timer: window.setTimeout(() => {
          waiting = null
          kept = null
          then()
        }, DWELL_MS),
      }
    }

    /** Hides what the pointer has gone from, and what focus was closed out of. */
    const settle = (event: PointerEvent) => {
      const { showing, stays } = latest.current
      const { rested, focused } = showing
      if (!rested.length && !focused) return
      const element = (edge: Edge) =>
        studio.querySelector(`[data-edge="${edge}"]`)
      const inUse = (edge: Edge) => {
        const controls = element(edge)
        return !!controls && (hasOpened(controls) || hasKeyboardFocus(controls))
      }
      const near = edgesWithin(at(event), box, latest.current.inset)
      const left = rested.filter(
        (edge) =>
          !near.includes(edge) &&
          !element(edge)?.contains(event.target as Node) &&
          !inUse(edge)
      )
      const unfocused = focused && !inUse(focused) ? focused : null
      if (!left.length && !unfocused) return
      dropFocus((edge) => !left.includes(edge) || stays(edge))
      setShowing((was) => ({
        ...was,
        rested: was.rested.filter((edge) => !left.includes(edge)),
        focused: was.focused === unfocused ? null : was.focused,
        cut: false,
      }))
    }

    const onMove = (event: PointerEvent) => {
      if (zen) return
      if (event.pointerType === "touch") {
        if (
          kept?.pointerId === event.pointerId &&
          Math.hypot(
            event.clientX - kept.clientX,
            event.clientY - kept.clientY
          ) > HELD_STILL
        )
          giveBack()
        return
      }
      if (event.buttons !== 0) return stopWaiting()
      const inStudio =
        event.target instanceof Node && studio.contains(event.target)
      const by = inStudio ? strip(event) : null
      if (by !== spent) spent = null
      if (!by || by === spent || latest.current.isShown(by)) stopWaiting()
      else if (waiting?.edge !== by)
        waitFor(by, () =>
          setShowing((was) => ({
            ...was,
            rested: withEdge(was.rested, by),
            cut: false,
          }))
        )
      settle(event)
    }

    const onDown = (event: PointerEvent) => {
      if (givingBack) return
      // Before the canvas hears of this one: a second finger makes a pinch.
      giveBack()
      if (event.target !== canvas || !latest.current.paints(event)) return
      painting.current = true
      const { stays } = latest.current
      setShowing((was) =>
        was.rested.length || was.called.length || was.focused
          ? { ...was, rested: [], called: [], focused: null, cut: true }
          : was
      )
      setPeeking(false)
      // After, as letting go of the focus is a fade when nothing else is.
      dropFocus(stays)
      const by = event.pointerType === "touch" && !zen ? strip(event) : null
      if (!by || stays(by)) return
      waitFor(by, () => {
        donePainting()
        setShowing((was) => ({
          ...was,
          called: withEdge(was.called, by),
          cut: false,
        }))
      })
      kept = event
      event.stopPropagation()
      event.preventDefault()
    }

    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch") spent = strip(event)
      else if (kept?.pointerId === event.pointerId) {
        if (event.type === "pointerup") giveBack()
        else stopWaiting()
      }
      if (!event.isPrimary || !painting.current) return
      donePainting()
      showFocused(document.activeElement)
    }
    /** The pointer left the window, or the pen went out of reach. */
    const onLeave = () => {
      stopWaiting()
      spent = null
    }

    /** Shows the edge the keyboard is in, once no stroke is in flight. */
    const showFocused = (target: EventTarget | null) => {
      const edge = edgeOf(target)?.dataset.edge as Edge | undefined
      if (painting.current || !edge) return
      if (!(target as Element).matches(":focus-visible")) return
      setShowing((was) =>
        was.focused === edge ? was : { ...was, focused: edge, cut: false }
      )
    }
    const onFocusIn = (event: FocusEvent) => showFocused(event.target)
    const onFocusOut = (event: FocusEvent) => {
      const left = edgeOf(event.target)
      // What it opened took the focus, and gives it back when it closes.
      if (!left || edgeOf(event.relatedTarget) === left || hasOpened(left))
        return
      setShowing((was) =>
        was.focused === left.dataset.edge ? { ...was, focused: null } : was
      )
    }

    const page = document.documentElement
    window.addEventListener("pointermove", onMove, true)
    window.addEventListener("pointerdown", onDown, true)
    window.addEventListener("pointerup", onUp, true)
    window.addEventListener("pointercancel", onUp, true)
    page.addEventListener("pointerleave", onLeave)
    studio.addEventListener("focusin", onFocusIn)
    studio.addEventListener("focusout", onFocusOut)
    return () => {
      stopWaiting()
      donePainting()
      observer.disconnect()
      window.removeEventListener("pointermove", onMove, true)
      window.removeEventListener("pointerdown", onDown, true)
      window.removeEventListener("pointerup", onUp, true)
      window.removeEventListener("pointercancel", onUp, true)
      page.removeEventListener("pointerleave", onLeave)
      studio.removeEventListener("focusin", onFocusIn)
      studio.removeEventListener("focusout", onFocusOut)
    }
  }, [studio, canvas, zen])

  const each = (of: (edge: Edge) => boolean) => ({
    left: of("left"),
    top: of("top"),
    right: of("right"),
    bottom: of("bottom"),
  })

  return {
    shown: each(isShown),
    pinned: each((edge) => pins.includes(edge)),
    cut: showing.cut,
    peeking,
    togglePin(edge) {
      const pin = !pins.includes(edge)
      pinEdge(edge, pin)
      setShowing((was) => ({
        ...was,
        // A pin says the edge stays, so the key no longer has it put away.
        // Unpinned, it stays under the pointer that unpinned it.
        pinsAway: was.pinsAway && !pin,
        rested: pin ? was.rested : withEdge(was.rested, edge),
        cut: false,
      }))
    },
    toggleAll() {
      if (painting.current) return
      if (zen) {
        setPeeking(!peeking)
        if (peeking) dropFocus(() => false)
        return
      }
      const hide = EDGES.every(isShown)
      setShowing((was) =>
        hide
          ? { ...AT_FIRST, pinsAway: true }
          : { ...was, called: EDGES, pinsAway: false, cut: false }
      )
      if (hide) dropFocus((edge) => !!held[edge])
    },
    linger: (edge) =>
      setShowing((was) => ({
        ...was,
        rested: withEdge(was.rested, edge),
        cut: false,
      })),
  }
}
