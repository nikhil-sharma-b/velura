"use client"

import {
  ArrowCounterClockwiseIcon,
  PlusIcon,
  XIcon,
} from "@phosphor-icons/react"
import { type ReactNode, useState } from "react"

import { Button } from "@/components/ui/button"
import { ChangedDot } from "@/components/ui/changed-dot"
import { IconButton } from "@/components/ui/icon-button"
import { Kbd } from "@/components/ui/kbd"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  MAX_SCATTER_AMOUNT,
  MAX_SCATTER_COUNT,
  NO_SCATTER,
} from "@/engine/brush/scatter"
import { TIP_SELECTION_MODES } from "@/engine/brush/tip-sets"
import { cn } from "@/lib/utils"

import {
  type BrushEdit,
  type BrushSetting,
  changedSettings,
  convertLegacyScatter,
  editBrush,
  featherOf,
  hardnessOf,
  isBrushEdited,
  legacyScatterMappings,
  NEW_GRAIN,
  UNIT_COLOR,
} from "../lib/brush-draft"
import { KRITA_TEXTURES, type ShippedTextures } from "../lib/shipped-textures"
import { BrushMappings, TARGET_LABELS } from "./brush-mappings"
import { BrushPreview } from "./brush-preview"
import { SettingLabel, SHEET_SELECT } from "./setting-label"
import { SliderSetting } from "./slider-setting"
import {
  type OwnTextures,
  RoundTipThumb,
  SmoothPaperThumb,
  type TextureKind,
  TextureSelect,
} from "./texture-select"

const TABS = [
  ["shape", "Shape"],
  ["scatter", "Scatter"],
  ["colour", "Colour"],
  ["grain", "Grain"],
  ["rendering", "Rendering"],
  ["dynamics", "Dynamics"],
] as const

/** Why there is nothing to save or to reset. */
const UNCHANGED = "Nothing has changed yet"

/** A setting from none to all of something, read in per cent. */
const SHARE = { min: 0, max: 1, step: 0.01, scale: 100, unit: "%" } as const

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
  changed,
  onToggle,
}: {
  label: string
  summary: string
  checked: boolean
  changed: boolean
  onToggle(): void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex w-full flex-col rounded-md border border-hairline px-2.5 py-2 text-left transition-colors hover:bg-ink/6 active:bg-ink/10 aria-checked:border-ink aria-checked:bg-ink/6"
    >
      <span className="flex items-center gap-1.5 text-label">
        {label}
        {changed && <ChangedDot label={`${label} changed`} />}
      </span>
      <span className="text-meta text-ink-2">{summary}</span>
    </button>
  )
}

type Choice<T extends string> = Readonly<{
  value: T
  label: string
  /** What choosing it does, under its name in the list and after it once chosen. */
  detail?: string
}>

