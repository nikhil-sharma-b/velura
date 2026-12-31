"use client"

import {
  BezierCurveIcon,
  CaretDownIcon,
  CircleIcon,
  CursorIcon,
  LineSegmentIcon,
  LinkSimpleIcon,
  PenNibIcon,
  PolygonIcon,
  RectangleIcon,
  ScissorsIcon,
  ScribbleIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import { ToggleGroup } from "radix-ui"
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover } from "@/components/ui/popover"
import {
  canJoin,
  type Engine,
  type EngineSnapshot,
  isVectorTool,
  joinPicked,
  type NodeType,
  type NodeUnder,
  type VectorTool,
} from "@/engine"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import {
  useKeybindLabel,
  usePlatform,
} from "@/features/commands/hooks/use-keybinds"
import { formatChord } from "@/features/commands/lib/chord"
import { glides } from "@/lib/motion"
import { cn } from "@/lib/utils"

import { type RunCommand, studioCommands } from "../lib/studio-commands"
import { nextShapeStyle, OUTLINE_WIDTH } from "../lib/tool-settings"
import { KeyHintPill, type KeyHintPair } from "./key-hint-pill"
import { DIMMED_TOOL } from "./left-edge"
import { paintMixed, PaintSwatch, ShapeStylePanel } from "./shape-style-panel"
import { SliderSetting } from "./slider-setting"
import {
  BarButton,
  BarDivider,
  BarEnd,
  BarField,
  BarTip,
  StudioBar,
  TipHint,
} from "./studio-bar"

const TOOLS: readonly { tool: VectorTool; label: string; icon: ReactNode }[] = [
  { tool: "objectSelect", label: "Object selection", icon: <CursorIcon /> },
  { tool: "rectangle", label: "Rectangle", icon: <RectangleIcon /> },
  { tool: "ellipse", label: "Ellipse", icon: <CircleIcon /> },
  { tool: "line", label: "Line", icon: <LineSegmentIcon /> },
  { tool: "polygon", label: "Polygon", icon: <PolygonIcon /> },
  { tool: "pen", label: "Pen", icon: <PenNibIcon /> },
  { tool: "node", label: "Node", icon: <BezierCurveIcon /> },
  { tool: "pressure", label: "Vector brush", icon: <ScribbleIcon /> },
]

const NODE_TYPES: readonly (readonly [NodeType, string])[] = [
  ["cusp", "Cusp"],
  ["smooth", "Smooth"],
  ["symmetric", "Symmetric"],
  ["auto", "Auto"],
]

/** From the bar's fields down to what one opens, 8 px under the bar. */
const UNDER_BAR = 13

type BarSnapshot = Pick<
  EngineSnapshot,
  | "color"
  | "selectionStyle"
  | "shapeStyle"
  | "tool"
  | "vectorHandleHeld"
  | "vectorNodes"
  | "vectorPaths"
  | "vectorSelection"
>

type BarProps = {
  engine: Pick<Engine, "dispatch" | "observeDrawnShape">
  snapshot: BarSnapshot
  /** One function for good: the style panel is memoised on it. */
  runCommand: RunCommand
}

/**
 * The vector tools, and what the one in the hand has to set: how shapes are
 * filled and outlined, or for the node tool what the selected nodes are. It
 * comes with a vector layer and is no edge's, so it stays while they hide.
 * The node tool's keys go on a pill under it.
 */
