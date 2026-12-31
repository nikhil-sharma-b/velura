"use client"

import { useId, useState } from "react"

import { ChangedDot } from "@/components/ui/changed-dot"
import { Segmented } from "@/components/ui/segmented"
import { Select, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  isArtBrushKind,
  MAX_PRESSURE_CURVE,
  MAX_SCATTER_OFFSET,
  MAX_SCATTER_SIZE,
  MAX_SCATTER_SPACING,
  MIN_PRESSURE_CURVE,
  MIN_SCATTER_SIZE,
  MIN_SCATTER_SPACING,
  type ArtBrush,
  type PatternShape,
  type PatternSource,
  type PatternSourceArt,
  type ProfileParams,
  type ScatterParams,
  type VectorBrush,
} from "@/engine/brush/vector-brush"
import { remakePatternBrush } from "@/engine/doc/vector-brush"
import { flattenPath, MAX_TAPER } from "@/engine/doc/vector-path"
import { pathData } from "@/engine/store/export-svg"
import { cn } from "@/lib/utils"

import {
  assignRole,
  byRatio,
  bySquare,
  changedVectorSettings,
  drawnAxis,
  keepsATile,
  reachesBrush,
  roleOf,
  type ShapeRole,
  type VectorSetting,
} from "../lib/vector-brush-draft"
import {
  BrushSheet,
  type BrushOrigin,
  Hint,
  SheetBody,
  SheetFooter,
  SheetPreview,
} from "./brush-sheet"
import { CapPicture, PICTURE_SEGMENTS } from "./cap-picture"
import { type Choice, ChoiceList, ChoiceSetting } from "./choice-setting"
import { SettingLabel } from "./setting-label"
import { SliderSetting } from "./slider-setting"

const PRESSURE_CURVE = byRatio(MIN_PRESSURE_CURVE, MAX_PRESSURE_CURVE)
const SPACING = byRatio(MIN_SCATTER_SPACING, MAX_SCATTER_SPACING)
const SIZE = byRatio(MIN_SCATTER_SIZE, MAX_SCATTER_SIZE)
const OFFSET = bySquare(MAX_SCATTER_OFFSET)

/** A control off as a whole: faint, with the one picked still in ink. */
const FAINT_SEGMENTS =
  "opacity-35 *:disabled:text-choice-idle! *:picked:disabled:*:data-fill:bg-choice-selected! *:picked:disabled:text-choice-on-selected!"

const CAPS = [
  ["style", "Shape style", "style"],
  ["round", "Round", "round"],
  ["flat", "Flat", "butt"],
] as const

const FITS = [
  ["stretch", "Stretch"],
  ["repeat", "Repeat"],
] as const
const FIT_SUMMARIES = {
  stretch: "One copy, as long as the stroke",
  repeat: "Copies laid end to end",
}

const CORNERS = [
  ["bend", "Bend"],
  ["split", "Split"],
] as const
const CORNER_SUMMARIES = {
  bend: "The art bends round a sharp turn",
  split: "The art starts afresh at a sharp turn",
}

const ROLES: readonly Choice<ShapeRole>[] = [
  {
    value: "tile",
    label: "Tile",
    detail: "Fills the stroke between the caps",
  },
  {
    value: "start",
    label: "Start cap",
    detail: "Drawn once, where the stroke begins",
  },
  {
    value: "end",
    label: "End cap",
    detail: "Drawn once, where the stroke ends",
  },
]

type Changed = (setting: VectorSetting) => boolean

/**
 * The brush editor on a vector brush: the sheet the other brushes are edited
 * in, with three tabs. What does not reach the brush is off and not hidden,
 * so that nothing moves.
 */
