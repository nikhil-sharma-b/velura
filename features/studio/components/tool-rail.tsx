"use client"

import {
  ArrowsOutCardinalIcon,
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
  SlidersIcon,
} from "@phosphor-icons/react"
import { type ComponentProps, type ReactNode, type Ref, useState } from "react"

import type {
  Engine,
  EngineSnapshot,
  LayerSummary,
  SelectionTool,
  Tool,
  VectorTool,
} from "@/engine"
import { KeybindHint } from "@/features/commands/components/keybind-hint"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import { returnFocusForKeysOnly } from "@/lib/input-modality"
import { cn } from "@/lib/utils"

import { type RunCommand, studioCommands } from "../lib/studio-commands"
import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import {
  BrushIcon,
  EraserToolIcon,
  ShapeEraserIcon,
  SmudgeToolIcon,
} from "./brush-icon"
import { IconButton } from "./icon-button"
import { MenuNotch } from "./menu-notch"
import { Popover as PopoverPrimitive } from "./popover"

function RailAction({
  side = "right",
  className,
  ...props
}: ComponentProps<typeof IconButton>) {
  return (
    <IconButton
      {...props}
      side={side}
      className={cn("rounded-lg", className)}
    />
  )
}

type FamilyMember = {
  tool: SelectionTool
  label: string
  /** How a sibling's tooltip names it, mid-sentence. */
  name: string
  icon: ReactNode
}

/**
 * The vector tools' rail buttons, in rail order and drawn as the vector apps
 * artists know draw them: first the two arrows that act on what is drawn — a
 * solid one picks objects and a hollow one their points, as in Illustrator —
 * then the freehand tools, the pen and the brush, then the shapes.
 */
const VECTOR_TOOL_RAIL = {
  objectSelect: {
    label: "Object selection tool",
    icon: <CursorIcon weight="fill" />,
  },
  node: { label: "Node tool", icon: <CursorIcon /> },
  pen: { label: "Pen tool", icon: <PenNibIcon /> },
  pressure: { label: "Vector brush tool", icon: <PaintBrushIcon /> },
  rectangle: { label: "Rectangle tool", icon: <RectangleIcon /> },
  ellipse: { label: "Ellipse tool", icon: <CircleIcon /> },
  polygon: { label: "Polygon tool", icon: <HexagonIcon /> },
  line: { label: "Line tool", icon: <LineSegmentIcon /> },
} satisfies Record<VectorTool, { label: string; icon: ReactNode }>

/** The shape tools, which share one rail slot so they cost one button. */
const SHAPE_TOOLS = ["rectangle", "ellipse", "polygon", "line"] as const
type ShapeTool = (typeof SHAPE_TOOLS)[number]
const VECTOR_RAIL_ORDER = (
  Object.keys(VECTOR_TOOL_RAIL) as VectorTool[]
).filter((tool) => !(SHAPE_TOOLS as readonly VectorTool[]).includes(tool))

/** The selection tools, by the rail slot each pair shares (09). */
const SELECTION_FAMILIES: readonly (readonly [FamilyMember, FamilyMember])[] = [
  [
    {
      tool: "rectSelect",
      label: "Rectangle selection tool",
      name: "rectangle selection",
      icon: <SelectionIcon />,
    },
    {
      tool: "ellipseSelect",
      label: "Ellipse selection tool",
      name: "ellipse selection",
      icon: <CircleDashedIcon />,
    },
  ],
  [
    {
      tool: "lasso",
      label: "Lasso selection tool",
      name: "lasso selection",
      icon: <LassoIcon />,
    },
    {
      tool: "polygonLasso",
      label: "Polygonal lasso selection tool",
      name: "polygonal lasso selection",
      icon: <PolygonIcon />,
    },
  ],
  [
    {
      tool: "magicWand",
      label: "Magic wand tool",
      name: "magic wand",
      icon: <MagicWandIcon />,
    },
    {
      tool: "moveSelection",
      label: "Move selection outline tool",
      name: "move selection outline",
      icon: <ArrowsOutCardinalIcon />,
    },
  ],
]

