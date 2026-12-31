"use client"

import {
  AlignBottomIcon,
  AlignCenterHorizontalIcon,
  AlignCenterVerticalIcon,
  AlignLeftIcon,
  AlignRightIcon,
  AlignTopIcon,
  ArrowLineDownIcon,
  ArrowLineUpIcon,
  BoundingBoxIcon,
  CopyIcon,
  LineSegmentIcon,
  LinkSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import {
  type ComponentProps,
  Fragment,
  memo,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react"

import { Label } from "@/components/ui/label"
import { Segmented } from "@/components/ui/segmented"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import type { AlignAnchor, Engine, EngineCommand, ShapeStyle } from "@/engine"
import { lostOn } from "@/features/color/lib/contrast"
import { cn } from "@/lib/utils"

import type { RunCommand } from "../lib/studio-commands"
import { CapPicture, JoinPicture, PICTURE_SEGMENTS } from "./cap-picture"
import { IconButton } from "./icon-button"
import { SliderSetting } from "./slider-setting"

/** Each choice as a picture of what it does over its word. */
const pictured = <T extends string>(
  value: T,
  name: string,
  picture: ReactNode
) =>
  [
    value,
    <>
      {picture}
      {name}
    </>,
  ] as const

const CAPS = [
  pictured("butt", "Butt", <CapPicture ends="butt" />),
  pictured("round", "Round", <CapPicture ends="round" />),
  pictured("square", "Square", <CapPicture ends="square" />),
]
const JOINS = [
  pictured("miter", "Miter", <JoinPicture join="miter" />),
  pictured("round", "Round", <JoinPicture join="round" />),
  pictured("bevel", "Bevel", <JoinPicture join="bevel" />),
]

/** Across the canvas, then down it. */
const ALIGNS: readonly (readonly (readonly [
  AlignAnchor,
  string,
  ReactNode,
])[])[] = [
  [
    ["left", "Align left", <AlignLeftIcon key="icon" />],
    ["hcenter", "Align centre", <AlignCenterHorizontalIcon key="icon" />],
    ["right", "Align right", <AlignRightIcon key="icon" />],
  ],
  [
    ["top", "Align top", <AlignTopIcon key="icon" />],
    ["vcenter", "Align middle", <AlignCenterVerticalIcon key="icon" />],
    ["bottom", "Align bottom", <AlignBottomIcon key="icon" />],
  ],
]

/** Nothing differs: one object, several that agree, or none selected. */
const NOTHING: readonly (keyof ShapeStyle)[] = []

/** Whether some of the objects have a paint others lack, or not its colour. */
export const paintMixed = (
  part: "fill" | "outline",
  mixed: readonly (keyof ShapeStyle)[] = NOTHING
) =>
  part === "fill"
    ? mixed.includes("fill") || mixed.includes("fillColor")
    : mixed.includes("stroke") || mixed.includes("strokeColor")

/**
 * A fill's or an outline's colour, faint while that is off, as it comes back
 * in it. As a `ring` an outline is drawn as one. Of several objects that
 * differ, a dash in place of a colour.
 */
export function PaintSwatch({
  part,
  hex,
  on,
  mixed = false,
  ring = false,
  className,
}: {
  part: "fill" | "outline"
  hex: string
  on: boolean
  mixed?: boolean
  ring?: boolean
  className?: string
}) {
  if (mixed)
    return (
      <span
        aria-hidden
        data-mixed
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full border border-ink/24 bg-paper-raised transition-opacity duration-tooltip",
          !on && "opacity-35",
          className
        )}
      >
        <span className="h-[1.5px] w-2 rounded-full bg-ink-2" />
      </span>
    )
  const hollow = ring && part === "outline"
  return (
    <span
      aria-hidden
      data-lost={lostOn(hex)}
      className={cn(
        "block shrink-0 rounded-full transition-opacity duration-tooltip",
        !on && "opacity-35",
        hollow
          ? "border-4 data-[lost=light]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ink)_12%,transparent)]"
          : part === "fill"
            ? "border border-ink/12"
            : "border border-transparent data-[lost=light]:border-ink/12",
        className
      )}
      style={hollow ? { borderColor: hex } : { backgroundColor: hex }}
    />
  )
}

/**
 * What the selected objects are filled and outlined with, changed in place,
 * and what else is done to them; or with none selected, what the shape tools
 * give the next one. Where they differ it says so, and a change sets them all.
 */
