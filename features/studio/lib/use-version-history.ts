"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { Engine, RestorePoint } from "@/engine"
import { toast } from "@/lib/toast"

/** What is under way. Only one thing is at a time. */
type Doing =
  | { is: "opening"; id: string }
  /** The version is going, and the document as it is comes back. */
  | { is: "leaving" }
  | { is: "restoring" }

type State = Readonly<{
  /** Newest first, once they have come. */
  points: readonly RestorePoint[] | null
  /** They were asked for and did not come. */
  unlisted: boolean
  /** When they came, which "Today" and the rest are said from. */
  now: number
  /** The document as it is, as the points' own pictures show them. */
  picture: ArrayBuffer | undefined
  doing: Doing | null
  /** The version on the canvas in place of the document as it is. */
  shown: RestorePoint | null
  /** The one that would not open, which its row says. */
  failed: string | null
  /** Whether restoring has been asked for, and has to be answered. */
  asking: "no" | "asked" | "failed"
}>

const AT_FIRST: State = {
  points: null,
  unlisted: false,
  now: 0,
  picture: undefined,
  doing: null,
  shown: null,
  failed: null,
  asking: "no",
}

export type VersionHistory = State &
  Readonly<{
    /** Puts a version on the canvas, in place of another if one is there. */
    preview(point: RestorePoint): void
    /** Brings the document back as it is. */
    backToNow(): Promise<void>
    ask(): void
    dontRestore(): void
    /** Keeps the version on the canvas; the document as it is goes to a version. */
    restore(): Promise<void>
    /** Brings the document back if need be, and then lets the panel go. */
    close(): Promise<void>
    /**
     * For a canvas about to go: what has to land before its engine does, or
     * nothing. A version left on trial would be lost with it, and one being
     * restored half saved.
     */
    leave(engine: Engine): Promise<unknown> | null
  }>

/**
 * The way back into the document's own past (§9.4): its restore points, and
 * the one being looked at. A version is applied by the engine on trial, so the
 * artist looks at the real thing at full size; restoring keeps it, as one step
 * to undo, and everything else takes it back.
 */
export function useVersionHistory({
  engine,
  previewing,
  saved,
  open,
  onClose,
}: {
  engine: Engine | null
  /** `EngineSnapshot.previewingVersion`. */
  previewing: boolean
  /** The account has the document as it is, and so the point that says so. */
  saved: boolean
  /** Whether the panel is up. */
  open: boolean
  onClose(): void
}): VersionHistory {
  const [state, setState] = useState(AT_FIRST)
  const change = useCallback(
    (next: Partial<State>) => setState((was) => ({ ...was, ...next })),
    []
  )
  const underWay = useRef<{ is: Doing["is"]; done: Promise<void> } | null>(null)

  // Another document's canvas has a past of its own.
  const [of, setOf] = useState(engine)
  if (of !== engine) {
    setOf(engine)
    setState(AT_FIRST)
  }
  // Opened again, the panel says nothing of the last time.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (state.failed) change({ failed: null })
  }
  // A graphics device that is lost takes the trial with it.
  if (state.shown && !previewing && !state.doing)
    change({ shown: null, asking: "no" })

  // A sync that lands while the panel is up leaves a point behind, and the
  // document as it is may have changed by then. Not as a version comes and
  // goes: one that would not open has its row to say so on.
  const following = open ? engine : null
  useEffect(() => {
    if (!following) return
    let current = true
    following.restorePoints().then(
      (points) => {
        if (current)
          setState((was) => ({
            ...was,
            points,
            unlisted: false,
            now: Date.now(),
            failed: points.some(({ id }) => id === was.failed)
              ? was.failed
              : null,
          }))
      },
      () => {
        if (current) change({ unlisted: true })
      }
    )
    // It is read from the canvas at once, so it holds whatever opens next.
    following.documentPicture().then(
      (picture) => change({ picture: picture.buffer as ArrayBuffer }),
      () => {
        // Its row goes without.
      }
    )
    return () => {
      current = false
    }
  }, [following, saved, change])

  /** Does one thing, unless another is under way. */
  function start(doing: Doing, work: () => Promise<void>): Promise<void> {
    if (underWay.current) return underWay.current.done
    change({ doing })
    const done = work().finally(() => {
      underWay.current = null
      change({ doing: null })
    })
    underWay.current = { is: doing.is, done }
    return done
  }

  function takeBack(from: Engine) {
    return start({ is: "leaving" }, async () => {
      // Only a canvas already torn down fails here, and it took the trial
      // with it.
      await from.revertRestore().catch(() => {})
      change({ shown: null, failed: null, asking: "no" })
    })
  }

  async function backToNow() {
    if (engine && state.shown) await takeBack(engine)
    else if (state.failed) change({ failed: null })
  }

  return {
    ...state,
    preview(point) {
      if (!engine || state.shown?.id === point.id) return
      void start({ is: "opening", id: point.id }, async () => {
        change({ failed: null })
        // It rejects for a version it cannot fetch: out of reach offline, or
        // thinned out since the list was read.
        const opened = await engine.restoreVersion(point.id).catch(() => false)
        change(opened ? { shown: point } : { failed: point.id })
      })
    },
    backToNow,
    ask() {
      if (!underWay.current) change({ asking: "asked" })
    },
    dontRestore() {
      if (!underWay.current) change({ asking: "no" })
    },
    async restore() {
      if (!engine || underWay.current) return
      await start({ is: "restoring" }, async () => {
        try {
          const { synced } = await engine.keepRestore()
          change({ shown: null, asking: "no" })
          onClose()
          if (!synced)
            toast.info(
              "Restored on this device. It will reach your other devices once the connection is back.",
              { id: "restored" }
            )
        } catch {
          // Still on the canvas and still on trial, so nothing is lost.
          change({ asking: "failed" })
        }
      })
    },
    async close() {
      // Not while a version is being opened or taken back: the first would
      // land after the panel had gone with nothing left to take it back, and
      // the second is already on its way.
      if (underWay.current) return
      await backToNow()
      onClose()
    },
    leave(from) {
      const { current } = underWay
      // One still opening has changed nothing yet, or is undone with the engine.
      if (current) return current.is === "opening" ? null : current.done
      return from.canRevertRestore() ? takeBack(from) : null
    },
  }
}