/**
 * Two sibling tools in one rail slot, as the rail has height for no more:
 * the one last in the hand shows, a press picks it up, and a second press
 * swaps to its sibling. The slot follows the tool in the hand rather than
 * its own presses, so a keybind moves it as a press does. A pair of dots
 * and the tooltip tell the slot holds two.
 */
function ToolFamilySlot({
  members,
  tool,
  onPick,
}: {
  members: readonly [FamilyMember, FamilyMember]
  tool: Tool
  onPick(tool: SelectionTool): void
}) {
  const [shown, setShown] = useState(members[0])
  const held = members.find((member) => member.tool === tool)
  if (held && held !== shown) setShown(held)
  const sibling = members[0] === shown ? members[1] : members[0]
  return (
    <RailAction
      label={shown.label}
      command={`tool.${shown.tool}`}
      variant={held ? "default" : "ghost"}
      size="icon"
      aria-pressed={!!held}
      detail={`${WORKS_ON.selection}. Press again for ${sibling.name}`}
      onClick={() => onPick(held ? sibling.tool : shown.tool)}
      className="relative"
    >
      {shown.icon}
      <FamilyDots count={members.length} shown={members.indexOf(shown)} />
    </RailAction>
  )
}

/**
 * A dot per sibling in a rail slot, the one in the slot filled: unlike the
 * brush button's corner notch, which opens a menu, this says a press swaps.
 * Its button is `relative`.
 */
function FamilyDots({ count, shown }: { count: number; shown: number }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute bottom-0.5 left-1/2 flex -translate-x-1/2 gap-0.5"
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className={cn(
            "size-0.75 rounded-full bg-current",
            index === shown ? "opacity-80" : "opacity-30"
          )}
        />
      ))}
    </span>
  )
}

/**
 * The shape tools in one rail slot, as the rail has height for no more. The
 * slot shows the shape last in the hand: a press picks it up, and a press
 * while it is held opens the menu of every shape. Like the selection pairs,
 * the slot follows the tool in the hand, so a keybind moves it too.
 */
function ShapeToolSlot({
  tool,
  onPick,
}: {
  tool: Tool
  onPick(tool: ShapeTool): void
}) {
  const [shown, setShown] = useState<ShapeTool>(SHAPE_TOOLS[0])
  const [open, setOpen] = useState(false)
  const commands = useBoundRegistry(studioCommands)
  const held = SHAPE_TOOLS.find((shape) => shape === tool)
  if (held && held !== shown) setShown(held)
  return (
    // Every popover over the canvas is modal: the click that closes it reaches
    // nothing else, so dismissing a panel never leaves a mark on the canvas.
    <PopoverPrimitive.Root modal open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Anchor asChild>
        <RailAction
          label={VECTOR_TOOL_RAIL[shown].label}
          command={`tool.${shown}`}
          variant={held ? "default" : "ghost"}
          size="icon"
          aria-pressed={!!held}
          aria-haspopup="menu"
          aria-expanded={open}
          detail={`${WORKS_ON.vector}. Press again for the other shapes`}
          onClick={() => (held ? setOpen((was) => !was) : onPick(shown))}
          onContextMenu={(event) => {
            event.preventDefault()
            setOpen(true)
          }}
          className="relative"
        >
          {VECTOR_TOOL_RAIL[shown].icon}
          <MenuNotch />
        </RailAction>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          onCloseAutoFocus={returnFocusForKeysOnly}
          side="right"
          align="start"
          sideOffset={10}
          collisionPadding={12}
          role="menu"
          aria-label="Shape tools"
          className="z-50 flex flex-col gap-0.5 rounded-xl border bg-background p-1 shadow-xl outline-none"
        >
          {SHAPE_TOOLS.map((shape) => (
            <button
              key={shape}
              type="button"
              role="menuitemradio"
              aria-checked={shape === tool}
              onClick={() => {
                setOpen(false)
                onPick(shape)
              }}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent [&_svg]:size-4",
                shape === tool && "bg-accent text-accent-foreground"
              )}
            >
              {VECTOR_TOOL_RAIL[shape].icon}
              <span className="flex-1">
                {VECTOR_TOOL_RAIL[shape].label.replace(/ tool$/, "")}
              </span>
              <KeybindHint registry={commands} id={`tool.${shape}`} />
            </button>
          ))}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

