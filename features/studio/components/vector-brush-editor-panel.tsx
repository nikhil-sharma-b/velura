"use client"

import { useMemo, useState } from "react"

import { DEFAULT_BRUSH_SET } from "@/convex/lib/brush"
import type { Engine, EngineSnapshot } from "@/engine"
import {
  BUILTIN_VECTOR_BRUSHES,
  type VectorBrush,
} from "@/engine/brush/vector-brush"
import { toast } from "@/lib/toast"

import { copyName } from "../lib/brush-shelf"
import { isNewBrush } from "../lib/vector-brush-draft"
import type {
  VectorBrushLibrary,
  VectorBrushStore,
} from "../lib/vector-brush-store"
import { sayNotSaved } from "./brush-editor-panel"
import { VectorBrushEditor } from "./vector-brush-editor"

/**
 * The brush editor on the vector brush in the hand: every edit draws at once,
 * and nothing is kept in the library until the artist saves it. Shapes already
 * drawn hold their own copy of the brush, so none of this reaches them.
 */
export function VectorBrushEditorPanel({
  engine,
  snapshot,
  library,
  store,
  onClose,
  onEscape,
}: {
  engine: Pick<Engine, "dispatch" | "getSnapshot">
  snapshot: Pick<EngineSnapshot, "vectorBrush">
  library: VectorBrushLibrary
  store: VectorBrushStore
  onClose(): void
  onEscape(): void
}) {
  const working = snapshot.vectorBrush
  const builtin = BUILTIN_VECTOR_BRUSHES.find(({ id }) => id === working.id)
  const own = library.brushes.find(({ id }) => id === working.id)
  const origin = builtin
    ? "builtin"
    : own
      ? "own"
      : isNewBrush(working)
        ? "new"
        : "gone"
  // What one with nothing saved is measured against: it as first seen.
  const [first, setFirst] = useState(working)
  if (first.id !== working.id) setFirst(working)
  const saved = builtin ?? (own ? { ...own.brush, name: own.name } : first)
  // It may have been renamed in the library while it was in the hand. The same
  // brush until something of it changes, which a refusal in the sheet goes by.
  const name = own?.name ?? working.name
  const brush = useMemo(
    () => (name === working.name ? working : { ...working, name }),
    [working, name]
  )
  // A brush newly made opens the sheet afresh, on what was made of its shapes.
  // Saving it is no reason to.
  const [sheet, setSheet] = useState(origin === "new" ? working.id : "")
  if (origin === "new" && sheet !== working.id) setSheet(working.id)

  const hold = (next: VectorBrush) =>
    engine.dispatch({ type: "setVectorBrush", brush: next }).catch(() => {
      toast.error("That setting could not be applied.")
    })
  /** Whether the brush something was done for is the one in the hand still. */
  const isInHand = () => engine.getSnapshot().vectorBrush.id === working.id

  /** Keeps a copy, which is then the brush in the hand. */
  async function keep(name: string, set: string) {
    try {
      const id = await store.save(name, set, { ...brush, name })
      // Only what it is called: it may have been edited since.
      if (isInHand())
        await hold({ ...engine.getSnapshot().vectorBrush, id, name })
    } catch (error) {
      sayNotSaved(error)
    }
  }

  return (
    <VectorBrushEditor
      key={sheet}
      brush={brush}
      saved={saved}
      origin={origin}
      onClose={onClose}
      onEscape={onEscape}
      onEdit={hold}
      onSave={async () => {
        if (origin === "new") return keep(brush.name, DEFAULT_BRUSH_SET)
        try {
          await store.update(brush.id, brush)
        } catch (error) {
          sayNotSaved(error)
        }
      }}
      onSaveAsNew={() =>
        keep(
          copyName(
            brush.name,
            library.brushes.map((each) => each.name)
          ),
          own?.set ?? DEFAULT_BRUSH_SET
        )
      }
    />
  )
}
