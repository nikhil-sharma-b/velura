"use client"

import { useMemo } from "react"

import type { Engine, EngineSnapshot } from "@/engine"
import type { Brush } from "@/engine/brush/brush"

import { brushCommand, isBrushEdited } from "../lib/brush-draft"
import { readTipFiles } from "../lib/brush-import"
import { setForNewBrush } from "../lib/brush-shelf"
import type { BrushLibraryState, BrushStore } from "../lib/brush-store"
import { decodeImage, readFiles, readTextureFile } from "../lib/texture-import"
import { BrushEditor } from "./brush-editor"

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
  problem,
  onProblem,
  onClose,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<EngineSnapshot, "brush" | "textures">
  library: BrushLibraryState
  brushStore: BrushStore
  /** The brush as it was last saved, which the one in the hand may be ahead of. */
  savedBrush: Brush
  onSavedBrush(brush: Brush): void
  /** Why the last attempt to keep a brush failed, if it did. */
  problem: string | null
  onProblem(problem: string | null): void
  onClose(): void
}) {
  const textureNames = useMemo(
    () =>
      new Map(library.textures.map((texture) => [texture.id, texture.name])),
    [library.textures]
  )
  return (
    <BrushEditor
      brush={snapshot.brush}
      textures={snapshot.textures}
      textureNames={textureNames}
      edited={isBrushEdited(savedBrush, snapshot.brush)}
      onClose={onClose}
      onEdit={(next) => void engine.dispatch(brushCommand(next))}
      onImportTexture={async (files, kind) => {
        const tip =
          kind === "tip"
            ? await readTipFiles(await readFiles(files), decodeImage)
            : undefined
        const texture = tip?.texture ?? (await readTextureFile(files[0]))
        const id = await brushStore.saveTexture(
          tip?.name ?? files[0].name.replace(/\.[^.]+$/, ""),
          texture
        )
        // Registered here as well as by the sync effect, so the texture is
        // selectable in the editor that imported it rather than only once the
        // store has answered.
        await engine.dispatch({
          type: "registerTexture",
          id,
          texture,
        })
        return { id, selection: tip?.selection }
      }}
      problem={problem}
      onSave={() => {
        const working = snapshot.brush
        const stored = library.brushes.find((brush) => brush.id === working.id)
        onProblem(null)
        // A built-in has no row to write over, so saving an edit to one keeps
        // it and creates the artist's own brush beside it — which is what makes
        // a shipped brush a starting point rather than a dead end.
        const write: Promise<Brush> = stored
          ? brushStore.update(stored.id, working).then(() => working)
          : brushStore
              .save(working.name, setForNewBrush(stored), working)
              .then(async (id) => {
                // The brush in the hand becomes the brush that was saved, id
                // and all: without that, the editor would go on measuring it
                // against something it no longer is and call a saved brush
                // unsaved.
                const next = { ...working, id }
                await engine.dispatch(brushCommand(next))
                return next
              })
        void write.then(onSavedBrush, (error: unknown) =>
          onProblem(
            error instanceof Error
              ? error.message
              : "That brush could not be saved."
          )
        )
      }}
      onRevert={() => void engine.dispatch(brushCommand(savedBrush))}
    />
  )
}