export function VectorBrushEditor({
  brush,
  saved,
  origin,
  onClose,
  onEscape,
  onEdit,
  onSave,
  onSaveAsNew,
}: {
  /** The working brush: what the pen is drawing with right now. */
  brush: VectorBrush
  /** The brush as it was last saved, or as it was made. */
  saved: VectorBrush
  origin: BrushOrigin
  onClose(): void
  onEscape(): void
  onEdit(next: VectorBrush): void
  onSave(): Promise<unknown>
  onSaveAsNew(): Promise<unknown>
}) {
  const changes = changedVectorSettings(saved, brush)
  const edited = changes.size > 0
  // A dot is against what was saved, which a new brush has none of.
  const changed: Changed = (setting) => origin !== "new" && changes.has(setting)
  const { params } = brush
  const set = (patch: Partial<ProfileParams>) =>
    onEdit({ ...brush, params: { ...params, ...patch } })
  const draws = isArtBrushKind(brush.kind)
  const nib = brush.kind === "calligraphy"
  // The third tab is named after the brush.
  const kindTab =
    brush.kind === "pattern"
      ? "Pattern"
      : brush.kind === "scatter"
        ? "Scatter"
        : "Nib"

  /** A setting from none to `max` of something, read in per cent. */
  const share = (
    setting: VectorSetting,
    label: string,
    value: number,
    onChange: (value: number) => void,
    { max = 1, disabled = !reachesBrush(brush, setting) } = {}
  ) => (
    <SliderSetting
      label={label}
      value={value}
      min={0}
      max={max}
      step={0.01}
      scale={100}
      unit="%"
      changed={changed(setting)}
      disabled={disabled}
      onChange={onChange}
    />
  )
  const textures = [
    ["smoothing", "Smoothing"],
    ["tremor", "Tremor"],
    ["wiggle", "Wiggle"],
    ["grain", "Paper grain"],
    ["grainPressure", "Grain at a light touch or taper"],
    ["pressureTone", "Lighter at a light touch or taper"],
  ] as const
  const capsOff = !reachesBrush(brush, "caps")

  return (
    <BrushSheet
      name={brush.name}
      origin={origin}
      edited={edited}
      onClose={onClose}
      onEscape={onEscape}
    >
      <SheetPreview brush={brush} />
      {/* A brush just made from shapes opens on what was made of them. */}
      <Tabs
        defaultValue={origin === "new" ? "kind" : "width"}
        className="mt-4 min-h-0 flex-1 gap-0"
      >
        <TabsList className="grid w-full shrink-0 grid-cols-3">
          <TabsTrigger value="width">Width</TabsTrigger>
          <TabsTrigger value="texture">Texture</TabsTrigger>
          <TabsTrigger value="kind">{kindTab}</TabsTrigger>
        </TabsList>

        <SheetBody tab="width">
          {draws && (
            <Hint short>
              Only pressure and thinning reach a {brush.kind}’s width.
            </Hint>
          )}
          <SwitchSetting
            label="Pressure controls width"
            checked={params.pressure}
            changed={changed("pressure")}
            onChange={(pressure) => set({ pressure })}
          />
          <SliderSetting
            label="Pressure curve"
            value={params.pressureCurve}
            min={MIN_PRESSURE_CURVE}
            max={MAX_PRESSURE_CURVE}
            step={0.05}
            decimals={2}
            curve={PRESSURE_CURVE}
            changed={changed("pressureCurve")}
            disabled={!reachesBrush(brush, "pressureCurve")}
            onChange={(pressureCurve) => set({ pressureCurve })}
          />
          {share("thinning", "Velocity thinning", params.thinning, (thinning) =>
            set({ thinning })
          )}
          {share("minWidth", "Minimum width", params.minWidth, (minWidth) =>
            set({ minWidth })
          )}
          {share(
            "startTaper",
            "Start taper",
            params.taper.start,
            (start) => set({ taper: { ...params.taper, start } }),
            { max: MAX_TAPER }
          )}
          {share(
            "endTaper",
            "End taper",
            params.taper.end,
            (end) => set({ taper: { ...params.taper, end } }),
            { max: MAX_TAPER }
          )}
          <div className="space-y-2">
            <SettingLabel
              label="Caps"
              changed={changed("caps")}
              disabled={capsOff}
            />
            <Segmented
              aria-label="Caps"
              value={params.caps}
              disabled={capsOff}
              options={CAPS.map(([value, label, ends]) => [
                value,
                <>
                  <CapPicture ends={ends} />
                  {label}
                </>,
              ])}
              onChange={(caps) => set({ caps })}
              className={cn(PICTURE_SEGMENTS, capsOff && FAINT_SEGMENTS)}
            />
          </div>
        </SheetBody>

        <SheetBody tab="texture">
          {draws && (
            <Hint short>
              A {brush.kind} keeps its own shapes: only smoothing and paper
              grain reach it.
            </Hint>
          )}
          {textures.map(([key, label]) => (
            <div key={key}>
              {share(key, label, params[key], (value) => set({ [key]: value }))}
            </div>
          ))}
        </SheetBody>

        <SheetBody tab="kind">
          {brush.kind === "pattern" ? (
            <PatternSettings
              brush={brush}
              builtin={origin === "builtin"}
              changed={changed}
              onEdit={onEdit}
            />
          ) : brush.kind === "scatter" ? (
            <ScatterSettings brush={brush} changed={changed} onEdit={onEdit} />
          ) : (
            <>
              <SwitchSetting
                label="Draw with a calligraphy nib"
                checked={nib}
                changed={changed("nib")}
                onChange={(on) =>
                  onEdit({
                    id: brush.id,
                    name: brush.name,
                    params,
                    kind: on ? "calligraphy" : "profile",
                  })
                }
              />
              <SliderSetting
                label="Nib angle"
                value={params.nibAngle}
                min={0}
                max={180}
                step={1}
                unit="°"
                changed={changed("nibAngle")}
                disabled={!nib}
                onChange={(nibAngle) => set({ nibAngle })}
              />
              {share(
                "minWidth",
                "Nib edge",
                params.minWidth,
                (minWidth) => set({ minWidth }),
                { disabled: !nib }
              )}
              {share(
                "fixation",
                "Fixation",
                params.fixation,
                (fixation) => set({ fixation }),
                { disabled: !nib }
              )}
              {nib && (
                <Hint short>
                  Below 100% the nib follows the pen’s tilt. A mouse keeps the
                  nib angle.
                </Hint>
              )}
            </>
          )}
        </SheetBody>
      </Tabs>
      <SheetFooter
        origin={origin}
        edited={edited}
        onReset={() => onEdit(saved)}
        onSave={onSave}
        onSaveAsNew={onSaveAsNew}
      />
    </BrushSheet>
  )
}