export const ShapeStylePanel = memo(function ShapeStylePanel({
  engine,
  style,
  mixed = NOTHING,
  selected,
  alwaysOutlined = false,
  currentColor,
  curves = false,
  joinsMerged = false,
  joinsBySegment = false,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  /** The selection's style while there is one, else the next shape's. */
  style: ShapeStyle
  /** What the selected objects differ in. */
  mixed?: readonly (keyof ShapeStyle)[]
  selected: boolean
  /** The tool in the hand draws lines, whose outline cannot be turned off. */
  alwaysOutlined?: boolean
  /** What a paint with no colour of its own is drawn in. */
  currentColor: string
  /** Curves are among the selected objects, so joining applies. */
  curves?: boolean
  /** Whether they can be joined, merged or by a segment. */
  joinsMerged?: boolean
  joinsBySegment?: boolean
  runCommand: RunCommand
}) {
  const dispatch = (command: EngineCommand) =>
    void engine.dispatch(command).catch(() => {
      // A style the engine will not take is simply not applied.
    })
  const setStyle = (
    change: Omit<Extract<EngineCommand, { type: "setShapeStyle" }>, "type">
  ) => dispatch({ type: "setShapeStyle", ...change })

  return (
    <div className="flex flex-col gap-3.5">
      <PaintRow
        part="fill"
        label="Fill"
        on={style.fill}
        someOff={mixed.includes("fill")}
        mixed={paintMixed("fill", mixed)}
        editable={!selected || style.fill}
        color={style.fillColor ?? currentColor}
        onToggle={(fill) => setStyle({ fill })}
        onColor={(fillColor) =>
          // Of several objects, one with no fill is given it as well.
          setStyle({ fillColor, ...(mixed.includes("fill") && { fill: true }) })
        }
      />
      <PaintRow
        part="outline"
        label="Outline"
        on={style.stroke}
        someOff={mixed.includes("stroke")}
        mixed={paintMixed("outline", mixed)}
        locked={alwaysOutlined}
        editable={!selected || style.stroke}
        color={style.strokeColor ?? currentColor}
        onToggle={(stroke) => setStyle({ stroke })}
        onColor={(strokeColor) =>
          setStyle({
            strokeColor,
            ...(mixed.includes("stroke") && { stroke: true }),
          })
        }
      />
      {/* One opacity for the fill and the outline together: shading on a
          vector layer is this, a brush and the layer's blend mode. */}
      <div className="-mt-0.5">
        <SliderSetting
          label="Opacity"
          value={style.opacity}
          min={0}
          max={1}
          step={0.01}
          scale={100}
          unit="%"
          disabled={selected && !style.fill && !style.stroke}
          mixed={mixed.includes("opacity")}
          onChange={(opacity) => setStyle({ opacity })}
        />
      </div>
      <Choice
        label="Line ends"
        options={CAPS}
        value={mixed.includes("strokeCap") ? null : style.strokeCap}
        disabled={!style.stroke}
        onChange={(strokeCap) => setStyle({ strokeCap })}
      />
      <Choice
        label="Corners"
        options={JOINS}
        value={mixed.includes("strokeJoin") ? null : style.strokeJoin}
        disabled={!style.stroke}
        onChange={(strokeJoin) => setStyle({ strokeJoin })}
      />
      {selected && (
        <>
          <AlignToCanvas
            onAlign={(anchor) =>
              dispatch({
                type: "alignVectorObjects",
                anchor,
                to: "canvas",
              })
            }
          />
          <Separator />
          <div role="group" aria-label="Object actions" className="space-y-0.5">
            <div className="flex gap-0.5">
              <ActionButton
                label="Transform objects"
                command="object.transform"
                onClick={() => runCommand("object.transform")}
              >
                <BoundingBoxIcon />
              </ActionButton>
              <ActionButton
                label="Duplicate objects"
                command="object.duplicate"
                onClick={() => runCommand("object.duplicate")}
              >
                <CopyIcon />
              </ActionButton>
              <ActionButton
                label="Bring to front"
                onClick={() =>
                  dispatch({ type: "reorderVectorObjects", to: "front" })
                }
              >
                <ArrowLineUpIcon />
              </ActionButton>
              <ActionButton
                label="Send to back"
                onClick={() =>
                  dispatch({ type: "reorderVectorObjects", to: "back" })
                }
              >
                <ArrowLineDownIcon />
              </ActionButton>
              <ActionButton
                label="Delete objects"
                command="object.delete"
                onClick={() => runCommand("object.delete")}
                className="ml-auto"
              >
                <TrashIcon />
              </ActionButton>
            </div>
            {/* Only curves have ends to join; a rectangle never shows it. */}
            {curves && (
              <div className="flex gap-0.5">
                <ActionButton
                  label="Join curves"
                  command="node.join"
                  disabled={!joinsMerged}
                  reason="Select two path ends"
                  onClick={() => runCommand("node.join")}
                >
                  <LinkSimpleIcon />
                </ActionButton>
                <ActionButton
                  label="Join curves with a segment"
                  command="node.joinWithSegment"
                  disabled={!joinsBySegment}
                  reason="Select two path ends"
                  onClick={() => runCommand("node.joinWithSegment")}
                >
                  <LineSegmentIcon />
                </ActionButton>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
})

/** The selected objects, moved as one box to an edge or middle. */
function AlignToCanvas({ onAlign }: { onAlign(anchor: AlignAnchor): void }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <Label id={id} className="h-4 text-ink-2">
        Align to canvas
      </Label>
      <div role="group" aria-labelledby={id} className="flex gap-0.5">
        {ALIGNS.map((axis, index) => (
          <Fragment key={index}>
            {index > 0 && <span aria-hidden className="w-3.5" />}
            {axis.map(([anchor, label, icon]) => (
              <ActionButton
                key={anchor}
                label={label}
                onClick={() => onAlign(anchor)}
              >
                {icon}
              </ActionButton>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  )
}

function ActionButton({
  className,
  ...props
}: ComponentProps<typeof IconButton>) {
  return (
    <IconButton
      side="bottom"
      size="icon-lg"
      {...props}
      className={cn(
        "aria-disabled:text-ink aria-disabled:[&_svg]:opacity-35 [&_svg:not([class*='size-'])]:size-5",
        className
      )}
    />
  )
}

/** A paint, fill or outline: its colour, and whether the shape has it. */
function PaintRow({
  part,
  label,
  on,
  someOff,
  mixed,
  locked = false,
  editable,
  color,
  onToggle,
  onColor,
}: {
  part: "fill" | "outline"
  label: string
  /** Whether any of the objects has it. */
  on: boolean
  /** Some have it and some do not: the switch turns it on for them all. */
  someOff: boolean
  /** They differ in it, or in its colour. */
  mixed: boolean
  /** Whether the paint is kept on by the tool, not the artist. */
  locked?: boolean
  /** Whether the colour can be chosen now. */
  editable: boolean
  color: string
  onToggle(on: boolean): void
  onColor(hex: string): void
}) {
  const mixedId = useId()
  const input = useRef<HTMLInputElement>(null)
  // Every move of the picker restyles at once, as the colour is chosen, not
  // when the picker is closed or Enter pressed; the engine folds the run into
  // one undo step. Moves land at most once a frame, as the screen can show no
  // more. Registered once; the handler it calls is kept current beside it.
  const latest = useRef(onColor)
  useEffect(() => {
    latest.current = onColor
  })
  useEffect(() => {
    const element = input.current
    if (!element) return
    let frame = 0
    const moved = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        latest.current(element.value)
      })
    }
    element.addEventListener("input", moved)
    return () => {
      element.removeEventListener("input", moved)
      // A colour still waiting on its frame when the options close is the
      // last one chosen, so it lands now rather than being dropped.
      if (frame) {
        cancelAnimationFrame(frame)
        latest.current(element.value)
      }
    }
  }, [])
  // Uncontrolled between choices, since the picker owns its value while it
  // is open; put back to what the shape has whenever that moves.
  useEffect(() => {
    if (input.current) input.current.value = color.toLowerCase()
  }, [color])
  return (
    <div className="flex h-6 items-center gap-2.5">
      <span className="flex-1 text-label text-ink-2">{label}</span>
      {mixed && (
        <span id={mixedId} className="text-label text-ink-2">
          Mixed
        </span>
      )}
      <label
        className={cn(
          "relative rounded-full focus-ring-within",
          editable && "cursor-pointer"
        )}
        title={mixed ? undefined : color}
      >
        <PaintSwatch
          part={part}
          hex={color}
          on={on}
          mixed={mixed}
          className="size-6"
        />
        <input
          ref={input}
          type="color"
          aria-label={`${label} colour`}
          aria-describedby={mixed ? mixedId : undefined}
          className="sr-only"
          disabled={!editable}
          defaultValue={color.toLowerCase()}
        />
      </label>
      <Switch
        aria-label={label}
        aria-describedby={someOff ? mixedId : undefined}
        checked={on && !someOff}
        disabled={locked}
        onCheckedChange={onToggle}
        className="w-8 [&>span]:data-checked:translate-x-3.5"
      />
    </div>
  )
}

function Choice<T extends string>({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string
  options: readonly (readonly [T, ReactNode])[]
  /** Null while the objects differ, with nothing picked. */
  value: T | null
  disabled?: boolean
  onChange(value: T): void
}) {
  const id = useId()
  return (
    <div className={cn("space-y-1.5", disabled && "opacity-35")}>
      <Label id={id} className="h-4 text-ink-2">
        {label}
      </Label>
      {/* One stop, so the ring goes round it all (24b). Round it from
          outside, as the group has its own outline turned off. */}
      <div className="rounded-md focus-ring-within">
        <Segmented
          aria-labelledby={id}
          options={options}
          value={value}
          disabled={disabled}
          onChange={onChange}
          // Faint as a whole, the one picked still in ink.
          className={cn(
            PICTURE_SEGMENTS,
            "*:focus-visible:outline-none",
            "*:disabled:text-choice-idle! *:picked:disabled:text-choice-on-selected! *:picked:disabled:*:data-fill:bg-choice-selected!"
          )}
        />
      </div>
    </div>
  )
}
