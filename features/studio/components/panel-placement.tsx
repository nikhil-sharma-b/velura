"use client"

import { CaretDownIcon, StackIcon } from "@phosphor-icons/react"
import {
  type ComponentProps,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
} from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import { LayerPanel } from "./layer-panel"

/**
 * Where the floating panels sit: the colour beside the tools, and one column
 * down the right edge for the layers, the brush editor and the view controls,
 * so the gaps between them come from the layout. The column itself lets
 * strokes through; only what is in it takes the pointer.
 *
 * The panels are handed in whole, as all that is known of them here is their
 * place. The layers are the exception: they fold into a tab in that column.
 */
export function PanelPlacement({
  engine,
  snapshot,
  runCommand,
  open,
  setOpen,
  color,
  brushEditor,
  brushEditorRef,
  viewControls,
}: Pick<
  ComponentProps<typeof LayerPanel>,
  "engine" | "runCommand" | "snapshot"
> & {
  open: Pick<OpenPanels, "brushEditor" | "color" | "layers">
  setOpen: SetPanelOpen<"layers">
  color: ReactNode
  brushEditor: ReactNode
  /** The docked editor, whose strip fitting the view has to avoid. */
  brushEditorRef: Ref<HTMLElement>
  viewControls: ReactNode
}) {
  /** Whichever of collapse and expand is showing; focus follows the swap. */
  const layersToggle = useRef<HTMLButtonElement>(null)
  const layersToggled = useRef(false)
  /**
   * Collapse and expand are two buttons that replace each other, so the one
   * pressed unmounts under the keyboard. Focus moves to its replacement — only
   * after a press, never on the first render.
   */
  useEffect(() => {
    if (!layersToggled.current) return
    layersToggled.current = false
    layersToggle.current?.focus()
  }, [open.layers])

  return (
    <>
      {open.color && (
        <aside className="scroll-rounded absolute top-16 left-16 z-10 max-h-[calc(100dvh-5rem)] w-72 max-w-[calc(100vw-5rem)] overflow-y-auto rounded-xl border border-studio-edge bg-studio-surface/95 shadow-xl backdrop-blur-xl">
          {color}
        </aside>
      )}
      <div
        className={cn(
          "pointer-events-none absolute top-3 right-3 bottom-3 flex max-w-[calc(100vw-6rem)] flex-col items-end gap-3",
          // The editor docks here beside the layers, so the column widens for
          // its mapping rows while it is open.
          open.brushEditor ? "w-80" : "w-72"
        )}
      >
        {/* Folded, the layers leave a labelled tab where their header was, so
            the control and the panel it restores read as one thing, and the
            brush editor below cannot be mistaken for what it opens. */}
        {!open.layers && (
          <Button
            ref={layersToggle}
            variant="secondary"
            size="sm"
            aria-expanded={false}
            aria-label="Expand layers"
            onClick={() => {
              layersToggled.current = true
              setOpen("layers", true)
            }}
            className="pointer-events-auto h-10 shrink-0 gap-2 rounded-xl border border-studio-edge bg-studio-surface/88 px-3 text-xs font-semibold tracking-wide uppercase shadow-xl backdrop-blur-xl"
          >
            <StackIcon />
            Layers
            <CaretDownIcon />
          </Button>
        )}
        {open.layers && (
          <aside
            className={cn(
              "scroll-rounded pointer-events-auto flex min-h-0 w-full flex-col overflow-y-auto rounded-xl border border-studio-edge bg-studio-surface/88 shadow-xl backdrop-blur-xl",
              // The layers keep their height and the editor below them scrolls,
              // up to half the column so a long stack cannot crowd the editor
              // out.
              open.brushEditor ? "max-h-1/2 shrink-0" : "shrink"
            )}
          >
            <LayerPanel
              engine={engine}
              snapshot={snapshot}
              collapseRef={layersToggle}
              runCommand={runCommand}
              onCollapse={() => {
                layersToggled.current = true
                setOpen("layers", false)
              }}
            />
          </aside>
        )}
        {/* The eraser has no editor, so the editor steps aside while it is in
            the hand: the next stroke would not use the brush it shows. */}
        {open.brushEditor && snapshot.tool !== "eraser" && (
          <aside
            ref={brushEditorRef}
            className="scroll-rounded pointer-events-auto flex min-h-0 w-full shrink flex-col overflow-y-auto rounded-xl border border-studio-edge bg-studio-surface/88 shadow-xl backdrop-blur-xl"
          >
            {brushEditor}
          </aside>
        )}
        {viewControls}
      </div>
    </>
  )
}
