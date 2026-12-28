"use client"

import {
  ArrowLineDownIcon,
  ArrowLineUpIcon,
  BoundingBoxIcon,
  CopyIcon,
  LineSegmentIcon,
  LinkSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import { type ComponentProps, memo, useEffect, useId, useRef } from "react"

import { Label } from "@/components/ui/label"
import { Segmented } from "@/components/ui/segmented"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import type { Engine, EngineCommand, ShapeStyle } from "@/engine"
import { lostOn } from "@/features/color/lib/contrast"
import { cn } from "@/lib/utils"

import type { RunCommand } from "../lib/studio-commands"
import { IconButton } from "./icon-button"
import { SliderSetting } from "./slider-setting"

const CAPS = [
  ["butt", "Butt"],
  ["round", "Round"],
  ["square", "Square"],
] as const
const JOINS = [
  ["miter", "Miter"],
  ["round", "Round"],
  ["bevel", "Bevel"],
] as const

/**
 * A fill's or an outline's colour, faint while that is off, as it comes back
 * in it. As a `ring` an outline is drawn as one.
 */
export function PaintSwatch({
  part,
  hex,
  on,
  ring = false,
  className,
}: {
  part: "fill" | "outline"
  hex: string
  on: boolean
  ring?: boolean
  className?: string
}) {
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
 * give the next one.
 */
export const ShapeStylePanel = memo(function ShapeStylePanel({
  engine,
  style,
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
        editable={!selected || style.fill}
        color={style.fillColor ?? currentColor}
        onToggle={(fill) => setStyle({ fill })}
        onColor={(fillColor) => setStyle({ fillColor })}
      />
      <PaintRow
        part="outline"
        label="Outline"
        on={style.stroke}
        locked={alwaysOutlined}
        editable={!selected || style.stroke}
        color={style.strokeColor ?? currentColor}
        onToggle={(stroke) => setStyle({ stroke })}
        onColor={(strokeColor) => setStyle({ strokeColor })}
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
          onChange={(opacity) => setStyle({ opacity })}
        />
      </div>
      <Choice
        label="Line ends"
        options={CAPS}
        value={style.strokeCap}
        disabled={!style.stroke}
        onChange={(strokeCap) => setStyle({ strokeCap })}
      />
      <Choice
        label="Corners"
        options={JOINS}
        value={style.strokeJoin}
        disabled={!style.stroke}
        onChange={(strokeJoin) => setStyle({ strokeJoin })}
      />
      {selected && (
        <>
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
  locked = false,
  editable,
  color,
  onToggle,
  onColor,
}: {
  part: "fill" | "outline"
  label: string
  on: boolean
  /** Whether the paint is kept on by the tool, not the artist. */
  locked?: boolean
  /** Whether the colour can be chosen now. */
  editable: boolean
  color: string
  onToggle(on: boolean): void
  onColor(hex: string): void
}) {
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
      <label
        className={cn(
          "relative rounded-full focus-ring-within",
          editable && "cursor-pointer"
        )}
        title={color}
      >
        <PaintSwatch part={part} hex={color} on={on} className="size-6" />
        <input
          ref={input}
          type="color"
          aria-label={`${label} colour`}
          className="sr-only"
          disabled={!editable}
          defaultValue={color.toLowerCase()}
        />
      </label>
      <Switch
        aria-label={label}
        checked={on}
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
  options: readonly (readonly [T, string])[]
  value: T
  disabled?: boolean
  onChange(value: T): void
}) {
  const id = useId()
  return (
    <div className={cn("space-y-1.5", disabled && "opacity-35")}>
      <Label id={id} className="h-4 text-ink-2">
        {label}
      </Label>
      <Segmented
        aria-labelledby={id}
        options={options}
        value={value}
        disabled={disabled}
        onChange={onChange}
        // Faint as a whole, the one picked still in ink.
        className="*:disabled:text-choice-idle! *:picked:disabled:bg-choice-selected! *:picked:disabled:text-choice-on-selected!"
      />
    </div>
  )
}