/** A setting that is on or off. */
function SwitchSetting({
  label,
  checked,
  changed,
  onChange,
}: {
  label: string
  checked: boolean
  changed: boolean
  onChange(checked: boolean): void
}) {
  const id = useId()
  return (
    <div className="flex h-5 items-center justify-between text-label">
      <span className="flex items-center gap-1.5">
        <label htmlFor={id}>{label}</label>
        {changed && <ChangedDot label={`${label} changed`} />}
      </span>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="w-8 [&>span]:data-checked:translate-x-3.5"
      />
    </div>
  )
}

/** One of two ways, with a line on what the one picked does. */
function WaySetting<T extends string>({
  label,
  value,
  options,
  summaries,
  changed,
  onChange,
}: {
  label: string
  value: T
  options: readonly (readonly [T, string])[]
  summaries: Record<T, string>
  changed: boolean
  onChange(value: T): void
}) {
  const summary = useId()
  return (
    <div className="space-y-2">
      <SettingLabel label={label} changed={changed} />
      <Segmented
        aria-label={label}
        aria-describedby={summary}
        value={value}
        options={options}
        onChange={onChange}
      />
      <p id={summary} className="text-meta leading-[15px] text-ink-2">
        {summaries[value]}
      </p>
    </div>
  )
}

/** What a refusal is said under: the axis's select, or the shapes. */
type Refusal = Readonly<{
  /** The brush it was refused for, as it was: any change is past it. */
  brush: VectorBrush
  at: "axis" | "shapes"
  /** The shape whose role was not taken. */
  shape?: string
  why: string
}>

function PatternSettings({
  brush,
  builtin,
  changed,
  onEdit,
}: {
  brush: ArtBrush<"pattern">
  builtin: boolean
  changed: Changed
  onEdit(next: VectorBrush): void
}) {
  const { pattern } = brush
  const source = pattern.source ?? null
  const [refusal, setRefusal] = useState<Refusal | null>(null)
  const refused = refusal?.brush === brush ? refusal : null
  const set = (patch: Partial<typeof pattern>) =>
    onEdit({ ...brush, pattern: { ...pattern, ...patch } })

  /** The art made again from its shapes as `made` assigns them. */
  const remake = (
    art: PatternSourceArt,
    made: PatternSource,
    at: Pick<Refusal, "at" | "shape">
  ) => {
    const refuse = (why: string) => setRefusal({ brush, ...at, why })
    if (!keepsATile(art, made)) return refuse("One shape has to stay the tile.")
    try {
      onEdit(remakePatternBrush(brush, made))
    } catch (error) {
      refuse(error instanceof Error ? error.message : "That could not be done.")
    }
  }

  const axis = source?.made.axis ?? "horizontal"
  const drawn = source ? drawnAxis(source.made) : null
  const axes: Choice<string>[] = [
    {
      value: "horizontal",
      label: "Horizontal",
      detail: "Across the middle, left to right",
    },
    {
      value: "vertical",
      label: "Vertical",
      detail: "Down the middle, top to bottom",
    },
    // Only an open line can be run along.
    ...(source?.shapes ?? []).flatMap((shape, i) =>
      shape.line
        ? [
            {
              value: `drawn:${shape.id}`,
              label: `Along shape ${i + 1}`,
              detail: "The line you drew",
            },
          ]
        : []
    ),
  ]

  return (
    <>
      <WaySetting
        label="Fit"
        value={pattern.mode}
        options={FITS}
        summaries={FIT_SUMMARIES}
        changed={changed("fit")}
        onChange={(mode) => set({ mode })}
      />
      <WaySetting
        label="Corners"
        value={pattern.corners}
        options={CORNERS}
        summaries={CORNER_SUMMARIES}
        changed={changed("cornerStyle")}
        onChange={(corners) => set({ corners })}
      />
      <ChoiceSetting
        label="Spine axis"
        brief
        value={typeof axis === "object" ? `drawn:${axis.drawn}` : axis}
        choices={axes}
        changed={changed("axis")}
        disabled={!source}
        problem={refused?.at === "axis" ? refused.why : null}
        onChange={(value) => {
          if (!source) return
          remake(
            source,
            {
              ...source.made,
              axis: value.startsWith("drawn:")
                ? { drawn: value.slice("drawn:".length) }
                : (value as "horizontal" | "vertical"),
            },
            { at: "axis" }
          )
        }}
      />
      {source ? (
        <div role="group" aria-label="Shapes" className="space-y-2">
          <SettingLabel
            label="Shapes"
            changed={false}
            problem={refused?.at === "shapes" ? refused.why : null}
          />
          {source.shapes.map((shape, i) => {
            const name = `Shape ${i + 1}`
            const role = roleOf(source.made, shape.id)
            const isAxis = shape.id === drawn
            return (
              <div
                key={shape.id}
                className="flex h-8 items-center gap-2.5 text-label"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-sm border border-hairline bg-paper text-ink">
                  <ShapePicture shape={shape} />
                </span>
                <span className="flex flex-1 items-center gap-1.5">
                  {name}
                  {changed(`shape:${shape.id}`) && (
                    <ChangedDot label={`${name} changed`} />
                  )}
                </span>
                <Select
                  disabled={isAxis}
                  value={role}
                  onValueChange={(next) =>
                    remake(
                      source,
                      assignRole(source.made, shape.id, next as ShapeRole),
                      { at: "shapes", shape: shape.id }
                    )
                  }
                >
                  <SelectTrigger
                    aria-label={`${name} role`}
                    aria-invalid={refused?.shape === shape.id}
                    className="w-32 rounded-md bg-transparent pr-2.5 pl-2 [&>svg]:size-5"
                  >
                    <SelectValue>
                      {isAxis
                        ? "Axis"
                        : ROLES.find(({ value }) => value === role)?.label}
                    </SelectValue>
                  </SelectTrigger>
                  <ChoiceList choices={ROLES} className="w-65" />
                </Select>
              </div>
            )
          })}
        </div>
      ) : (
        <Hint short>
          {builtin ? "A built-in pattern" : "This pattern"} keeps no shapes to
          choose from, so its axis and caps are fixed.
        </Hint>
      )}
    </>
  )
}

