"use client"

import { RadioGroup } from "radix-ui"
import { type ReactNode, useId } from "react"

import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/ui/segmented"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { MAX_CANVAS_SIZE } from "@/convex/lib/documents"
import type { Engine } from "@/engine"

import {
  EXPORT_FORMATS,
  EXPORT_SCALES,
  type ExportChoice,
  type ExportFormat,
  type ExportScale,
  fileSize,
  fileStem,
  fitsCanvas,
  sizeAt,
} from "../lib/export-file"
import { type ExportState, useJpegEstimate } from "../lib/use-export"

const FORMATS = Object.entries(EXPORT_FORMATS) as [
  ExportFormat,
  (typeof EXPORT_FORMATS)[ExportFormat],
][]
const SCALES = Object.keys(EXPORT_SCALES) as ExportScale[]

/** What the choice does to the paint in the painting. */
const PAINT_LAYERS = {
  embed: "Paint layers go in as pictures; shapes stay sharp.",
  omit: "Only shapes go in. Paint layers are left out.",
}

/** Held back while a file is made of what they say. */
const LOCKED = "inert:opacity-45"

/** What file the painting is wanted as, and the button that makes it. */
export function ExportTab({
  engine,
  size,
  painting,
  choice,
  onChoose,
  state,
  onExport,
  onCancel,
}: {
  engine: Pick<Engine, "readPixels">
  size: { width: number; height: number }
  /** What the painting is called, and so the file. */
  painting: string
  choice: ExportChoice
  onChoose(change: Partial<ExportChoice>): void
  state: ExportState
  onExport(): void
  onCancel(): void
}) {
  const { format } = choice
  const locked = state.is === "running"
  return (
    <>
      <FormatRows value={format} onChoose={onChoose} locked={locked} />
      {format === "jpeg" && (
        <Quality
          engine={engine}
          choice={choice}
          onChoose={onChoose}
          locked={locked}
        />
      )}
      {(format === "png" || format === "jpeg") && (
        <Size
          size={size}
          value={choice.scale}
          onChoose={onChoose}
          locked={locked}
        />
      )}
      {format === "svg" && (
        <SvgOptions choice={choice} onChoose={onChoose} locked={locked} />
      )}
      <div className="flex items-center gap-2 border-t border-hairline pt-3 text-meta leading-[15px]">
        <Foot painting={painting} format={format} state={state} />
        <ExportButton
          format={format}
          state={state}
          onExport={onExport}
          onCancel={onCancel}
        />
      </div>
      {state.is === "running" && (
        <div
          role="progressbar"
          aria-label="Exporting"
          aria-valuenow={state.percent}
          className="h-1 overflow-hidden rounded-full bg-hairline"
        >
          <div
            className="h-full rounded-full bg-ink motion-safe:transition-[width] motion-safe:duration-tooltip"
            style={{ width: `${state.percent}%` }}
          />
        </div>
      )}
      {state.is === "done" && state.warnings.length > 0 && (
        <ul className="space-y-1 text-meta text-ink-2">
          {state.warnings.map((warning, index) => (
            <li key={index}>{warning}</li>
          ))}
        </ul>
      )}
      <p role="status" className="sr-only">
        {state.is === "running" && `Exporting ${painting}…`}
        {state.is === "done" && `Downloaded, ${fileSize(state.bytes)}`}
      </p>
    </>
  )
}

type Choosing = {
  onChoose(change: Partial<ExportChoice>): void
  locked: boolean
}