/** A setting that is one of a few named things. */
function ChoiceSetting<T extends string>({
  label,
  name = label,
  value,
  choices,
  changed,
  disabled,
  onChange,
}: {
  label: string
  /** What it is called where the label says too little. */
  name?: string
  value: T
  choices: readonly Choice<T>[]
  changed: boolean
  disabled?: boolean
  onChange(value: T): void
}) {
  const chosen = choices.find((choice) => choice.value === value)
  return (
    <div className="space-y-2">
      <SettingLabel label={label} changed={changed} />
      <Select
        disabled={disabled}
        value={value}
        onValueChange={(next) => onChange(next as T)}
      >
        <SelectTrigger className={SHEET_SELECT} aria-label={name}>
          <SelectValue>
            {[chosen?.label, chosen?.detail].filter(Boolean).join(" — ")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {choices.map((choice) => (
            <SelectItem key={choice.value} value={choice.value}>
              <span className="flex flex-col py-1.5">
                {choice.label}
                {choice.detail && (
                  <span className="text-meta text-ink-2">{choice.detail}</span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** A line that says how a tab's settings work. */
function Hint({ children }: { children: ReactNode }) {
  return <p className="text-meta leading-normal text-ink-2">{children}</p>
}

/** How many frames a tip has to choose between. */
function framesOf(
  id: string | undefined,
  own: OwnTextures,
  shipped: ShippedTextures
): number {
  if (!id) return 1
  return (
    own.get(id)?.texture.frameCount ??
    shipped.ofKind("tip").find((texture) => texture.id === id)?.files.length ??
    1
  )
}

/**
 * The brush editor (D32): the dynamics graph of ticket 05 as a tool rather
 * than an internal model.
 *
 * Six tabs, because a brush has six separable parts and putting them on one
 * page would make each of them harder to read: the tip and how it is spaced,
 * how far its dabs are thrown, how their colour wanders, the paper under it,
 * how the marks combine, and — the substance of it — which input drives which
 * parameter, through a curve the artist draws. The preview is over the tabs
 * and what is under them scrolls, so every control is in view of the stroke.
 *
 * The editor never touches the engine directly. It is given the working brush
 * and hands back the next one; the host decides that the working brush is what
 * paints and that the saved brush is untouched until Save. That is what keeps
 * this a view of a `Brush` and nothing more.
 *
 * It is a sheet over the painting rather than a dialog: a brush is judged by
 * the mark it makes on the piece, so the canvas beside it stays paintable, and
 * every edit reaches the next stroke without a confirm step.
 */
export function BrushEditor({
  brush,
  saved,
  origin,
  textures,
  own,
  onClose,
  onEscape,
  onEdit,
  onImportTexture,
  onSave,
  onSaveAsNew,
  shipped = KRITA_TEXTURES,
}: {
  /** The working brush: what the pen is painting with right now. */
  brush: Brush
  /** The brush as it was last saved, which the working one may be ahead of. */
  saved: Brush
  /**
   * Whose the brush is. Only the artist's own can be saved over: one that
   * came with the app, or has since been deleted, has nothing to write to.
   */
  origin: "builtin" | "own" | "gone"
  /** Texture ids the engine can resolve, so a brush cannot name a missing one. */
  textures: readonly string[]
  /** The textures the artist brought, which have names and frames of their own. */
  own: OwnTextures
  /**
   * Textures the engine fetches the first time a brush names one, and so
   * offered here before it holds them. Listed once each, under their own
   * names, whether or not one has been loaded into `textures` yet.
   */
  shipped?: ShippedTextures
  /** Dismisses the editor; Escape inside it does the same. */
  onClose(): void
  /** Escape, pressed in the editor: something in front of it may go first. */
  onEscape(): void
  onEdit(next: Brush): void
  /**
   * Brings a texture in from files, keeps it and puts it on the brush. A tip
   * may be a `.gbr`, a `.gih`, or PNGs taken together as a tip set's frames.
   * Absent in a host with nowhere to keep one, and then no import is offered
   * rather than one that loses it.
   */
  onImportTexture?(files: File[], kind: TextureKind): Promise<void>
  /** Writes the working brush over the saved one. Settles once it is done with. */
  onSave(): Promise<unknown>
  onSaveAsNew(): Promise<unknown>
}) {
  const apply = (edit: BrushEdit) => onEdit(editBrush(brush, edit))
  const { dynamics, grain, shape } = brush
  const scatter = brush.scatter ?? NO_SCATTER
  const color = brush.color ?? UNIT_COLOR
  const { wet, fluid, blot } = brush.rendering
  const blender = isBlender(brush)
  const laying = wet
    ? "Lays colour and drags the paint under it along"
    : "Lays colour over the paint under it"
  const wetSummary = blender ? "Drags the paint under it and lays none" : laying
  const legacyScatter = legacyScatterMappings(brush)
  const edited = isBrushEdited(saved, brush)
  const changes = changedSettings(saved, brush)
  const changed = (setting: BrushSetting) => changes.has(setting)

  /** Why the last file did not come in, by the brush and control it was for. */
  const [importProblem, setImportProblem] = useState<{
    brush: string
    kind: TextureKind
    message: string
  } | null>(null)
  const problemWith = (kind: TextureKind) =>
    importProblem?.brush === brush.id && importProblem.kind === kind
      ? importProblem.message
      : null
  /** The mapping open under Dynamics, kept while another tab is looked at. */
  const [openMapping, setOpenMapping] = useState(0)
  const [saving, setSaving] = useState<"over" | "new" | null>(null)
  const keep = (how: "over" | "new") => {
    setSaving(how)
    void (how === "over" ? onSave() : onSaveAsNew()).finally(() =>
      setSaving(null)
    )
  }
  /** For either Save, which keeps its focus once there is nothing to save. */
  const saveButton = (how: "over" | "new") => ({
    busy: saving === how && "Saving…",
    // While the other is at work it is held back without a word: the brush did
    // change, and the wait is a short one.
    "aria-disabled": saving !== null,
    disabled: !edited,
    reason: UNCHANGED,
    onClick: () => keep(how),
  })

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

  const importInto =
    (kind: TextureKind) =>
    (files: File[]): void => {
      setImportProblem(null)
      onImportTexture?.(files, kind).catch((error: unknown) =>
        setImportProblem({
          brush: brush.id,
          kind,
          message:
            // The browser's own words are about its decoder, not the picture.
            error instanceof Error && !(error instanceof DOMException)
              ? error.message
              : "That image could not be imported.",
        })
      )
    }
  const chooseTip = (tipTextureId: string | null) => {
    setImportProblem(null)
    apply({ shape: { tipTextureId } })
  }
  const choosePaper = (textureId: string | null) => {
    setImportProblem(null)
    apply({ grain: textureId ? { ...NEW_GRAIN, ...grain, textureId } : null })
  }
  const textureSelect = {
    textures: textures.filter((id) => !shipped.has(id)),
    own,
    shipped,
  }
  const hasFrames = framesOf(shape.tipTextureId, own, shipped) > 1
  /** What the grain sliders show with no paper for them to be about. */
  const tooth = grain ?? NEW_GRAIN

  return (
    <section
      aria-label="Brush editor"
      className="flex min-h-0 flex-1 flex-col px-5 pt-5 pb-4"
      onKeyDown={(event) => {
        // Only a key pressed in the editor itself: a select's list is portaled
        // out of it and dismisses itself on Escape without closing the editor.
        if (
          event.key !== "Escape" ||
          !event.currentTarget.contains(event.target as Node)
        )
          return
        event.preventDefault()
        onEscape()
      }}
    >
      <header className="flex h-7 shrink-0 items-center gap-2 text-body">
        <h2 className="truncate font-medium">{brush.name}</h2>
        <span
          role="status"
          data-testid="brush-standing"
          className="shrink-0 text-ink-2"
        >
          {[origin === "builtin" && "Built-in", edited && "Edited"]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <IconButton
          label="Close brush editor"
          shortcut={<Kbd>Esc</Kbd>}
          side="left"
          size="icon-sm"
          onClick={onClose}
          className="ml-auto"
        >
          <XIcon className="size-5" />
        </IconButton>
      </header>
      <div className="mt-4 h-24 shrink-0 rounded-lg border border-hairline bg-paper px-3.5 py-2.5 text-ink">
        <BrushPreview brush={brush} className="size-full" />
      </div>
      <Tabs defaultValue="shape" className="mt-4 min-h-0 flex-1 gap-0">
        {/* Six tabs do not fit the sheet's width in one row: two rows of
            three keep every name whole rather than scrolling it. */}
        <TabsList className="grid w-full shrink-0 grid-cols-3">
          {TABS.map(([value, label]) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <Body tab="shape">
          <TextureSelect
            {...textureSelect}
            label="Tip"
            kind="tip"
            value={shape.tipTextureId ?? null}
            none="Round (procedural)"
            noneThumb={<RoundTipThumb hardness={hardnessOf(shape.feather)} />}
            changed={changed("tip")}
            problem={problemWith("tip")}
            onChange={chooseTip}
            accept="image/*,.gbr,.gih"
            multiple
            onImport={onImportTexture && importInto("tip")}
          />
          <SliderSetting
            label="Size"
            changed={changed("size")}
            value={shape.radius}
            min={0.5}
            max={200}
            step={0.5}
            scale={2}
            decimals={1}
            unit="px"
            onChange={(radius) => apply({ shape: { radius } })}
          />
          <SliderSetting
            {...SHARE}
            label="Hardness"
            changed={changed("hardness")}
            // A texture is its own edge, and takes the place of the round one.
            disabled={!!shape.tipTextureId}
            value={hardnessOf(shape.feather)}
            onChange={(hardness) =>
              apply({ shape: { feather: featherOf(hardness) } })
            }
          />
          <SliderSetting
            {...SHARE}
            label="Roundness"
            changed={changed("roundness")}
            value={shape.roundness}
            min={0.05}
            onChange={(roundness) => apply({ shape: { roundness } })}
          />
          <SliderSetting
            label="Angle"
            changed={changed("angle")}
            value={shape.angle}
            min={0}
            max={1}
            step={1 / 360}
            scale={360}
            unit="°"
            onChange={(angle) => apply({ shape: { angle } })}
          />
          <SliderSetting
            {...SHARE}
            label="Spacing"
            changed={changed("spacing")}
            value={shape.spacing}
            min={0.02}
            max={2}
            onChange={(spacing) => apply({ shape: { spacing } })}
          />
          {/* Last, and always there, so that taking up a tip with several
              frames moves nothing. */}
          <Select
            disabled={!hasFrames}
            value={shape.tipSelection ?? "random"}
            onValueChange={(value) => {
              const mode = TIP_SELECTION_MODES.find((mode) => mode === value)
              if (mode) apply({ shape: { tipSelection: mode } })
            }}
          >
            <SelectTrigger
              className={cn(SHEET_SELECT, "data-[size=default]:h-8")}
              aria-label="Frame selection"
            >
              <span
                className={cn(
                  "flex items-center gap-1.5",
                  hasFrames && "text-ink-2"
                )}
              >
                Frame selection
                {changed("tipSelection") && (
                  <ChangedDot label="Frame selection changed" />
                )}
              </span>
              <span className="ml-auto">
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              {TIP_SELECTION_MODES.map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {mode[0].toUpperCase() + mode.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Body>

        <Body tab="scatter">
          {legacyScatter.length > 0 && (
            <div
              role="status"
              className="space-y-2 rounded-lg border border-hairline p-3 text-meta leading-normal"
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
            changed={changed("scatter.amount")}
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
            changed={changed("scatter.count")}
            value={scatter.count}
            min={1}
            max={MAX_SCATTER_COUNT}
            step={1}
            onChange={(count) =>
              apply({ scatter: { ...scatter, count: Math.round(count) } })
            }
          />
          <ChoiceSetting
            label="Thrown"
            name="Scatter axes"
            changed={changed("scatter.axes")}
            disabled={scatter.amount === 0}
            value={scatter.axes}
            choices={[
              { value: "across", label: "Across the stroke" },
              { value: "both", label: "Across and along it" },
            ]}
            onChange={(axes) => apply({ scatter: { ...scatter, axes } })}
          />
          <Hint>
            How far each dab may be thrown off the path, in dab radii. A Scatter
            mapping under Dynamics scales it per dab.
          </Hint>
        </Body>

        <Body tab="colour">
          {(["hue", "saturation", "lightness"] as const).map((target) => {
            const label = TARGET_LABELS[target]
            const mapped = dynamics.some(
              (modulator) => modulator.target === target
            )
            return (
              <div key={target} className="space-y-1.5">
                <SliderSetting
                  {...SHARE}
                  label={`${label} jitter`}
                  changed={changed(`color.${target}`)}
                  value={color[target]}
                  onChange={(value) =>
                    apply({ color: { ...color, [target]: value } })
                  }
                />
                {!mapped && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-meta"
                    onClick={() => {
                      setOpenMapping(dynamics.length)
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
                    }}
                  >
                    <PlusIcon />
                    Vary {label.toLowerCase()} per dab
                  </Button>
                )}
              </div>
            )
          })}
          <Hint>
            Each dab&apos;s colour moves by what Dynamics maps onto hue,
            saturation and lightness, scaled here. Randomness gives jitter;
            pressure or stroke progress give a shift the hand controls.
          </Hint>
        </Body>

        <Body tab="grain">
          <TextureSelect
            {...textureSelect}
            label="Paper"
            kind="grain"
            value={grain?.textureId ?? null}
            none="Smooth (no grain)"
            noneThumb={<SmoothPaperThumb />}
            changed={changed("paper")}
            problem={problemWith("grain")}
            onChange={choosePaper}
            onImport={onImportTexture && importInto("grain")}
          />
          {/* One line either way, so the sliders under it stay where they are. */}
          <Hint>
            {grain
              ? "Movement is how far the grain travels with the brush."
              : "Choose a paper to set its grain."}
          </Hint>
          <SliderSetting
            {...SHARE}
            label="Grain scale"
            changed={changed("grain.scale")}
            disabled={!grain}
            value={tooth.scale}
            min={0.25}
            max={8}
            step={0.05}
            onChange={(scale) => grain && apply({ grain: { ...grain, scale } })}
          />
          <SliderSetting
            {...SHARE}
            label="Grain depth"
            changed={changed("grain.depth")}
            disabled={!grain}
            value={tooth.depth}
            onChange={(depth) => grain && apply({ grain: { ...grain, depth } })}
          />
          <SliderSetting
            {...SHARE}
            label="Grain movement"
            changed={changed("grain.movement")}
            disabled={!grain}
            value={tooth.movement}
            onChange={(movement) =>
              grain && apply({ grain: { ...grain, movement } })
            }
          />
        </Body>

        <Body tab="rendering">
          <div className="space-y-2">
            <MediumSwitch
              label="Fluid"
              summary={
                fluid
                  ? "Lays water and pigment that run until they dry"
                  : "Lays paint that stays where it is put"
              }
              checked={!!fluid}
              changed={changed("fluid")}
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
              changed={changed("blot")}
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
                changed={changed("wet")}
                onToggle={() =>
                  apply({
                    rendering: {
                      wet: wet ? null : { pickup: DEFAULT_WET_PICKUP },
                    },
                  })
                }
              />
            )}
          </div>
          {fluid &&
            FLUID_SETTINGS.map(({ field, label }) => (
              <SliderSetting
                {...SHARE}
                key={field}
                label={label}
                changed={changed(`fluid.${field}`)}
                value={fluid[field]}
                onChange={(value) =>
                  apply({ rendering: { fluid: { ...fluid, [field]: value } } })
                }
              />
            ))}
          {blot &&
            BLOT_SETTINGS.map(({ field, label }) => (
              <SliderSetting
                {...SHARE}
                key={field}
                label={label}
                changed={changed(`blot.${field}`)}
                value={blot[field]}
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
              {...SHARE}
              label="Pickup"
              changed={changed("pickup")}
              value={wet.pickup}
              onChange={(pickup) => apply({ rendering: { wet: { pickup } } })}
            />
          )}
          {/* A fluid brush has no use for accumulation, and keeps its opacity:
              that is pigment a dab carries. Nor has a blot, whose opacity is
              how strongly a dab takes. */}
          {!wet && !fluid && !blot && (
            <ChoiceSetting
              label="Dabs within a stroke"
              name="Accumulation"
              changed={changed("accumulation")}
              value={brush.rendering.accumulation}
              choices={[
                {
                  value: "coverage",
                  label: "Coverage",
                  detail: "a crossing stays flat",
                },
                {
                  value: "buildup",
                  label: "Buildup",
                  detail: "a crossing darkens",
                },
              ]}
              onChange={(accumulation) =>
                apply({ rendering: { accumulation } })
              }
            />
          )}
          {!wet && (
            <SliderSetting
              {...SHARE}
              label="Opacity"
              changed={changed("opacity")}
              value={brush.rendering.opacity}
              onChange={(opacity) => apply({ rendering: { opacity } })}
            />
          )}
          <div>
            <SliderSetting
              {...SHARE}
              label={wet ? "Flow (colour laid)" : "Flow"}
              changed={changed("flow")}
              value={brush.rendering.flow}
              onChange={(flow) => apply({ rendering: { flow } })}
            />
            {/* Flow has a cliff at zero on a wet brush (D41): there it stops
                trading with a load and drags from the pixel behind. Said here,
                where the slider that crosses it is. The region is always
                there and only its words come and go, so that crossing the
                cliff is announced. */}
            <p
              role="status"
              className="text-meta leading-normal text-ink-2 not-empty:mt-1.5"
            >
              {blender &&
                "Blender: lays nothing, drags what is there. Pickup sets how hard. Above zero, flow trades with a load of its own instead, and a low flow barely marks."}
            </p>
          </div>
        </Body>

        <Body tab="dynamics">
          <BrushMappings
            mappings={dynamics}
            saved={saved.dynamics}
            wet={!!wet}
            fluid={!!fluid}
            open={openMapping}
            onOpen={setOpenMapping}
            onChange={(next) => apply({ dynamics: next })}
          />
        </Body>
      </Tabs>

      {/* Edits are already on the brush in the hand; what Save changes is the
          brush they are measured against, and Reset is the way back to it. All
          are off until the working brush has moved, and hold on to the focus,
          so that Escape still closes the editor from them. */}
      <footer className="mt-4 flex shrink-0 items-center gap-2 border-t border-hairline pt-3.5">
        <IconButton
          label="Reset to saved"
          disabled={!edited || saving !== null}
          reason={!edited && UNCHANGED}
          onClick={() => {
            setImportProblem(null)
            onEdit(saved)
          }}
          className="mr-auto"
        >
          <ArrowCounterClockwiseIcon />
        </IconButton>
        <Button
          variant={origin === "own" ? "outline" : "default"}
          {...saveButton("new")}
        >
          Save as new
        </Button>
        {origin === "own" && <Button {...saveButton("over")}>Save</Button>}
      </footer>
    </section>
  )
}

/**
 * What is under the tabs, scrolling on its own between them and the footer. It
 * runs to the sheet's edge, so that its scrollbar is there and the ring round
 * a control in it is never cut off. The rows are 20 apart to the eye: a slider's
 * is 2 higher than the words in it.
 */
function Body({ tab, children }: { tab: string; children: ReactNode }) {
  return (
    <TabsContent
      value={tab}
      className="scroll-rounded -mx-5 mt-4 min-h-0 space-y-[18px] overflow-y-auto overscroll-contain py-1 pr-2.5 pl-5 [scrollbar-gutter:stable]"
    >
      {children}
    </TabsContent>
  )
}
