"use client"

import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  FILTER_LABELS,
  MAX_BLUR_RADIUS,
  type Engine,
  type EngineSnapshot,
  type Filter,
  type FilterKind,
} from "@/engine"
import { cn } from "@/lib/utils"

import { findSummary } from "../lib/layer-tree"
import { RULER_SIZE } from "./rulers-and-guides"
import { SliderSetting } from "./slider-setting"

/** The radius bounds feathering offers, in document pixels. */
const MIN_FEATHER_RADIUS = 1
const MAX_FEATHER_RADIUS = 200

/**
 * The one card for a filter and for feathering a selection (app redesign 09):
 * above the bottom edge, so the painting stays in view, with a switch between
 * before and after. Closed any way but Apply, it changes nothing.
 *
 * It is a dialog under a clear overlay. The painting is seen as it will be
 * kept, and a press on it puts it back rather than reaching a layer whose
 * pixels are being redrawn.
 */
function FilterCard({
  open,
  title,
  chip,
  notice,
  held = false,
  shown,
  rulersVisible,
  onShownChange,
  onApply,
  onCancel,
  children,
}: {
  open: boolean
  title: string
  /** What the card has to say about itself, at the end of the title's line. */
  chip?: ReactNode
  /** What has gone wrong, under the title. The card grows upward for it. */
  notice?: ReactNode
  /** There is nothing to keep, or not yet, and Apply is held back. */
  held?: boolean
  /** The painting shows the change, rather than itself untouched. */
  shown: boolean
  rulersVisible: boolean
  onShownChange(shown: boolean): void
  onApply(): void
  onCancel(): void
  /** The sliders. */
  children: ReactNode
}) {
  const cancel = useRef<HTMLButtonElement>(null)

  /** Enter applies from anywhere in the card but Cancel. */
  function applyOnEnter(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Enter" || event.target === cancel.current) return
    event.preventDefault()
    event.stopPropagation()
    // Still held from choosing the command that opened the card.
    if (event.repeat) return
    // A number being typed is set as its field is left.
    if (event.target instanceof HTMLInputElement) event.currentTarget.focus()
    if (!held) onApply()
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent
        aria-describedby={undefined}
        overlayClassName="bg-transparent"
        showCloseButton={false}
        // Over the middle of the bottom edge, which the rulers move along.
        style={
          rulersVisible
            ? { left: `calc(50% + ${RULER_SIZE / 2}px)` }
            : undefined
        }
        className="top-auto bottom-19.5 block w-80 translate-y-0 p-4 sm:max-w-none"
        onKeyDownCapture={applyOnEnter}
        onOpenAutoFocus={(event) => {
          const card = event.currentTarget as HTMLElement
          event.preventDefault()
          card.querySelector<HTMLElement>('[role="slider"]')?.focus()
        }}
      >
        <div className="flex h-5.5 items-center justify-between">
          <DialogTitle className="text-label font-medium">{title}</DialogTitle>
          <span role="status">{chip}</span>
        </div>
        {notice}
        <div className="mt-3 space-y-3">{children}</div>
        <div className="mt-3.5 flex items-center gap-2">
          <Label className="mr-auto text-ink-2">
            <Switch checked={shown} onCheckedChange={onShownChange} />
            Preview
          </Label>
          <Button ref={cancel} variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button aria-disabled={held} className="px-3.25" onClick={onApply}>
            Apply
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Chip({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex h-5.5 items-center rounded-full bg-ink/6 px-2 text-meta text-ink-2",
        className
      )}
      {...props}
    />
  )
}

/**
 * The selection holds none of the layer (25e), so the filter has nothing to
 * change. The keyboard can stop here to hear why.
 */
function EmptySelectionChip({ layerName }: { layerName: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Chip tabIndex={0} className="text-vermilion-ink">
          Empty selection
        </Chip>
      </TooltipTrigger>
      {/* Wide enough for a layer's name on one line. */}
      <TooltipContent className="max-w-md">
        None of {layerName} is in the selection
        <span className="in-data-[slot=tooltip-content]:text-ink-3">
          nothing will change
        </span>
      </TooltipContent>
    </Tooltip>
  )
}

/** The graphics device was lost, and the preview with it (25d). */
const PREVIEW_STOPPED = (
  <div role="alert" className="mt-3.5 space-y-1">
    <p className="text-label leading-4 font-medium text-vermilion-ink">
      Preview stopped
    </p>
    <p className="text-meta leading-4.5 text-ink-2">
      The graphics card reset, so the layer is back as it was. The preview
      returns with the canvas.
    </p>
  </div>
)

type Setting = {
  key: string
  label: string
  min: number
  max: number
  step?: number
  decimals?: number
  unit?: string
}

/** From nothing taken away to nothing more to add, either side of no change. */
const EITHER_WAY = { min: -100, max: 100 }

