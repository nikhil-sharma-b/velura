"use client"

import { PlusIcon, TrashIcon, XIcon } from "@phosphor-icons/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { PressureCurve } from "@/components/ui/pressure-curve"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  type Brush,
  type BrushBlot,
  type BrushFluid,
  type BrushWet,
  DEFAULT_BLOT,
  DEFAULT_FLUID,
  DEFAULT_WET_PICKUP,
  isBlender,
} from "@/engine/brush/brush"
import {
  TIP_SELECTION_MODES,
  type TipSelectionMode,
} from "@/engine/brush/tip-sets"
import {
  MAX_SCATTER_AMOUNT,
  MAX_SCATTER_COUNT,
  NO_SCATTER,
  type ScatterAxes,
} from "@/engine/brush/scatter"
import { LINEAR_CURVE } from "@/engine/brush/curve"
import {
  type DynamicsMix,
  type DynamicsSource,
  type DynamicsTarget,
  isOffsetTarget,
  type Modulator,
  targetLimit,
} from "@/engine/brush/dynamics"

import {
  type BrushEdit,
  convertLegacyScatter,
  editBrush,
  featherOf,
  hardnessOf,
  legacyScatterMappings,
  newModulator,
  UNIT_COLOR,
} from "../lib/brush-draft"
import {
  KRITA_TEXTURES,
  type ShippedTexture,
  type ShippedTextures,
} from "../lib/shipped-textures"
import { BrushPreview } from "./brush-preview"
import { SliderSetting } from "./slider-setting"
import { IconButton } from "./icon-button"

/**
 * The brush editor (D32): the dynamics graph of ticket 05 as a tool rather
 * than an internal model.
 *
 * Six tabs, because a brush has six separable parts and putting them on one
 * page would make each of them harder to read: the tip and how it is spaced,
 * how far its dabs are thrown, how their colour wanders, the paper under it,
 * how the marks combine, and — the substance of it — which input drives which
 * parameter, through a curve the artist draws.
 *
 * The editor never touches the engine directly. It is given the working brush
 * and hands back the next one; the host decides that the working brush is what
 * paints and that the saved brush is untouched until Save. That is what keeps
 * this a view of a `Brush` and nothing more, and what will let the brush
 * library (D25) reuse it over a brush that is not the one in the hand.
 *
 * It docks in the studio's panel column rather than opening as a dialog: a
 * brush is judged by the mark it makes on the piece, so the canvas stays
 * uncovered and paintable while the editor is open, and every edit reaches
 * the next stroke without a confirm step.
 */

const SOURCE_LABELS: Record<DynamicsSource, string> = {
  pressure: "Pressure",
  tilt: "Tilt",
  tiltDirection: "Tilt direction",
  velocity: "Speed",
  direction: "Direction",
  random: "Randomness",
  strokeProgress: "Stroke progress",
}

/**
 * The targets, as the editor shows them.
 *
 * One entry per target rather than a table of labels beside a table of
 * ceilings: adding a target to the graph should be one edit here, not three.
 * `drawn` says whether a renderer consumes it yet: every target in the graph
 * is drawn today, but a target added ahead of its renderer should say so: an
 * artist mapping onto one deserves to be told it does nothing on the canvas
 * today rather than left wondering why the stroke never changes.
 */
const TARGETS: Record<DynamicsTarget, { label: string; drawn: boolean }> = {
  size: { label: "Size", drawn: true },
  opacity: { label: "Opacity", drawn: true },
  flow: { label: "Flow", drawn: true },
  angle: { label: "Angle", drawn: true },
  roundness: { label: "Roundness", drawn: true },
  grainDepth: { label: "Grain depth", drawn: true },
  scatter: { label: "Scatter", drawn: true },
  pickup: { label: "Pickup", drawn: true },
  water: { label: "Water", drawn: true },
  hue: { label: "Hue", drawn: true },
  saturation: { label: "Saturation", drawn: true },
  lightness: { label: "Lightness", drawn: true },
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
  return (Object.keys(TARGETS) as DynamicsTarget[]).filter(
    (target) => offered(target) || target === current
  )
}