function FormatRows({
  value,
  onChoose,
  locked,
}: Choosing & { value: ExportFormat }) {
  const id = useId()
  return (
    <div inert={locked} className={LOCKED}>
      <p id={id} className="mb-0.5 text-meta leading-[15px] text-ink-2">
        Format
      </p>
      <RadioGroup.Root
        aria-labelledby={id}
        value={value}
        onValueChange={(format) => onChoose({ format: format as ExportFormat })}
        className="space-y-0.5"
      >
        {FORMATS.map(([format, { name, description }]) => (
          <RadioGroup.Item
            key={format}
            value={format}
            aria-labelledby={`${id}-${format}`}
            aria-describedby={`${id}-${format}-is`}
            className="flex h-12 w-full items-center gap-2.5 rounded-lg px-2.5 text-left transition-colors duration-tooltip hover:bg-ink/6 active:bg-ink/10 data-checked:bg-ink/6"
          >
            <span className="grid size-4 shrink-0 place-items-center rounded-full border border-ink-3 in-data-checked:border-ink in-data-checked:bg-ink">
              <RadioGroup.Indicator className="size-1.5 rounded-full bg-paper-raised" />
            </span>
            <span className="grid gap-px">
              <span id={`${id}-${format}`} className="text-label leading-4">
                {name}
              </span>
              <span
                id={`${id}-${format}-is`}
                className="text-meta leading-[15px] text-ink-2"
              >
                {description}
              </span>
            </span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  )
}

/** A setting's name, with what it comes to at the other end of the line. */
function Heading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div
      id={id}
      className="flex justify-between text-meta leading-[15px] text-ink-2 tabular-nums"
    >
      {children}
    </div>
  )
}

function Quality({
  engine,
  choice,
  onChoose,
  locked,
}: Choosing & { engine: Pick<Engine, "readPixels">; choice: ExportChoice }) {
  const id = useId()
  const bytes = useJpegEstimate(engine, choice)
  const about = bytes && `  ·  about ${fileSize(bytes)}`
  return (
    <div inert={locked} className={`space-y-2 ${LOCKED}`}>
      <Heading>
        <span id={id}>Quality</span>
        <span className="whitespace-pre">
          {choice.quality}%{about}
        </span>
      </Heading>
      <Slider
        aria-labelledby={id}
        value={[choice.quality]}
        min={10}
        max={100}
        onValueChange={([quality]) => onChoose({ quality })}
        // As long as the control under it, as drawn; the knob still keeps in.
        className="**:data-[slot=slider-track]:mx-0 data-horizontal:h-3.5"
      />
    </div>
  )
}

function Size({
  size,
  value,
  onChoose,
  locked,
}: Choosing & {
  size: { width: number; height: number }
  value: ExportScale
}) {
  const id = useId()
  const { width, height } = sizeAt(size, value)
  return (
    <div inert={locked} className={`space-y-1.5 ${LOCKED}`}>
      <Heading>
        <span id={id}>Size</span>
        <span>
          {width} × {height} px
        </span>
      </Heading>
      <Segmented
        aria-labelledby={id}
        value={value}
        options={SCALES.map((scale) => [
          scale,
          scale,
          !fitsCanvas(sizeAt(size, scale)) && (
            <>
              Too large
              <span className="in-data-[slot=tooltip-content]:text-ink-3">
                {MAX_CANVAS_SIZE} px a side at most
              </span>
            </>
          ),
        ])}
        onChange={(scale) => onChoose({ scale })}
      />
    </div>
  )
}

function SvgOptions({
  choice: { raster, brushData },
  onChoose,
  locked,
}: Choosing & { choice: ExportChoice }) {
  const id = useId()
  return (
    <div inert={locked} className={`space-y-2 ${LOCKED}`}>
      <Heading id={id}>Paint layers</Heading>
      <Segmented
        aria-labelledby={id}
        aria-describedby={`${id}-does`}
        value={raster}
        options={[
          ["embed", "Embed as PNG images"],
          ["omit", "Leave out"],
        ]}
        onChange={(next) => onChoose({ raster: next })}
        className="*:px-1"
      />
      <p id={`${id}-does`} className="text-meta leading-[15px] text-ink-2">
        {PAINT_LAYERS[raster]}
      </p>
      <div className="flex h-9 items-center justify-between gap-3 pt-1">
        <div className="space-y-px">
          <label htmlFor={`${id}-brush`} className="block text-label leading-4">
            Keep brush settings
          </label>
          <p
            id={`${id}-larger`}
            className="text-meta leading-[15px] text-ink-2"
          >
            Larger file
          </p>
        </div>
        <Switch
          id={`${id}-brush`}
          aria-describedby={`${id}-larger`}
          checked={brushData}
          onCheckedChange={(on) => onChoose({ brushData: on })}
          // Off in dark, 27a and 27b draw its knob lighter than others are.
          className="dark:*:data-unchecked:bg-ink-2"
        />
      </div>
    </div>
  )
}

/** The file's name, and then how it goes. A long name is cut before its end. */
function Foot({
  painting,
  format,
  state,
}: {
  painting: string
  format: ExportFormat
  state: ExportState
}) {
  if (state.is === "failed")
    return (
      <p
        role="alert"
        className="min-w-0 flex-1 wrap-anywhere text-vermilion-ink"
      >
        {state.message}
      </p>
    )
  if (state.is === "done")
    return (
      <p className="min-w-0 flex-1 tabular-nums">
        Downloaded · {fileSize(state.bytes)}
      </p>
    )
  if (state.is === "running")
    return (
      <p className="flex min-w-0 flex-1 whitespace-pre tabular-nums">
        <span>Exporting </span>
        <span className="truncate">{painting}</span>
        <span>… {state.percent}%</span>
      </p>
    )
  return (
    <p className="flex min-w-0 flex-1 text-ink-2">
      <span className="truncate">{fileStem(painting)}</span>
      <span>{EXPORT_FORMATS[format].extension}</span>
    </p>
  )
}

/** One button all along, so the focus stays on it as its work goes on. */
function ExportButton({
  format,
  state,
  onExport,
  onCancel,
}: {
  format: ExportFormat
  state: ExportState
  onExport(): void
  onCancel(): void
}) {
  const running = state.is === "running"
  const primary = state.is === "idle" || state.is === "failed"
  return (
    <Button
      variant={primary ? "default" : "outline"}
      // The second click of a double one is not for what the first made of it.
      onClick={(event) => {
        if (event.detail > 1) return
        if (running) onCancel()
        else onExport()
      }}
      className={primary ? "px-[13px]" : "font-medium"}
    >
      {state.is === "idle" && `Export ${EXPORT_FORMATS[format].name}`}
      {running && "Cancel"}
      {state.is === "done" && "Export again"}
      {state.is === "failed" && "Try again"}
    </Button>
  )
}
