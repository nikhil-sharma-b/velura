"use client"

import { useMemo } from "react"

import type { Engine, EngineSnapshot } from "@/engine"
import type { Brush } from "@/engine/brush/brush"
import { toast } from "@/lib/toast"

import {
  type BrushEdit,
  brushCommand,
  editBrush,
  NEW_GRAIN,
} from "../lib/brush-draft"
import { readTipFiles } from "../lib/brush-import"
import { newBrushFrom, resolveLibraryBrush } from "../lib/brush-shelf"
import type { BrushLibraryState, BrushStore } from "../lib/brush-store"
import { decodeImage, readFiles, readTextureFile } from "../lib/texture-import"
import { BrushEditor } from "./brush-editor"

/** An hour's work may be in the brush, so a failure stays until it is read. */
const sayNotSaved = (error: unknown) =>
  toast.error(
    error instanceof Error ? error.message : "That brush could not be saved."
  )

/**
 * The brush editor on the brush in the hand: every edit paints at once, and
 * nothing is kept in the library until the artist saves it.
 */
export function BrushEditorPanel({
  engine,
  snapshot,
  library,
  brushStore,
  savedBrush,
  onSavedBrush,
  onClose,
  onEscape,
}: {
  engine: Pick<Engine, "dispatch" | "getSnapshot">
  snapshot: Pick<EngineSnapshot, "brush" | "textures">
  library: BrushLibraryState
  brushStore: BrushStore
  /** The brush as it was last saved, which the one in the hand may be ahead of. */
  savedBrush: Brush
  onSavedBrush(brush: Brush): void
  onClose(): void
  /** Escape, pressed in the editor: something in front of it may go first. */
  onEscape(): void
}) {
  const own = useMemo(
    () => new Map(library.textures.map((texture) => [texture.id, texture])),
    [library.textures]
  )
  const { id } = snapshot.brush
  const origin = useMemo(() => {
    const entry = resolveLibraryBrush(id, library.brushes)
    return !entry ? "gone" : entry.builtin ? "builtin" : "own"
  }, [id, library.brushes])
  /** Whether the brush something was done for is the one in the hand still. */
  const inHand = (brush: Brush) => engine.getSnapshot().brush.id === brush.id

  return (
    <BrushEditor
      brush={snapshot.brush}
      saved={savedBrush}
      origin={origin}
      textures={snapshot.textures}
      own={own}
      onClose={onClose}
      onEscape={onEscape}
      onEdit={(next) => void engine.dispatch(brushCommand(next))}
      onImportTexture={async (files, kind) => {
        const meantFor = snapshot.brush
        const tip =
          kind === "tip"
            ? await readTipFiles(await readFiles(files), decodeImage)
            : undefined
        const texture = tip?.texture ?? (await readTextureFile(files[0]))
        const textureId = await brushStore.saveTexture(
          tip?.name ?? files[0].name.replace(/\.[^.]+$/, ""),
          texture
        )
        // Registered here as well as by the sync effect, so the texture is
        // selectable in the editor that imported it rather than only once the
        // store has answered.
        await engine.dispatch({
          type: "registerTexture",
          id: textureId,
          texture,
        })
        // A picture takes a while to read and to store, and the pen does not
        // wait for it: it goes on the brush as that is by now, and on no other.
        // Named only here, as one the store did not have would be a brush
        // pointing at nothing on the next machine.
        if (!inHand(meantFor)) return
        const { brush } = engine.getSnapshot()
        const edit: BrushEdit = tip
          ? {
              shape: {
                tipTextureId: textureId,
                // A hose says how it picks a cell; a set of PNGs does not.
                tipSelection: tip.selection,
              },
            }
          : { grain: { ...NEW_GRAIN, ...brush.grain, textureId } }
        await engine.dispatch(brushCommand(editBrush(brush, edit)))
      }}
      onSave={async () => {
        const working = snapshot.brush
        try {
          await brushStore.update(working.id, working)
          if (inHand(working)) onSavedBrush(working)
        } catch (error) {
          sayNotSaved(error)
        }
      }}
      onSaveAsNew={async () => {
        const working = snapshot.brush
        const { name, set } = newBrushFrom(working, library.brushes)
        try {
          const id = await brushStore.save(name, set, { ...working, name })
          if (!inHand(working)) return
          // The brush in the hand becomes the one that was saved, or the
          // editor would go on measuring it against the one it came from. Only
          // what it is called: it may have been edited since.
          await engine.dispatch({ type: "setBrush", id, name })
          onSavedBrush({ ...working, id, name })
        } catch (error) {
          sayNotSaved(error)
        }
      }}
    />
  )
}