const SETTINGS: Record<FilterKind, readonly Setting[]> = {
  hsl: [
    { key: "hue", label: "Hue", min: -180, max: 180, unit: "°" },
    { key: "saturation", label: "Saturation", ...EITHER_WAY },
    { key: "lightness", label: "Lightness", ...EITHER_WAY },
  ],
  brightnessContrast: [
    { key: "brightness", label: "Brightness", ...EITHER_WAY },
    { key: "contrast", label: "Contrast", ...EITHER_WAY },
  ],
  blur: [
    {
      key: "radius",
      label: "Radius",
      min: 0,
      max: MAX_BLUR_RADIUS,
      step: 0.5,
      decimals: 1,
      unit: "px",
    },
  ],
}

/**
 * The settings of the filter open on a layer (18). The card is the engine's
 * open filter: it shows while there is one, and holds nothing of its own.
 */
export function LayerFilterCard({
  engine,
  snapshot,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<EngineSnapshot, "filter" | "layers" | "rulersVisible">
}) {
  // Kept as it goes, so that the card does not empty as it fades.
  const [last, setLast] = useState(snapshot.filter)
  if (snapshot.filter && snapshot.filter !== last) setLast(snapshot.filter)
  if (!last) return null

  const { layerId, filter, shown, previewing, stopped, reach } = last
  const values = filter as unknown as Readonly<Record<string, number>>
  return (
    <FilterCard
      open={!!snapshot.filter}
      title={FILTER_LABELS[filter.kind]}
      chip={
        previewing ? (
          <Chip>Previewing…</Chip>
        ) : reach === "nothing" ? (
          <EmptySelectionChip
            layerName={findSummary(snapshot.layers, layerId)?.name ?? ""}
          />
        ) : reach === "selection" ? (
          <Chip>Within selection</Chip>
        ) : null
      }
      notice={stopped && PREVIEW_STOPPED}
      held={previewing || stopped || reach === "nothing"}
      shown={shown}
      rulersVisible={snapshot.rulersVisible}
      onShownChange={(next) =>
        void engine.dispatch({ type: "setFilterShown", shown: next })
      }
      onApply={() => void engine.dispatch({ type: "applyFilter" })}
      onCancel={() => void engine.dispatch({ type: "cancelFilter" })}
    >
      {SETTINGS[filter.kind].map(({ key, step = 1, ...setting }) => (
        <SliderSetting
          key={key}
          {...setting}
          step={step}
          signed={setting.min < 0}
          fieldInTabOrder={false}
          value={values[key]}
          onChange={(value) =>
            void engine.dispatch({
              type: "previewFilter",
              filter: { ...filter, [key]: value } as Filter,
            })
          }
        />
      ))}
    </FilterCard>
  )
}

/**
 * How far to feather the selection (11, 04), asked by the "Feather selection"
 * command however it was reached. A soft band shows where the edge will fade;
 * nothing changes until Apply, which feathers once, as one undo step.
 */
export function FeatherCard({
  engine,
  snapshot,
  open,
  initial,
  onApply,
  onOpenChange,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<EngineSnapshot, "rulersVisible" | "selection">
  open: boolean
  /** Where the radius starts: the one last applied. */
  initial: number
  onApply(radius: number): void
  onOpenChange(open: boolean): void
}) {
  const [radius, setRadius] = useState(initial)
  const [shown, setShown] = useState(true)
  // Each opening starts afresh, and the card fades with what it last held.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setRadius(initial)
      setShown(true)
    }
  }
  // Enter in the field sets the number and applies it in one press, before
  // there is a render to read it from.
  const latest = useRef(radius)
  useEffect(() => {
    latest.current = radius
  }, [radius])

  const { selection } = snapshot
  const band = shown ? radius : null
  // Asked for again with each selection, as the engine drops it with the last.
  useEffect(() => {
    if (open) void engine.dispatch({ type: "previewFeather", radius: band })
  }, [engine, open, band, selection])
  useEffect(() => {
    if (!open) return
    return () => void engine.dispatch({ type: "previewFeather", radius: null })
  }, [engine, open])

  return (
    <FilterCard
      open={open}
      title="Feather selection"
      shown={shown}
      rulersVisible={snapshot.rulersVisible}
      onShownChange={setShown}
      onApply={() => {
        onApply(latest.current)
        onOpenChange(false)
      }}
      onCancel={() => onOpenChange(false)}
    >
      <SliderSetting
        label="Radius"
        value={radius}
        min={MIN_FEATHER_RADIUS}
        max={MAX_FEATHER_RADIUS}
        step={1}
        unit="px"
        fieldInTabOrder={false}
        onChange={(next) => {
          latest.current = next
          setRadius(next)
        }}
      />
    </FilterCard>
  )
}