/**
 * A fluid brush's five settings (D42), in the order paint meets them: what a
 * dab carries, how long it stays wet, how far it runs, and what drying leaves.
 */
const FLUID_SETTINGS: readonly { field: keyof BrushFluid; label: string }[] = [
  { field: "water", label: "Water" },
  { field: "drying", label: "Drying" },
  { field: "bleed", label: "Bleed" },
  { field: "edge", label: "Edge" },
  { field: "granulation", label: "Granulation" },
]

/**
 * A blot brush's two settings (fluid brushes 17): what a dab takes out of a
 * wet wash where it lands at full strength.
 */
const BLOT_SETTINGS: readonly { field: keyof BrushBlot; label: string }[] = [
  { field: "water", label: "Water taken" },
  { field: "pigment", label: "Pigment taken" },
]

/** One of the Rendering tab's switches: what it turns on, and what that does. */
function MediumSwitch({
  label,
  summary,
  checked,
  onToggle,
}: {
  label: string
  summary: string
  checked: boolean
  onToggle(): void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex w-full flex-col rounded-lg border border-studio-edge px-2.5 py-2 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-checked:border-primary/50 aria-checked:bg-primary/5"
    >
      <span className="text-xs text-foreground">{label}</span>
      <span className="text-[11px] leading-tight text-muted-foreground">
        {summary}
      </span>
    </button>
  )
}

function targetLabel(target: DynamicsTarget): string {
  const { label, drawn } = TARGETS[target]
  return drawn ? label : `${label} (not drawn yet)`
}

const MIX_LABELS: Record<DynamicsMix, string> = {
  multiply: "Scales it",
  add: "Adds to it",
  replace: "Replaces it",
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

function TextureSelect({
  label,
  value,
  textures,
  shipped,
  noneLabel,
  names,
  onChange,
  onImport,
  accept = "image/*",
  multiple = false,
}: {
  label: string
  value: string | null
  textures: readonly string[]
  /** The shipped textures of this kind, offered whether loaded yet or not. */
  shipped: readonly ShippedTexture[]
  noneLabel: string
  /** What the artist called the textures they imported, by id. */
  names?: ReadonlyMap<string, string>
  onChange(id: string | null): void
  /** Brings a texture in from files and selects it (24/25). */
  onImport?(files: File[]): void
  /** What the picker offers; a tip also takes GIMP's files. */
  accept?: string
  /** Whether several files may be chosen at once, as a tip set's frames. */
  multiple?: boolean
}) {
  const NONE = "__none__"
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs">{label}</Label>
        {onImport && (
          // A file input rather than a button that opens one: the browser's
          // own picker is the only way to a file, and dressing it up as
          // something else costs the keyboard path to it.
          <label className="cursor-pointer text-xs text-muted-foreground underline underline-offset-2">
            Import…
            <input
              type="file"
              accept={accept}
              multiple={multiple}
              aria-label={`Import a ${label.toLowerCase()} texture`}
              className="sr-only"
              onChange={(event) => {
                const files = [...(event.target.files ?? [])]
                // Cleared, so importing the same file twice in a row is a
                // change the input reports rather than silently swallows.
                event.target.value = ""
                if (files.length) onImport(files)
              }}
            />
          </label>
        )}
      </div>
      <Select
        value={value ?? NONE}
        onValueChange={(next) => onChange(next === NONE ? null : next)}
      >
        <SelectTrigger className="w-full" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{noneLabel}</SelectItem>
          {textures.map((id) => (
            <SelectItem key={id} value={id}>
              {names?.get(id) ?? id[0].toUpperCase() + id.slice(1)}
            </SelectItem>
          ))}
          {shipped.length > 0 && (
            <SelectGroup>
              <SelectLabel>From Krita</SelectLabel>
              {shipped.map((texture) => (
                <SelectItem key={texture.id} value={texture.id}>
                  {texture.name}
                  {texture.files.length > 1
                    ? ` (${texture.files.length} frames)`
                    : ""}
                </SelectItem>
              ))}
            </SelectGroup>
          )}
        </SelectContent>
      </Select>
    </div>
  )
}

