"use client"

import {
  CircleIcon,
  CursorIcon,
  HexagonIcon,
  LineSegmentIcon,
  PaintBrushIcon,
  PenNibIcon,
  RectangleIcon,
} from "@phosphor-icons/react"
import type { ComponentProps, ReactNode } from "react"

import { isSelectionTool, isVectorTool, type VectorTool } from "@/engine"
import { cn } from "@/lib/utils"

import { IconButton } from "./icon-button"
import { DIMMED_TOOL } from "./left-edge"
import { SelectionBar } from "./selection-bar"
import { ToolOptions } from "./tool-options"

type BarTool = { tool: VectorTool; label: string; icon: ReactNode }

/** As the vector apps draw them: a solid arrow for objects, a hollow for nodes. */
const VECTOR_TOOLS: readonly BarTool[] = [
  {
    tool: "objectSelect",
    label: "Object selection tool",
    icon: <CursorIcon weight="fill" />,
  },
  { tool: "node", label: "Node tool", icon: <CursorIcon /> },
  { tool: "pen", label: "Pen tool", icon: <PenNibIcon /> },
  { tool: "pressure", label: "Vector brush tool", icon: <PaintBrushIcon /> },
  { tool: "rectangle", label: "Rectangle tool", icon: <RectangleIcon /> },
  { tool: "ellipse", label: "Ellipse tool", icon: <CircleIcon /> },
  { tool: "polygon", label: "Polygon tool", icon: <HexagonIcon /> },
  { tool: "line", label: "Line tool", icon: <LineSegmentIcon /> },
]

const PILL =
  "pointer-events-auto flex min-h-11.5 items-center gap-1 rounded-xl raised px-1.5 py-1"

/**
 * The bar at the top of the painting for the tool in the hand: the selection
 * tools while one is held, else the vector tools on a vector layer. It comes
 * with them and is no edge's, so it stays while they hide. The bar of app
 * redesign code 30 takes the vector tools' place.
 */
export function ToolBar({
  onVectorLayer,
  locked,
  mode,
  whyNoFeather,
  ...options
}: ComponentProps<typeof ToolOptions> &
  Pick<
    ComponentProps<typeof SelectionBar>,
    "mode" | "snapshot" | "whyNoFeather"
  > & {
    /** Shapes would go on the layer in hand. */
    onVectorLayer: boolean
    /** That layer takes no mark until it is unlocked. */
    locked: boolean
  }) {
  const { engine, snapshot, runCommand } = options
  const { tool } = snapshot
  if (isSelectionTool(tool))
    return (
      <SelectionBar
        engine={engine}
        snapshot={snapshot}
        mode={mode}
        whyNoFeather={whyNoFeather}
        runCommand={runCommand}
      />
    )
  if (!onVectorLayer && !isVectorTool(tool)) return null

  return (
    <div role="toolbar" aria-label="Tool options" className="relative">
      <div className={PILL}>
        <div
          role="group"
          aria-label="Vector tools"
          className={cn(
            "flex gap-1",
            (!onVectorLayer || locked) && DIMMED_TOOL
          )}
        >
          {VECTOR_TOOLS.map(({ tool: id, label, icon }) => (
            <IconButton
              key={id}
              label={label}
              command={`tool.${id}`}
              side="bottom"
              size="icon-lg"
              aria-pressed={tool === id}
              onClick={() => runCommand(`tool.${id}`)}
              className="rounded-full aria-pressed:bg-ink/8!"
            >
              {icon}
            </IconButton>
          ))}
        </div>
      </div>
      {/* It comes and goes as tools are tried, so it hangs off the tools, which
          stay under the pointer. */}
      {isVectorTool(tool) && (
        <div
          className={cn(
            PILL,
            "absolute top-0 left-full ml-2 py-0 max-[820px]:top-full max-[820px]:right-0 max-[820px]:left-auto max-[820px]:mt-2"
          )}
        >
          <ToolOptions {...options} />
        </div>
      )}
    </div>
  )
}