/** One shape of a pattern's kept art, small: what it fills, and its line. */
function ShapePicture({ shape }: { shape: PatternShape }) {
  const outlines = [...shape.paths, ...(shape.line ? [shape.line] : [])]
  const points = outlines.flatMap((path) => flattenPath(path).points)
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
  // Fitted to 22 of the 24, whichever way it is longer.
  const side = (Math.max(right - left, bottom - top, 1e-6) * 24) / 22
  return (
    <svg
      aria-hidden
      className="size-6 fill-current"
      viewBox={`${(left + right - side) / 2} ${(top + bottom - side) / 2} ${side} ${side}`}
    >
      <path d={shape.paths.map(pathData).join(" ")} />
      {shape.line && (
        <path
          d={pathData(shape.line)}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  )
}

function ScatterSettings({
  brush,
  changed,
  onEdit,
}: {
  brush: ArtBrush<"scatter">
  changed: Changed
  onEdit(next: VectorBrush): void
}) {
  const { scatter } = brush
  const set = (patch: Partial<ScatterParams>) =>
    onEdit({ ...brush, scatter: { ...scatter, ...patch } })
  const share = (
    key: "spacing" | "size" | "sizeJitter" | "rotationJitter" | "offsetJitter",
    label: string,
    range: Pick<Parameters<typeof SliderSetting>[0], "min" | "max" | "curve">
  ) => (
    <SliderSetting
      {...range}
      label={label}
      value={scatter[key]}
      step={0.01}
      scale={100}
      unit="%"
      changed={changed(key)}
      onChange={(value) => set({ [key]: value })}
    />
  )
  return (
    <>
      {share("spacing", "Spacing", {
        min: MIN_SCATTER_SPACING,
        max: MAX_SCATTER_SPACING,
        curve: SPACING,
      })}
      {share("size", "Size", {
        min: MIN_SCATTER_SIZE,
        max: MAX_SCATTER_SIZE,
        curve: SIZE,
      })}
      {share("sizeJitter", "Size jitter", { min: 0, max: 1 })}
      {share("rotationJitter", "Rotation jitter", { min: 0, max: 1 })}
      {share("offsetJitter", "Offset jitter", {
        min: 0,
        max: MAX_SCATTER_OFFSET,
        curve: OFFSET,
      })}
      <SwitchSetting
        label="Align to path"
        checked={scatter.align}
        changed={changed("align")}
        onChange={(align) => set({ align })}
      />
      <Hint short>Spacing, size and offset: % of the stroke width.</Hint>
    </>
  )
}