function Mapping({
  modulator,
  index,
  wet,
  fluid,
  onChange,
  onRemove,
}: {
  modulator: Modulator
  index: number
  /** Whether the brush is wet, and so has a pickup to map onto. */
  wet: boolean
  /** Whether the brush is fluid, and so has water to map onto. */
  fluid: boolean
  onChange(next: Modulator): void
  onRemove(): void
}) {
  // The engine's own limits for this target, so the control offers exactly
  // what the graph accepts — no value it would clamp away, and none withheld.
  const [low, high] = targetLimit(modulator.target)
  const step = (high - low) / 100
  return (
    <section
      className="space-y-3 border border-border/70 p-3"
      data-testid={`mapping-${index}`}
    >
      <div className="flex items-center gap-2">
        <Select
          value={modulator.source}
          onValueChange={(source) =>
            onChange({ ...modulator, source: source as DynamicsSource })
          }
        >
          <SelectTrigger
            className="flex-1"
            aria-label={`Mapping ${index + 1} input`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SOURCE_LABELS).map(([source, label]) => (
              <SelectItem key={source} value={source}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-muted-foreground">→</span>
        <Select
          value={modulator.target}
          onValueChange={(value) => {
            const target = value as DynamicsTarget
            // A target the current mix is invalid on takes the mix a new
            // mapping onto it would have had, rather than being rejected by
            // the engine the moment the artist chooses it.
            const mix = mixesFor(target).includes(modulator.mix)
              ? modulator.mix
              : newModulator(target).mix
            // The range is in the target's units, so it moves with it — onto
            // the neutral-to-full span, which is what a new mapping starts at.
            const limit = targetLimit(target)
            onChange({
              ...modulator,
              target,
              mix,
              range: [limit[0], Math.min(1, limit[1])],
            })
          }}
        >
          <SelectTrigger
            className="flex-1"
            aria-label={`Mapping ${index + 1} parameter`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {targetsFor(wet, fluid, modulator.target).map((target) => (
              <SelectItem key={target} value={target}>
                {targetLabel(target)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <IconButton
          label="Remove mapping"
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove mapping ${index + 1}`}
          onClick={onRemove}
        >
          <TrashIcon />
        </IconButton>
      </div>

      <div className="flex items-center gap-2">
        <Select
          value={modulator.mix}
          onValueChange={(mix) =>
            onChange({ ...modulator, mix: mix as DynamicsMix })
          }
        >
          <SelectTrigger
            className="w-40"
            aria-label={`Mapping ${index + 1} mix`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {mixesFor(modulator.target).map((mix) => (
              <SelectItem key={mix} value={mix}>
                {MIX_LABELS[mix]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground tabular-nums">
          {modulator.range[0].toFixed(2)} → {modulator.range[1].toFixed(2)}
        </span>
      </div>
      <Slider
        aria-label={`Mapping ${index + 1} range`}
        min={low}
        max={high}
        step={step}
        value={[modulator.range[0], modulator.range[1]]}
        onValueChange={([low, high]) =>
          onChange({ ...modulator, range: [low, high] })
        }
      />
      {/* The curve widget and the engine share `engine/brush/curve`, so the
          shape drawn here is the one evaluated per dab, not a redrawing. */}
      <PressureCurve
        size="lg"
        value={[...(modulator.curve ?? LINEAR_CURVE)]}
        onChange={(curve) => onChange({ ...modulator, curve })}
      />
    </section>
  )
}

export function BrushEditor({
  brush,
  textures,
  textureNames,
  edited,
  problem,
  onClose,
  onEdit,
  onImportTexture,
  onSave,
  onRevert,
  shipped = KRITA_TEXTURES,
}: {
  /** The working brush: what the pen is painting with right now. */
  brush: Brush
  /** Texture ids the engine can resolve, so a brush cannot name a missing one. */
  textures: readonly string[]
  /** Names for the artist's own textures; an id is shown where none is. */
  textureNames?: ReadonlyMap<string, string>
  /**
   * Textures the engine fetches the first time a brush names one, and so
   * offered here before it holds them. Listed once each, under their own
   * names, whether or not one has been loaded into `textures` yet.
   */
  shipped?: ShippedTextures
  /** Whether the working brush has moved away from the saved one. */
  edited: boolean
  /** Why keeping the brush failed, if it did. A brush is an hour's work. */
  problem?: string | null
  /** Dismisses the editor; Escape inside it does the same. */
  onClose(): void
  onEdit(next: Brush): void
  /**
   * Brings a texture in from files and resolves with the id it is stored
   * under, so the brush can name it. A tip may be a `.gbr`, a `.gih`, or PNGs
   * taken together as a tip set's frames. Absent in a host with nowhere to
   * keep one, and then no import is offered rather than one that loses it.
   */
  onImportTexture?(
    files: File[],
    kind: "tip" | "grain"
  ): Promise<{ id: string; selection?: TipSelectionMode }>
  onSave(): void
  onRevert(): void
}) {
  const apply = (edit: BrushEdit) => onEdit(editBrush(brush, edit))
  const dynamics = brush.dynamics
  const grain = brush.grain
  const scatter = brush.scatter ?? NO_SCATTER
  const color = brush.color ?? UNIT_COLOR
  const wet = brush.rendering.wet
  const fluid = brush.rendering.fluid
  const blot = brush.rendering.blot
  const blender = isBlender(brush)
  const laying = wet
    ? "Lays colour and drags the paint under it along"
    : "Lays colour over the paint under it"
  const wetSummary = blender ? "Drags the paint under it and lays none" : laying
  const legacyScatter = legacyScatterMappings(brush)
  const [importProblem, setImportProblem] = useState<string | null>(null)
  /**
   * The wet setting a brush had when it was made fluid. A brush is one or the
   * other (D42), so fluid takes wet off the brush; it is kept here, by brush,
   * for fluid going off again to put back.
   */
  const [dried, setDried] = useState<{ id: string; wet: BrushWet } | null>(null)
  const toggleFluid = () => {
    if (!fluid) {
      if (!blot) setDried(wet ? { id: brush.id, wet } : null)
      apply({ rendering: { fluid: { ...DEFAULT_FLUID } } })
      return
    }
    const restored = dried?.id === brush.id ? dried.wet : null
    setDried(null)
    apply({ rendering: { fluid: null, wet: restored } })
  }
  // A blot is neither wet nor fluid (fluid brushes 17): turned on it takes
  // either off, and turned off it puts back the wet setting fluid kept.
  const toggleBlot = () => {
    if (!blot) {
      if (!fluid) setDried(wet ? { id: brush.id, wet } : null)
      apply({ rendering: { blot: { ...DEFAULT_BLOT } } })
      return
    }
    const restored = dried?.id === brush.id ? dried.wet : null
    setDried(null)
    apply({ rendering: { blot: null, wet: restored } })
  }
  const own = textures.filter((id) => !shipped.has(id))

  /**
   * Imports a file and puts the result where it was asked for. The texture is
   * selected only once it is stored: a tip the brush named before the store
   * had it would be a brush pointing at nothing on the next machine.
   */
  const importTexture = (
    files: File[],
    kind: "tip" | "grain",
    select: (imported: { id: string; selection?: TipSelectionMode }) => void
  ) => {
    if (!onImportTexture) return
    setImportProblem(null)
    void onImportTexture(files, kind).then(select, (error: unknown) =>
      setImportProblem(
        error instanceof Error
          ? error.message
          : "That image could not be imported."
      )
    )
  }

  return (
    <section
      aria-label="Brush editor"
      className="flex flex-col gap-3 p-3"
      onKeyDown={(event) => {
        // Only a key pressed in the editor itself: a select's list is portaled
        // out of it and dismisses itself on Escape without closing the editor.
        if (
          event.key !== "Escape" ||
          !event.currentTarget.contains(event.target as Node)
        )
          return
        event.preventDefault()
        onClose()
      }}
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="truncate text-sm font-medium">{brush.name}</h2>
        <IconButton
          label="Close brush editor"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
        >
          <XIcon />
        </IconButton>
      </header>
      {/* The preview sits above the tabs rather than inside one: every tab
            changes what it shows, and an artist dialling a brush in by eye
            should never have to leave a control to see what it did. */}
      <BrushPreview
        brush={brush}
        className="h-24 w-full border border-border/70 bg-card text-foreground"
      />
      {(importProblem ?? problem) && (
        <p role="alert" className="text-xs text-destructive">
          {importProblem ?? problem}
        </p>
      )}
      <Tabs defaultValue="shape">
        {/* Six tabs do not fit the panel's width in one row: two rows of
            three keep every name whole rather than scrolling the panel. */}
        <TabsList className="grid w-full grid-cols-3 gap-px *:h-7 group-data-horizontal/tabs:h-auto">
          <TabsTrigger value="shape">Shape</TabsTrigger>
          <TabsTrigger value="scatter">Scatter</TabsTrigger>
          <TabsTrigger value="colour">Colour</TabsTrigger>
          <TabsTrigger value="grain">Grain</TabsTrigger>
          <TabsTrigger value="rendering">Rendering</TabsTrigger>
          <TabsTrigger value="dynamics">Dynamics</TabsTrigger>
        </TabsList>

        <TabsContent value="shape" className="space-y-3">
          <TextureSelect
            label="Tip"
            value={brush.shape.tipTextureId ?? null}
            textures={own}
            shipped={shipped.ofKind("tip")}
            noneLabel="Round (procedural)"
            names={textureNames}
            onChange={(tipTextureId) => apply({ shape: { tipTextureId } })}
            accept="image/*,.gbr,.gih"
            multiple
            onImport={
              onImportTexture &&
              ((files) =>
                importTexture(files, "tip", ({ id, selection }) =>
                  apply({
                    shape: {
                      tipTextureId: id,
                      // A hose says how it picks a cell; a set of PNGs does not.
                      tipSelection: selection ?? brush.shape.tipSelection,
                    },
                  })
                ))
            }
          />
          {brush.shape.tipTextureId && (
            <div className="space-y-1.5">
              <Label className="text-xs">Frame selection</Label>
              <Select
                value={brush.shape.tipSelection ?? "random"}
                onValueChange={(value) => {
                  const mode = TIP_SELECTION_MODES.find(
                    (mode) => mode === value
                  )
                  if (mode) apply({ shape: { tipSelection: mode } })
                }}
              >
                <SelectTrigger aria-label="Frame selection" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIP_SELECTION_MODES.map((mode) => (
                    <SelectItem key={mode} value={mode}>
                      {mode[0].toUpperCase() + mode.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <SliderSetting
            label="Size"
            value={brush.shape.radius}
            min={0.5}
            max={200}
            step={0.5}
            scale={2}
            decimals={1}
            unit="px"
            onChange={(radius) => apply({ shape: { radius } })}
          />
          <SliderSetting
            label="Hardness"
            value={hardnessOf(brush.shape.feather)}
            min={0}
            max={1}
            step={0.01}
            scale={100}
            unit="%"
            onChange={(hardness) =>
              apply({ shape: { feather: featherOf(hardness) } })
            }
          />
          <SliderSetting
            label="Roundness"
            value={brush.shape.roundness}
            min={0.05}
            max={1}
            step={0.01}
            scale={100}
            unit="%"
            onChange={(roundness) => apply({ shape: { roundness } })}
          />
          <SliderSetting
            label="Angle"
            value={brush.shape.angle}
            min={0}
            max={1}
            step={1 / 360}
            scale={360}
            unit="°"
            onChange={(angle) => apply({ shape: { angle } })}
          />
          <SliderSetting
            label="Spacing"
            value={brush.shape.spacing}
            min={0.02}
            max={2}
            step={0.01}
            scale={100}
            unit="% of tip"
            onChange={(spacing) => apply({ shape: { spacing } })}
          />
        </TabsContent>

        <TabsContent value="scatter" className="space-y-3">
          {legacyScatter.length > 0 && (
            <div
              role="status"
              className="space-y-2 border border-border p-2 text-xs dark:border-amber-500/50"
            >
              <p>
                {legacyScatter.length === 1
                  ? "A scatter mapping was"
                  : `${legacyScatter.length} scatter mappings were`}{" "}
                made when scatter was a distance. It now scales the amount
                below, and this brush has none, so{" "}
                {legacyScatter.length === 1 ? "it throws" : "they throw"}{" "}
                nothing.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(convertLegacyScatter(brush))}
              >
                Convert to an amount
              </Button>
            </div>
          )}
          <SliderSetting
            label="Scatter amount"
            value={scatter.amount}
            min={0}
            max={MAX_SCATTER_AMOUNT}
            step={0.05}
            decimals={2}
            unit="× radius"
            onChange={(amount) => apply({ scatter: { ...scatter, amount } })}
          />
          <SliderSetting
            label="Dabs per step"
            value={scatter.count}
            min={1}
            max={MAX_SCATTER_COUNT}
            step={1}
            decimals={0}
            onChange={(count) =>
              apply({ scatter: { ...scatter, count: Math.round(count) } })
            }
          />
          <div className="space-y-1.5">
            <Label className="text-xs">Thrown</Label>
            <Select
              value={scatter.axes}
              onValueChange={(axes) =>
                apply({ scatter: { ...scatter, axes: axes as ScatterAxes } })
              }
            >
              <SelectTrigger className="w-full" aria-label="Scatter axes">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="across">Across the stroke</SelectItem>
                <SelectItem value="both">Across and along it</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">
            How far each dab may be thrown off the path, in dab radii. A Scatter
            mapping under Dynamics scales it per dab.
          </p>
        </TabsContent>

        <TabsContent value="colour" className="space-y-3">
          {(["hue", "saturation", "lightness"] as const).map((target) => {
            const label = TARGETS[target].label
            const mapped = dynamics.some(
              (modulator) => modulator.target === target
            )
            return (
              <div key={target} className="space-y-1.5">
                <SliderSetting
                  label={`${label} jitter`}
                  value={color[target]}
                  min={0}
                  max={1}
                  step={0.01}
                  scale={100}
                  unit="%"
                  onChange={(value) =>
                    apply({ color: { ...color, [target]: value } })
                  }
                />
                {!mapped && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-xs"
                    onClick={() =>
                      apply({
                        // Full scale on a random hue is any colour at all;
                        // a tenth is a jitter, and the slider is there.
                        color: {
                          ...color,
                          [target]: Math.min(color[target], 0.1),
                        },
                        dynamics: [
                          ...dynamics,
                          {
                            source: "random",
                            target,
                            mix: "add",
                            range: target === "hue" ? [0, 1] : [-1, 1],
                          },
                        ],
                      })
                    }
                  >
                    <PlusIcon />
                    Vary {label.toLowerCase()} per dab
                  </Button>
                )}
              </div>
            )
          })}
          <p className="text-xs text-muted-foreground">
            Each dab&apos;s colour moves by what Dynamics maps onto hue,
            saturation and lightness, scaled here. Randomness gives jitter;
            pressure or stroke progress give a shift the hand controls.
          </p>
        </TabsContent>

        <TabsContent value="grain" className="space-y-3">
          <TextureSelect
            label="Paper"
            value={grain?.textureId ?? null}
            textures={own}
            shipped={shipped.ofKind("grain")}
            noneLabel="Smooth (no grain)"
            names={textureNames}
            onImport={
              onImportTexture &&
              ((files) =>
                importTexture(files, "grain", ({ id: textureId }) =>
                  apply({
                    grain: {
                      scale: grain?.scale ?? 1,
                      depth: grain?.depth ?? 0.6,
                      movement: grain?.movement ?? 0,
                      textureId,
                    },
                  })
                ))
            }
            onChange={(textureId) =>
              apply({
                grain: textureId
                  ? {
                      scale: grain?.scale ?? 1,
                      depth: grain?.depth ?? 0.6,
                      movement: grain?.movement ?? 0,
                      textureId,
                    }
                  : null,
              })
            }
          />
          {grain ? (
            <>
              <SliderSetting
                label="Grain scale"
                value={grain.scale}
                min={0.25}
                max={8}
                step={0.05}
                decimals={2}
                unit="×"
                onChange={(scale) => apply({ grain: { ...grain, scale } })}
              />
              <SliderSetting
                label="Grain depth"
                value={grain.depth}
                min={0}
                max={1}
                step={0.01}
                scale={100}
                unit="%"
                onChange={(depth) => apply({ grain: { ...grain, depth } })}
              />
              <SliderSetting
                label="Grain movement"
                value={grain.movement}
                min={0}
                max={1}
                step={0.01}
                scale={100}
                unit="%"
                onChange={(movement) =>
                  apply({ grain: { ...grain, movement } })
                }
              />
              <p className="text-xs text-muted-foreground">
                Grain sits on the canvas, so the paper stays where it is as the
                brush passes over it. Movement is how much of it travels with
                the brush instead.
              </p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">
              This brush lays ink on a perfectly smooth surface.
            </p>
          )}
        </TabsContent>

        <TabsContent value="rendering" className="space-y-3">
          <MediumSwitch
            label="Fluid"
            summary={
              fluid
                ? "Lays water and pigment that run until they dry"
                : "Lays paint that stays where it is put"
            }
            checked={!!fluid}
            onToggle={toggleFluid}
          />
          <MediumSwitch
            label="Blot"
            summary={
              blot
                ? "Lays nothing and takes water and pigment out of a wet wash"
                : "Lays what it carries"
            }
            checked={!!blot}
            onToggle={toggleBlot}
          />
          {/* A fluid brush lays into the wet surface (D42), and a blot takes
              out of it, and neither is wet as well, so the wet section goes
              while either is on. */}
          {!fluid && !blot && (
            <MediumSwitch
              label="Wet"
              summary={wetSummary}
              checked={!!wet}
              onToggle={() =>
                apply({
                  rendering: {
                    wet: wet ? null : { pickup: DEFAULT_WET_PICKUP },
                  },
                })
              }
            />
          )}
          {fluid &&
            FLUID_SETTINGS.map(({ field, label }) => (
              <SliderSetting
                key={field}
                label={label}
                value={fluid[field]}
                min={0}
                max={1}
                step={0.01}
                scale={100}
                unit="%"
                onChange={(value) =>
                  apply({ rendering: { fluid: { ...fluid, [field]: value } } })
                }
              />
            ))}
          {blot &&
            BLOT_SETTINGS.map(({ field, label }) => (
              <SliderSetting
                key={field}
                label={label}
                value={blot[field]}
                min={0}
                max={1}
                step={0.01}
                scale={100}
                unit="%"
                onChange={(value) =>
                  apply({ rendering: { blot: { ...blot, [field]: value } } })
                }
              />
            ))}
          {/* A wet stroke is written straight to the layer (D41), so what the
              stroke buffer provides cannot apply to it. Those controls are
              hidden and their values left on the brush, where turning wet
              off finds them again. */}
          {wet && (
            <SliderSetting
              label="Pickup"
              value={wet.pickup}
              min={0}
              max={1}
              step={0.01}
              scale={100}
              unit="%"
              onChange={(pickup) => apply({ rendering: { wet: { pickup } } })}
            />
          )}
          {/* A fluid brush has no use for accumulation, and keeps its opacity:
              that is pigment a dab carries. Nor has a blot, whose opacity is
              how strongly a dab takes. */}
          {!wet && !fluid && !blot && (
            <div className="space-y-1.5">
              <Label className="text-xs">Dabs within a stroke</Label>
              <Select
                value={brush.rendering.accumulation}
                onValueChange={(accumulation) =>
                  apply({
                    rendering: {
                      accumulation: accumulation as "coverage" | "buildup",
                    },
                  })
                }
              >
                <SelectTrigger className="w-full" aria-label="Accumulation">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="coverage">
                    Coverage — a crossing stays flat
                  </SelectItem>
                  <SelectItem value="buildup">
                    Buildup — a crossing darkens
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          {!wet && (
            <SliderSetting
              label="Opacity"
              value={brush.rendering.opacity}
              min={0}
              max={1}
              step={0.01}
              scale={100}
              unit="%"
              onChange={(opacity) => apply({ rendering: { opacity } })}
            />
          )}
          <SliderSetting
            label={wet ? "Flow (colour laid)" : "Flow"}
            value={brush.rendering.flow}
            min={0}
            max={1}
            step={0.01}
            scale={100}
            unit="%"
            onChange={(flow) => apply({ rendering: { flow } })}
          />
          {/* Flow has a cliff at zero on a wet brush (D41): there it stops
              trading with a load and drags from the pixel behind. Said here,
              where the slider that crosses it is. The region is always
              there and only its words come and go, so that crossing the cliff
              is announced; empty, it gives back the gap it would take. */}
          <p
            role="status"
            className="text-xs text-muted-foreground empty:-mt-3"
          >
            {blender &&
              "Blender: lays nothing, drags what is there. Pickup sets how hard. Above zero, flow trades with a load of its own instead, and a low flow barely marks."}
          </p>
        </TabsContent>

        <TabsContent value="dynamics" className="space-y-3">
          {dynamics.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Nothing the artist does with the pen reaches this brush yet. Add a
              mapping to drive a parameter from pressure, tilt, speed or
              randomness.
            </p>
          )}
          {dynamics.map((modulator, index) => (
            <Mapping
              key={index}
              index={index}
              modulator={modulator}
              wet={!!wet}
              fluid={!!fluid}
              onChange={(next) =>
                apply({
                  dynamics: dynamics.map((existing, at) =>
                    at === index ? next : existing
                  ),
                })
              }
              onRemove={() =>
                apply({
                  dynamics: dynamics.filter((_, at) => at !== index),
                })
              }
            />
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              apply({ dynamics: [...dynamics, newModulator("size")] })
            }
          >
            <PlusIcon />
            Add mapping
          </Button>
        </TabsContent>
      </Tabs>

      <footer className="flex items-center gap-2">
        {/* Edits are already on the brush in the hand; what Save changes is
              the brush they are measured against, and Revert is the way back
              to it. Both are dead until the working brush has actually moved. */}
        <span className="mr-auto text-xs text-muted-foreground">
          {edited ? "Unsaved changes" : "No changes"}
        </span>
        <Button variant="ghost" size="sm" disabled={!edited} onClick={onRevert}>
          Revert
        </Button>
        <Button size="sm" disabled={!edited} onClick={onSave}>
          Save brush
        </Button>
      </footer>
    </section>
  )
}