/**
 * One kind of tool in the rail: the paint tools, the selection tools, or the
 * vector tools. A kind that cannot act on the layer in hand is dimmed, not
 * hidden, so the rail keeps its shape and the tools stay where the hand knows
 * them; pointing at one brings it back up to be read.
 */
function ToolGroup({
  label,
  dimmed = false,
  children,
}: {
  label: string
  dimmed?: boolean
  children: ReactNode
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex flex-col items-center gap-1", dimmed && DIMMED_TOOL)}
    >
      {children}
    </div>
  )
}

/**
 * A tool that cannot act on the layer in hand, brought up when pointed at. It
 * can still be picked, so its icon keeps the 3:1 an icon needs.
 */
const DIMMED_TOOL =
  "opacity-55 motion-safe:transition-opacity focus-within:opacity-100 hover:opacity-100"

/** The rule between two kinds of tool. */
const RailDivider = () => (
  <span aria-hidden className="my-0.5 h-px w-5 shrink-0 bg-studio-edge" />
)

/** Which layers each kind of tool works on, as its tooltip says. */
const WORKS_ON = {
  paint: "Works on paint layers",
  eraser: "Works on paint and vector layers",
  selection: "Works on any layer",
  vector: "Works on vector layers",
} as const

/**
 * The tools, one of them in the hand, and under them the colour and the brush
 * editor. A tool that cannot act on the layer in hand is dimmed.
 */
