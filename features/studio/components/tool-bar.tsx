"use client"

import {
  CircleDashedIcon,
  CircleIcon,
  CursorIcon,
  HexagonIcon,
  LassoIcon,
  LineSegmentIcon,
  MagicWandIcon,
  PaintBrushIcon,
  PenNibIcon,
  PolygonIcon,
  RectangleIcon,
  SelectionIcon,
} from "@phosphor-icons/react"
import type { ComponentProps, ReactNode } from "react"

import {
  isSelectionTool,
  isVectorTool,
  type SelectionTool,
  type Tool,
  type VectorTool,
} from "@/engine"
import { cn } from "@/lib/utils"

import type { RunCommand } from "../lib/studio-commands"
import { IconButton } from "./icon-button"
import { DIMMED_TOOL } from "./left-edge"
import { ToolOptions } from "./tool-options"

type BarTool<Of extends Tool> = { tool: Of; label: string; icon: ReactNode }

/** Moving the outline is on its key and in the palette, so it has no button. */
const SELECTION_TOOLS: readonly BarTool<SelectionTool>[] = [
  {
    tool: "rectSelect",
    label: "Rectangle selection tool",
    icon: <SelectionIcon />,
  },
  {
    tool: "ellipseSelect",
    label: "Ellipse selection tool",
    icon: <CircleDashedIcon />,
  },
  { tool: "lasso", label: "Lasso selection tool", icon: <LassoIcon /> },
  {
    tool: "polygonLasso",
    label: "Polygonal lasso selection tool",
    icon: <PolygonIcon />,
  },
  { tool: "magicWand", label: "Magic wand tool", icon: <MagicWandIcon /> },
]

/** As the vector apps draw them: a solid arrow for objects, a hollow for nodes. */
const VECTOR_TOOLS: readonly BarTool<VectorTool>[] = [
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
 * A row of tools, and beside it what the one in the hand has to set. The
 * settings come and go as tools are tried, so they hang off the row: the tools
 * themselves stay under the pointer.
 */
function ToolRow({
  label,
  tools,
  held,
  dimmed = false,
  runCommand,
  children,
}: {
  label: string
  tools: readonly BarTool<Tool>[]
  held: Tool
  /** None of them can act on the layer in hand. */
  dimmed?: boolean
  runCommand: RunCommand
  children: ReactNode
}) {
  return (
    <div className="relative">
      <div className={PILL}>
        <div
          role="group"
          aria-label={label}
          className={cn("flex gap-1", dimmed && DIMMED_TOOL)}
        >
          {tools.map(({ tool, label, icon }) => (
            <IconButton
              key={tool}
              label={label}
              command={`tool.${tool}`}
              side="bottom"
              size="icon-lg"
              aria-pressed={held === tool}
              onClick={() => runCommand(`tool.${tool}`)}
              className="rounded-full aria-pressed:bg-ink/8!"
            >
              {icon}
            </IconButton>
          ))}
        </div>
      </div>
      {children && (
        <div
          className={cn(
            PILL,
            "absolute top-0 left-full ml-2 py-0 max-[820px]:top-full max-[820px]:right-0 max-[820px]:left-auto max-[820px]:mt-2"
          )}
        >
          {children}
        </div>
      )}
    </div>
  )
}

/**
 * The bar at the top of the painting for what the edges have one button for,
 * or none: the selection tools while one is held, the vector tools on a vector
 * layer, and what the tool in the hand has to set. It comes with them and is no
 * edge's, so it stays while they hide. The bars of app redesign code 28 and 30
 * take its place.
 */
export function ToolBar({
  onVectorLayer,
  locked,
  ...options
}: ComponentProps<typeof ToolOptions> & {
  /** Shapes would go on the layer in hand. */
  onVectorLayer: boolean
  /** That layer takes no mark until it is unlocked. */
  locked: boolean
}) {
  const { runCommand } = options
  const { tool, selection } = options.snapshot
  const selecting = isSelectionTool(tool)
  const drawing = onVectorLayer || isVectorTool(tool)
  const settings = (isVectorTool(tool) ||
    tool === "magicWand" ||
    selection) && <ToolOptions {...options} />
  if (!selecting && !drawing && !settings) return null

  return (
    <div
      role="toolbar"
      aria-label="Tool options"
      data-testid="tool-options"
      className="flex flex-col items-center gap-2"
    >
      {drawing && (
        <ToolRow
          label="Vector tools"
          tools={VECTOR_TOOLS}
          held={tool}
          dimmed={!onVectorLayer || locked}
          runCommand={runCommand}
        >
          {!selecting && settings}
        </ToolRow>
      )}
      {selecting && (
        <ToolRow
          label="Selection tools"
          tools={SELECTION_TOOLS}
          held={tool}
          runCommand={runCommand}
        >
          {settings}
        </ToolRow>
      )}
      {!drawing && !selecting && <div className={PILL}>{settings}</div>}
    </div>
  )
}