export function VectorBar({
  engine,
  snapshot,
  usable,
  empty,
  nodeUnder,
  runCommand,
}: BarProps & {
  /** Shapes can go on the layer in hand: a vector one, and not locked. */
  usable: boolean
  /** None are on it yet. */
  empty: boolean
  /** What the node tool's pointer is on. */
  nodeUnder: NodeUnder["kind"] | null
}) {
  const { tool } = snapshot
  const bar = (
    <StudioBar aria-label="Vector" className="pr-3.5">
      <ToggleGroup.Root
        ref={glides}
        type="single"
        aria-label="Vector tools"
        value={tool}
        onValueChange={(next) => next && runCommand(`tool.${next}`)}
        className={cn("flex gap-0.5", !usable && DIMMED_TOOL)}
      >
        {TOOLS.map(({ tool, label, icon }) => (
          <ToggleGroup.Item key={tool} value={tool} asChild>
            <BarButton label={label} command={`tool.${tool}`}>
              {icon}
            </BarButton>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <BarDivider />
      {tool === "pressure" ? (
        <span className="px-2.5 text-label whitespace-nowrap text-ink-2">
          Brush, colour and size from the bottom edge
        </span>
      ) : tool === "node" ? (
        <NodeOptions
          engine={engine}
          snapshot={snapshot}
          runCommand={runCommand}
        />
      ) : (
        <ShapeOptions
          engine={engine}
          snapshot={snapshot}
          empty={empty}
          runCommand={runCommand}
        />
      )}
    </StudioBar>
  )
  return (
    <>
      {bar}
      {tool === "node" && (
        <NodeHints held={snapshot.vectorHandleHeld} under={nodeUnder} />
      )}
    </>
  )
}

/**
 * What the node tool can do with what the pointer is on, or, while a handle is
 * pulled, the keys that change the pull.
 */
function NodeHints({
  held,
  under,
}: {
  held: EngineSnapshot["vectorHandleHeld"]
  under: NodeUnder["kind"] | null
}) {
  const platform = usePlatform()
  const shift = formatChord("shift", platform)
  // Ctrl is the key itself on a Mac too, not the Cmd a binding's would be.
  const ctrl = "Ctrl"
  let hints: KeyHintPair[] = []
  if (held) {
    hints = [[ctrl, "Step by 15°"]]
    if (held.keepsLength)
      hints.push([formatChord("alt", platform), "Keep length"])
    if (held.mirrors) hints.push([shift, "Mirror"])
  } else if (under === "segment") hints = [[null, "Double-click to add a node"]]
  else if (under === "bare") hints = [[shift, "Drag out a handle"]]
  else if (under === "handle") hints = [[ctrl, "Click to take it back"]]
  return hints.length ? <KeyHintPill hints={hints} /> : null
}

/** The fill, outline and width of the selected objects, or of the next one. */
function ShapeOptions({
  engine,
  snapshot,
  empty,
  runCommand,
}: BarProps & { empty: boolean }) {
  const { color, selectionStyle, shapeStyle, tool } = snapshot
  const style = useMemo(
    () => selectionStyle ?? nextShapeStyle(tool, shapeStyle),
    [selectionStyle, shapeStyle, tool]
  )
  const mixed = selectionStyle?.mixed
  const widthMixed = !!mixed?.includes("strokeWidth")
  const [open, setOpen] = useState(false)
  /** The chip that opened the panel, which the focus goes back to. */
  const opener = useRef<HTMLButtonElement | null>(null)
  const joins = (mode: "merge" | "segment") =>
    canJoin(snapshot.vectorPaths, [], mode, snapshot.vectorSelection)

  const chip = (part: "fill" | "outline") => {
    const on = part === "fill" ? style.fill : style.stroke
    const hex =
      (part === "fill" ? style.fillColor : style.strokeColor) ?? color.hex
    const label = part === "fill" ? "Fill" : "Outline"
    const differs = paintMixed(part, mixed)
    return (
      <BarButton
        label={label}
        aria-label={`${label}: ${!on ? "off" : differs ? "mixed" : hex}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          opener.current = event.currentTarget
          setOpen(!open)
        }}
        className="aria-expanded:not-hover:bg-transparent"
      >
        <PaintSwatch
          part={part}
          hex={hex}
          on={on}
          mixed={differs}
          className="size-5"
          ring
        />
      </BarButton>
    )
  }

  return (
    <>
      <Popover.Root modal open={open} onOpenChange={setOpen}>
        {/* One panel for both, in one place under them whichever opened it. */}
        <Popover.Anchor
          tabIndex={-1}
          onFocus={(event) => {
            if (event.target === event.currentTarget) opener.current?.focus()
          }}
          className="flex gap-0.5 outline-none"
        >
          {chip("fill")}
          {chip("outline")}
        </Popover.Anchor>
        <Popover.Portal>
          <Popover.Content
            side="bottom"
            align="start"
            alignOffset={-114}
            sideOffset={UNDER_BAR}
            aria-label="Fill and outline"
            className="max-h-(--radix-popover-content-available-height) w-70 overflow-y-auto p-4"
          >
            <ShapeStylePanel
              engine={engine}
              style={style}
              mixed={mixed}
              selected={selectionStyle !== null}
              alwaysOutlined={selectionStyle === null && tool === "line"}
              currentColor={color.hex}
              curves={snapshot.vectorPaths.length > 0}
              joinsMerged={joins("merge")}
              joinsBySegment={joins("segment")}
              runCommand={runCommand}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <Popover.Root modal>
        <Popover.Trigger asChild>
          <BarField
            label="Width"
            value={
              <span className={widthMixed ? "text-ink-2" : "text-ink"}>
                {widthMixed ? "Mixed" : `${Math.round(style.strokeWidth)} px`}
              </span>
            }
            tip={
              style.stroke ? undefined : (
                <>
                  Width
                  <TipHint>Needs an outline</TipHint>
                </>
              )
            }
            disabled={!style.stroke}
            className="aria-disabled:text-ink-2 aria-disabled:opacity-35"
          />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="bottom"
            align="start"
            sideOffset={UNDER_BAR}
            aria-label="Outline width"
            className="w-60"
          >
            <SliderSetting
              label="Width"
              {...OUTLINE_WIDTH}
              unit="px"
              value={style.strokeWidth}
              mixed={widthMixed}
              onChange={(strokeWidth) =>
                void engine.dispatch({ type: "setShapeStyle", strokeWidth })
              }
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {tool === "polygon" && <PolygonSides engine={engine} />}
      <ShapeTip tool={tool} empty={empty} />
    </>
  )
}

/** How many sides Enter would close the polygon being drawn with, if it can. */
function PolygonSides({ engine }: Pick<BarProps, "engine">) {
  const [sides, setSides] = useState(0)
  useEffect(
    () =>
      engine.observeDrawnShape((shape) =>
        setSides(shape?.kind === "polygon" ? shape.corners.length : 0)
      ),
    [engine]
  )
  if (sides < 3) return null
  return (
    <output className="flex h-9 items-center gap-2 px-2.5 text-label text-ink-2">
      Sides
      <span className="text-ink tabular-nums">{sides}</span>
    </output>
  )
}

/** What a key does to the shape under way, what ends it, or how to begin. */
function ShapeTip({
  tool,
  empty,
}: Pick<BarSnapshot, "tool"> & { empty: boolean }) {
  const platform = usePlatform()
  const commands = useBoundRegistry(studioCommands)
  const closes = useKeybindLabel(commands, "path.closePolygon")
  const draws = useKeybindLabel(commands, "tool.rectangle")
  // Not with a drawing tool in the hand, which is about to draw on it.
  if (empty && (tool === "objectSelect" || !isVectorTool(tool)))
    return (
      <BarEnd>
        <span className="flex items-center gap-3">
          <BarTip>Empty layer</BarTip>
          <BarTip keys={[[draws, "Draw"]]} />
        </span>
      </BarEnd>
    )
  if (tool === "pen")
    return (
      <BarEnd>
        <BarTip>Click start to close</BarTip>
      </BarEnd>
    )
  const shift = formatChord("shift", platform)
  const tips: Partial<
    Record<BarSnapshot["tool"], readonly [string | undefined, string]>
  > = {
    objectSelect: [shift, "Click to add"],
    rectangle: [shift, "Square"],
    ellipse: [shift, "Circle"],
    line: [formatChord("alt", platform), "No snapping"],
    polygon: [closes?.replace("Enter", "↵"), "Close"],
  }
  const tip = tips[tool]
  if (!tip?.[0]) return null
  return (
    <BarEnd>
      <BarTip keys={[tip]} />
    </BarEnd>
  )
}

/** What type the selected nodes are, and what can be done with them. */
function NodeOptions({ snapshot, runCommand }: BarProps) {
  const platform = usePlatform()
  const { vectorNodes, vectorPaths, vectorSelection } = snapshot
  const types = new Set<NodeType>()
  let total = 0
  for (const { id, geometry } of vectorPaths) {
    if (geometry.kind !== "path") continue
    total += geometry.nodes.length
    for (const { objectId, index } of vectorNodes)
      if (objectId === id && geometry.nodes[index])
        types.add(geometry.nodes[index].type)
  }
  const [only] = types.size === 1 ? types : []
  const none = !types.size
  const mixed = types.size > 1
  const name = NODE_TYPES.find(([type]) => type === only)?.[1]

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={none}>
          <Button
            variant="ghost"
            aria-label={`Node type: ${mixed ? "Mixed" : (name ?? "none selected")}`}
            className={cn(
              "h-9 gap-1.5 rounded-md pr-1.75 pl-2.25 text-ink disabled:opacity-35 max-md:h-9",
              only
                ? "disabled:text-ink"
                : "text-ink-2 not-aria-disabled:hover:text-ink-2 disabled:text-ink-2 aria-expanded:text-ink-2"
            )}
          >
            {mixed ? "Mixed" : (name ?? "None")}
            <CaretDownIcon className="size-5 text-ink" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent sideOffset={UNDER_BAR} className="w-50">
          {NODE_TYPES.map(([type, label]) => (
            <NodeTypeItem
              key={type}
              type={type}
              label={label}
              checked={type === only}
              runCommand={runCommand}
            />
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <NodeButton
        label="Break path at nodes"
        command="node.break"
        disabled={none}
        reason="Select a node"
        onClick={() => runCommand("node.break")}
      >
        <ScissorsIcon />
      </NodeButton>
      <NodeButton
        label="Join curves"
        command="node.join"
        disabled={!joinPicked(vectorPaths, vectorNodes, vectorSelection)}
        reason="Select two path ends"
        onClick={() => runCommand("node.join")}
      >
        <LinkSimpleIcon />
      </NodeButton>
      <NodeButton
        label="Delete nodes"
        // The key is the objects', which takes the nodes while there are any.
        command="object.delete"
        disabled={none}
        reason="Select a node"
        onClick={() => runCommand("node.delete")}
      >
        <TrashIcon />
      </NodeButton>
      {vectorNodes.length > 1 ? (
        <BarEnd>
          <BarTip>
            {vectorNodes.length} of {total} nodes
          </BarTip>
        </BarEnd>
      ) : (
        // The longest of the names leaves this tip no room.
        only !== "symmetric" && (
          <BarEnd>
            <BarTip keys={[[formatChord("shift", platform), "Multi-select"]]} />
          </BarEnd>
        )
      )}
    </>
  )
}

/** One of the types a node can be, the one the selected nodes are in Medium. */
function NodeTypeItem({
  type,
  label,
  checked,
  runCommand,
}: {
  type: NodeType
  label: string
  checked: boolean
  runCommand: RunCommand
}) {
  const key = useKeybindLabel(useBoundRegistry(studioCommands), `node.${type}`)
  return (
    <DropdownMenuItem
      role="menuitemradio"
      aria-checked={checked}
      shortcut={key}
      onSelect={() => runCommand(`node.${type}`)}
      className={cn(
        checked && "not-focus:bg-ink/4 [&>span:first-child]:font-medium"
      )}
    >
      <span>{label}</span>
    </DropdownMenuItem>
  )
}

/** One of the bar's buttons, faint while there is nothing for it to act on. */
function NodeButton(props: React.ComponentProps<typeof BarButton>) {
  return (
    <BarButton
      {...props}
      className="aria-disabled:text-ink aria-disabled:[&_svg]:opacity-35"
    />
  )
}
