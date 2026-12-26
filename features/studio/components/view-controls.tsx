"use client"

import { CornersOutIcon } from "@phosphor-icons/react"

import { type Engine, type EngineSnapshot, MAX_ZOOM, MIN_ZOOM } from "@/engine"

import type { RunCommand } from "../lib/studio-commands"
import { IconButton } from "./icon-button"
import { NumberField } from "./slider-setting"

/**
 * How large the painting is seen, and the way back to the whole of it. Turning
 * and flipping it, and zooming by steps, are on the keys and in the palette.
 */
export function ViewControls({
  engine,
  view,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  view: EngineSnapshot["view"]
  runCommand: RunCommand
}) {
  return (
    <div
      role="group"
      aria-label="View controls"
      className="flex items-center gap-3"
    >
      {/* Typed as a percentage, dispatched as a factor: the view only knows
          how to scale by a ratio, and the ratio that lands on the asked-for
          zoom is that zoom over the current one. */}
      <NumberField
        label="Zoom level"
        value={view.zoom * 100}
        min={MIN_ZOOM * 100}
        max={MAX_ZOOM * 100}
        step={1}
        decimals={0}
        unit="%"
        className="w-10 border-transparent bg-transparent text-ink-2 hover:border-hairline"
        onCommit={(percent) =>
          void engine.dispatch({
            type: "zoomView",
            factor: percent / 100 / view.zoom,
          })
        }
      />
      <IconButton
        label="Fit canvas to window"
        command="view.fit"
        side="top"
        onClick={() => runCommand("view.fit")}
      >
        <CornersOutIcon />
      </IconButton>
    </div>
  )
}
