"use client"

import {
  ArrowRightIcon,
  CaretDownIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"
import { ChangedDot } from "@/components/ui/changed-dot"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { LINEAR_CURVE } from "@/engine/brush/curve"
import {
  type DynamicsMix,
  type DynamicsSource,
  type DynamicsTarget,
  isOffsetTarget,
  type Modulator,
  targetLimit,
} from "@/engine/brush/dynamics"
import { cn } from "@/lib/utils"

import {
  changedMappings,
  type MappingChange,
  newModulator,
} from "../lib/brush-draft"
import { CurveThumb, DynamicsCurve } from "./dynamics-curve"
import { IconButton } from "./icon-button"

/** The inputs, and what the two ends of each are called. */
export const SOURCES: Record<
  DynamicsSource,
  { label: string; low: string; high: string }
> = {
  pressure: { label: "Pressure", low: "Light", high: "Firm" },
  tilt: { label: "Tilt", low: "Upright", high: "Flat" },
  tiltDirection: { label: "Tilt direction", low: "0°", high: "360°" },
  velocity: { label: "Speed", low: "Slow", high: "Fast" },
  direction: { label: "Direction", low: "0°", high: "360°" },
  random: { label: "Random", low: "Low", high: "High" },
  strokeProgress: { label: "Stroke progress", low: "Start", high: "End" },
}

/** The parameters, as the editor shows them. */
export const TARGET_LABELS: Record<DynamicsTarget, string> = {
  size: "Size",
  opacity: "Opacity",
  flow: "Flow",
  angle: "Angle",
  roundness: "Roundness",
  grainDepth: "Grain depth",
  scatter: "Scatter",
  pickup: "Pickup",
  water: "Water",
  hue: "Hue",
  saturation: "Saturation",
  lightness: "Lightness",
}

const MIX_LABELS: Record<DynamicsMix, string> = {
  multiply: "Scales it",
  add: "Adds to it",
  replace: "Replaces it",
}

/**
 * The targets a mapping may be moved onto. Pickup is a wet brush's alone
 * (D41) and water a fluid brush's (D42), so a brush that is neither is not
 * offered them; a mapping already on one keeps it listed, since the mapping
 * stays on the brush while wet or fluid is off.
 */
function targetsFor(
  wet: boolean,
  fluid: boolean,
  current: DynamicsTarget
): DynamicsTarget[] {
  const offered = (target: DynamicsTarget) =>
    target === "pickup" ? wet : target === "water" ? fluid : true
  return (Object.keys(TARGET_LABELS) as DynamicsTarget[]).filter(
    (target) => offered(target) || target === current
  )
}

/**
 * The mixes a target accepts. An offset target refuses a multiply, so it is
 * never offered rather than offered and then thrown back by the engine.
 */
function mixesFor(target: DynamicsTarget): DynamicsMix[] {
  return isOffsetTarget(target)
    ? ["add", "replace"]
    : ["multiply", "add", "replace"]
}

/** Whether a target goes round, and so is told in degrees. */
const isTurn = (target: DynamicsTarget) =>
  target === "angle" || target === "hue"

/** One end of a range, in its target's own units: a turn, or a share. */
function inUnits(target: DynamicsTarget, value: number): string {
  return isTurn(target)
    ? `${Math.round(value * 360)}°`
    : `${Math.round(value * 100)}%`
}

const mappingLabel = ({ source, target }: Modulator) =>
  `${SOURCES[source].label} → ${TARGET_LABELS[target]}`

/**
 * The arrow between an input and what it drives. The Latin subset of Inter has
 * none, and the one a borrowed face draws is longer and thinner: it is drawn as
 * an icon the size of Inter's, and the character stays as the text.
 */
export function DrivesArrow() {
  return (
    <>
      <span className="sr-only">→</span>
      <ArrowRightIcon
        aria-hidden
        weight="regular"
        className="inline-block size-[1.05em] align-[-0.15em]"
      />
    </>
  )
}

const FIELD = "w-full min-w-0 bg-transparent [&>svg]:size-5"

/** The mapping being worked on, with everything about it to hand. */
function OpenMapping({
  modulator,
  name,
  wet,
  fluid,
  change,
  onChange,
  onRemove,
}: {
  modulator: Modulator
  /** What its controls are named after, there being several mappings. */
  name: string
  wet: boolean
  fluid: boolean
  change: MappingChange
  onChange(next: Modulator): void
  onRemove(): void
}) {
  const { source, target, range } = modulator
  const { low, high } = SOURCES[source]
  // The engine's own limits for this target, so the control offers exactly
  // what the graph accepts — no value it would clamp away, and none withheld.
  const [least, most] = targetLimit(target)
  return (
    <div className="space-y-2 rounded-lg border border-hairline p-3">
      <div className="flex items-center gap-1.5">
        <Select
          value={source}
          onValueChange={(next) =>
            onChange({ ...modulator, source: next as DynamicsSource })
          }
        >
          <SelectTrigger className={FIELD} aria-label={`${name} input`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SOURCES).map(([id, { label }]) => (
              <SelectItem key={id} value={id}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span aria-hidden className="shrink-0 text-label text-ink-2">
          <DrivesArrow />
        </span>
        <Select
          value={target}
          onValueChange={(value) => {
            const next = value as DynamicsTarget
            // A target the current mix is invalid on takes the mix a new
            // mapping onto it would have had, rather than being rejected by
            // the engine the moment the artist chooses it.
            const mix = mixesFor(next).includes(modulator.mix)
              ? modulator.mix
              : newModulator(next).mix
            // The range is in the target's units, so it moves with it — onto
            // the neutral-to-full span, which is what a new mapping starts at.
            const limit = targetLimit(next)
            onChange({
              ...modulator,
              target: next,
              mix,
              range: [limit[0], Math.min(1, limit[1])],
            })
          }}
        >
          <SelectTrigger className={FIELD} aria-label={`${name} parameter`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {targetsFor(wet, fluid, target).map((id) => (
              <SelectItem key={id} value={id}>
                {TARGET_LABELS[id]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <IconButton
          label="Remove mapping"
          aria-label={`Remove mapping: ${mappingLabel(modulator)}`}
          onClick={onRemove}
        >
          <TrashIcon className="size-5" />
        </IconButton>
      </div>
      <DynamicsCurve
        label={`${name} curve`}
        low={
          <>
            {low}
            {change.curve && <ChangedDot label={`${name} curve changed`} />}
          </>
        }
        high={high}
        value={modulator.curve ?? LINEAR_CURVE}
        onChange={(curve) => onChange({ ...modulator, curve })}
      />
      {/* As a slider's row is, 2 higher than the words in it. */}
      <div className="-mt-0.5 space-y-1">
        <div className="flex h-5 items-center gap-1.5 text-label text-ink-2">
          Range
          {change.range && <ChangedDot label={`${name} range changed`} />}
          <span className="ml-auto text-ink tabular-nums">
            {inUnits(target, range[0])} – {inUnits(target, range[1])}
          </span>
        </div>
        <Slider
          aria-label={`${name} range`}
          min={least}
          max={most}
          step={isTurn(target) ? 1 / 360 : 0.01}
          value={[...range]}
          onValueChange={([from, to]) =>
            onChange({ ...modulator, range: [from, to] })
          }
        />
      </div>
      <Select
        value={modulator.mix}
        onValueChange={(mix) =>
          onChange({ ...modulator, mix: mix as DynamicsMix })
        }
      >
        <SelectTrigger
          className={cn(FIELD, "gap-1.5")}
          aria-label={`${name} mix`}
        >
          <span className="flex items-center gap-1.5 text-ink-2">
            Mix
            {change.mix && <ChangedDot label={`${name} mix changed`} />}
          </span>
          <span className="ml-auto">
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent>
          {mixesFor(target).map((mix) => (
            <SelectItem key={mix} value={mix}>
              {MIX_LABELS[mix]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/**
 * What the pen does to the brush. One mapping is open at a time and the rest
 * are folded to a row, so the list is short enough to see whole.
 */
export function BrushMappings({
  mappings,
  saved,
  wet,
  fluid,
  open,
  onOpen,
  onChange,
}: {
  mappings: readonly Modulator[]
  /** The mappings of the saved brush, which these are told apart from. */
  saved: readonly Modulator[]
  /** Whether the brush is wet, and so has a pickup to map onto. */
  wet: boolean
  /** Whether the brush is fluid, and so has water to map onto. */
  fluid: boolean
  /** The place in the list of the open one; past its end is the last. */
  open: number
  onOpen(index: number): void
  onChange(mappings: Modulator[]): void
}) {
  const changes = changedMappings(saved, mappings)
  const shown = Math.min(open, mappings.length - 1)
  const list = useRef<HTMLDivElement>(null)
  const add = useRef<HTMLButtonElement>(null)
  /** The one just opened, whose row went as it did and took the focus along. */
  const wanted = useRef<number | null>(null)
  useEffect(() => {
    if (wanted.current !== shown) return
    wanted.current = null
    const mapping = list.current?.querySelector(
      `[data-testid="mapping-${shown}"]`
    )
    mapping?.scrollIntoView({ block: "nearest" })
    mapping?.querySelector("button")?.focus({ preventScroll: true })
  }, [shown])
  const unfold = (index: number) => {
    wanted.current = index
    onOpen(index)
  }

  return (
    <div ref={list} className="space-y-3">
      {mappings.length === 0 && (
        <p className="text-label leading-normal text-ink-2">
          Nothing from the pen drives this brush yet. Map pressure, tilt or
          speed to any setting.
        </p>
      )}
      {mappings.map((modulator, index) => (
        <div key={index} data-testid={`mapping-${index}`}>
          {index === shown ? (
            <OpenMapping
              modulator={modulator}
              name={`Mapping ${index + 1}`}
              wet={wet}
              fluid={fluid}
              change={changes[index]}
              onChange={(next) =>
                onChange(
                  mappings.map((other, at) => (at === index ? next : other))
                )
              }
              onRemove={() => {
                // Its button goes with it, so the focus goes where the next
                // mapping would come from.
                add.current?.focus()
                onChange(mappings.filter((_, at) => at !== index))
              }}
            />
          ) : (
            <button
              type="button"
              aria-expanded={false}
              onClick={() => unfold(index)}
              className="flex h-11 w-full items-center gap-1.5 rounded-lg border border-hairline px-3 text-label transition-colors duration-tooltip hover:bg-ink/6 active:bg-ink/10"
            >
              <span className="truncate">
                {SOURCES[modulator.source].label} <DrivesArrow />{" "}
                {TARGET_LABELS[modulator.target]}
              </span>
              {Object.values(changes[index]).includes(true) && (
                <ChangedDot label={`Mapping ${index + 1} changed`} />
              )}
              <span className="ml-auto flex items-center gap-2">
                <CurveThumb curve={modulator.curve ?? LINEAR_CURVE} />
                <CaretDownIcon aria-hidden className="size-5" />
              </span>
            </button>
          )}
        </div>
      ))}
      <Button
        ref={add}
        variant="outline"
        className="h-9 w-full rounded-md border-dashed"
        onClick={() => {
          unfold(mappings.length)
          onChange([...mappings, newModulator("size")])
        }}
      >
        <PlusIcon className="size-5" />
        Add mapping
      </Button>
    </div>
  )
}