export function ToolRail({
  engine,
  snapshot,
  layer,
  intoMask,
  open,
  setOpen,
  onToggleColor,
  brushEditorButtonRef,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<
    EngineSnapshot,
    "brush" | "color" | "eraser" | "tool" | "vectorEraser"
  >
  /** The layer in hand, which decides what each tool can do. */
  layer: LayerSummary | undefined
  /** Paint goes into that layer's mask rather than the layer. */
  intoMask: boolean
  open: Pick<OpenPanels, "brushEditor" | "color">
  setOpen: SetPanelOpen<"brushEditor" | "brushLibrary" | "erasers">
  /** The colour panel shares its corner with the history, so the host opens it. */
  onToggleColor(): void
  /** The brush editor's button, which takes focus back when the editor closes. */
  brushEditorButtonRef: Ref<HTMLButtonElement>
  runCommand: RunCommand
}) {
  // The layer in hand decides which kinds of tool can act on it, as the engine
  // does: a locked layer or a group takes no tool but a selection; shapes go
  // only onto a vector layer; paint never does, and a placed photo takes
  // neither brush nor eraser until it is painted on, save into either's mask.
  const untouchable = !layer || layer.kind === "group" || !!layer.locked
  const onVectorLayer = layer?.kind === "vector"
  const onPlacedPhoto = layer?.kind === "raster" && layer.image && !intoMask
  const brushDimmed =
    untouchable || (onVectorLayer && !intoMask) || onPlacedPhoto
  const eraserDimmed = untouchable || onPlacedPhoto
  // Smudge smears a paint layer's own pixels, or any layer's mask: where the
  // brush can paint.
  const smudgeDimmed = brushDimmed
  // On a vector layer the eraser is two, as the selection pairs are: one takes
  // the pixels under its tip, the other whole shapes.
  const vectorErasing = onVectorLayer && !intoMask
  const shapeEraser = vectorErasing && snapshot.vectorEraser === "object"
  const vectorDimmed = untouchable || !onVectorLayer

  /** Takes up a tool that has no menu, closing those of the ones that do. */
  const pick = (tool: Tool) => {
    setOpen("brushLibrary", false)
    setOpen("erasers", false)
    runCommand(`tool.${tool}`)
  }

  return (
    <div className="flex flex-col items-center gap-1 rounded-xl border border-studio-edge bg-studio-surface/88 p-1.5 shadow-lg backdrop-blur-xl">
      <ToolGroup label="Paint tools">
        <RailAction
          label="Brush tool"
          detail={WORKS_ON.paint}
          command="tool.brush"
          variant={snapshot.tool === "brush" ? "default" : "ghost"}
          size="icon"
          aria-pressed={snapshot.tool === "brush"}
          onClick={() => {
            setOpen("erasers", false)
            if (snapshot.tool === "brush")
              setOpen("brushLibrary", (was) => !was)
            runCommand("tool.brush")
          }}
          className={cn("rounded-lg", brushDimmed && DIMMED_TOOL)}
        >
          <BrushIcon id={snapshot.brush.id} />
        </RailAction>
        <RailAction
          label={
            !vectorErasing
              ? "Eraser tool"
              : shapeEraser
                ? "Shape eraser tool"
                : "Pixel eraser tool"
          }
          detail={
            vectorErasing
              ? `${WORKS_ON.eraser}. Press again for the ${shapeEraser ? "pixel" : "shape"} eraser`
              : WORKS_ON.eraser
          }
          command="tool.eraser"
          variant={snapshot.tool === "eraser" ? "default" : "ghost"}
          size="icon"
          aria-pressed={snapshot.tool === "eraser"}
          onClick={() => {
            setOpen("brushLibrary", false)
            if (snapshot.tool === "eraser") {
              // On a vector layer a second press swaps the eraser; its tip is
              // chosen beside it, as ever.
              if (vectorErasing)
                void engine.dispatch({
                  type: "setVectorEraser",
                  mode: shapeEraser ? "pixel" : "object",
                })
              else setOpen("erasers", (was) => !was)
            }
            runCommand("tool.eraser")
          }}
          className={cn("relative rounded-lg", eraserDimmed && DIMMED_TOOL)}
        >
          {shapeEraser ? (
            <ShapeEraserIcon />
          ) : (
            <EraserToolIcon
              kind={
                snapshot.eraser.id === "eraser:pressure" ? "pressure" : "solid"
              }
            />
          )}
          {vectorErasing && (
            <FamilyDots count={2} shown={shapeEraser ? 1 : 0} />
          )}
        </RailAction>
        <RailAction
          label="Smudge tool"
          detail={WORKS_ON.paint}
          command="tool.smudge"
          variant={snapshot.tool === "smudge" ? "default" : "ghost"}
          size="icon"
          aria-pressed={snapshot.tool === "smudge"}
          onClick={() => pick("smudge")}
          className={cn("rounded-lg", smudgeDimmed && DIMMED_TOOL)}
        >
          <SmudgeToolIcon />
        </RailAction>
      </ToolGroup>
      <RailDivider />
      <ToolGroup label="Selection tools">
        {SELECTION_FAMILIES.map((members) => (
          <ToolFamilySlot
            key={members[0].tool}
            members={members}
            tool={snapshot.tool}
            onPick={pick}
          />
        ))}
      </ToolGroup>
      <RailDivider />
      <ToolGroup label="Vector tools" dimmed={vectorDimmed}>
        {VECTOR_RAIL_ORDER.map((tool) => (
          <RailAction
            key={tool}
            label={VECTOR_TOOL_RAIL[tool].label}
            detail={WORKS_ON.vector}
            command={`tool.${tool}`}
            variant={snapshot.tool === tool ? "default" : "ghost"}
            size="icon"
            aria-pressed={snapshot.tool === tool}
            onClick={() => pick(tool)}
            className="rounded-lg"
          >
            {VECTOR_TOOL_RAIL[tool].icon}
          </RailAction>
        ))}
        <ShapeToolSlot tool={snapshot.tool} onPick={pick} />
      </ToolGroup>
      <RailDivider />
      <RailAction
        label="Colour"
        variant={open.color ? "default" : "ghost"}
        size="icon"
        aria-pressed={open.color}
        onClick={onToggleColor}
        className="rounded-lg"
      >
        {/* The colour in the hand, as painting apps show it, rather than a
            picture of a palette. */}
        <span
          aria-hidden
          className="size-4.5 rounded-full border border-studio-edge shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25)]"
          style={{ backgroundColor: snapshot.color.hex }}
        />
      </RailAction>
      <RailAction
        label="Brush editor"
        variant={open.brushEditor ? "default" : "ghost"}
        size="icon"
        disabled={snapshot.tool === "eraser"}
        aria-pressed={open.brushEditor}
        ref={brushEditorButtonRef}
        onClick={() => setOpen("brushEditor", (was) => !was)}
        className="rounded-lg"
      >
        <SlidersIcon />
      </RailAction>
    </div>
  )
}
