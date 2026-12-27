"use client"

import { Fragment, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  FieldDescription,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  MAX_PRESSURE_CURVE,
  MAX_SCATTER_OFFSET,
  MAX_SCATTER_SIZE,
  MIN_SCATTER_SIZE,
  MAX_SCATTER_SPACING,
  MIN_SCATTER_SPACING,
  MIN_PRESSURE_CURVE,
  VECTOR_BRUSH_KIND_NAMES,
  isArtBrushKind,
  type PatternParams,
  type ScatterParams,
  type ProfileParams,
  type VectorBrush,
  type VectorBrushKind,
} from "@/engine/brush/vector-brush"
import {
  remakePatternBrush,
  type PatternSource,
} from "@/engine/doc/vector-brush"
import { pathData } from "@/engine/store/export-svg"
import { toast } from "@/lib/toast"
/** What every kind's editor section is handed. */
type SectionProps = {
  brush: VectorBrush
  change(brush: VectorBrush): void
  /** How the art was assigned from its source shapes; null when it kept none. */
  source: PatternSource | null
  /** The ids of the shapes the art was made from. */
  shapes: readonly string[]
  remake(source: PatternSource): void
}

/** Each kind's editor section. A new kind is one entry here. */
const KINDS: {
  [K in VectorBrushKind]: {
    label: string
    Section(props: SectionProps): ReactNode
  }
} = {
  profile: {
    label: "Width profile",
    Section: ({ brush, change }) => (
      <ProfileSection
        params={brush.params}
        pressureOnly={brush.kind === "pattern"}
        change={(params) =>
          change({ ...brush, params: { ...brush.params, ...params } })
        }
      />
    ),
  },
  calligraphy: {
    label: "Calligraphy",
    Section: (props) => <CalligraphySection {...props} />,
  },
  pattern: {
    label: "Pattern",
    Section: (props) => <PatternSection {...props} />,
  },
  scatter: {
    label: "Scatter",
    Section: (props) => <ScatterSection {...props} />,
  },
}

/**
 * Whether a brush of kind `editing` shows `section`: an art brush shows the
 * width profile and its own section, ignoring the other kinds'.
 */
const shows = (editing: VectorBrushKind, section: VectorBrushKind) =>
  !isArtBrushKind(editing) || section === "profile" || section === editing

/** A vector brush being made or changed, under the id it is saved by, if any. */
export type VectorBrushDraft = Readonly<{
  id: string | null
  brush: VectorBrush
}>

/**
 * What a vector brush is made of, for the ones the artist made. The brush in
 * it is a copy: nothing of it is kept until it is saved.
 */
export function VectorBrushEditor({
  draft,
  onChange,
  onSave,
}: {
  draft: VectorBrushDraft | null
  onChange(draft: VectorBrushDraft | null): void
  onSave(draft: VectorBrushDraft): Promise<unknown>
}) {
  const [busy, setBusy] = useState(false)
  const editing = draft?.brush
  const setEditing = (brush: VectorBrush) =>
    onChange({ id: draft?.id ?? null, brush })
  async function save(ready: VectorBrushDraft) {
    setBusy(true)
    try {
      await onSave(ready)
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save the vector brush."
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open={draft !== null}
      onOpenChange={(open) => {
        if (!open && !busy) onChange(null)
      }}
    >
      <DialogContent className="max-h-[min(34rem,calc(100dvh-4rem))] overflow-y-auto sm:max-w-md">
        <DialogTitle>
          {draft?.id ? "Edit vector brush" : "Create vector brush"}
        </DialogTitle>
        <DialogDescription>
          Name your brush and choose its width profile.
        </DialogDescription>
        {draft && editing && (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              void save(draft)
            }}
          >
            <Label className="flex-col items-stretch gap-1.5">
              Brush name
              <Input
                aria-label="Vector brush name"
                required
                maxLength={100}
                value={editing.name}
                onChange={(event) =>
                  setEditing({ ...editing, name: event.target.value })
                }
              />
            </Label>
            <FieldGroup className="gap-4">
              {VECTOR_BRUSH_KIND_NAMES.filter((kind) =>
                shows(editing.kind, kind)
              )
                .map((kind) => [kind, KINDS[kind]] as const)
                .map(([kind, { label, Section }], index) => (
                  <Fragment key={kind}>
                    {index >= 0 && <FieldSeparator />}
                    <FieldSet aria-label={label} className="gap-3">
                      <FieldLegend className="mb-3">{label}</FieldLegend>
                      <Section
                        brush={editing}
                        change={setEditing}
                        source={
                          editing.kind === "pattern"
                            ? (editing.pattern.source?.made ?? null)
                            : null
                        }
                        shapes={
                          editing.kind === "pattern"
                            ? (editing.pattern.source?.shapes.map(
                                (s) => s.id
                              ) ?? [])
                            : []
                        }
                        remake={(next) => {
                          if (editing.kind !== "pattern") return
                          try {
                            setEditing(remakePatternBrush(editing, next))
                          } catch (error) {
                            toast.error(
                              error instanceof Error
                                ? error.message
                                : "Could not remake the pattern brush."
                            )
                          }
                        }}
                      />
                    </FieldSet>
                  </Fragment>
                ))}
            </FieldGroup>
            <div className="sticky -bottom-6 -mx-6 -mb-6 flex justify-end border-t bg-paper-raised px-6 py-4">
              <Button type="submit" busy={busy && "Saving…"}>
                Save vector brush
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

const SHARES = [
  ["thinning", "Velocity thinning"],
  ["minWidth", "Minimum width"],
  ["smoothing", "Smoothing"],
  ["tremor", "Tremor"],
  ["wiggle", "Wiggle"],
  ["grain", "Paper grain"],
  ["grainPressure", "Grain at a light touch or taper"],
  ["pressureTone", "Lighter at a light touch or taper"],
] as const

/**
 * A setting as the app's settings forms lay it out: the label on the left, the
 * control on the right at one width, so a column of them reads as a column.
 */
function Row({ children }: { children: ReactNode }) {
  return (
    <Label className="w-full justify-between gap-3 [&>input:not([type=checkbox])]:w-28 [&>input:not([type=checkbox])]:flex-none [&>select]:w-28 [&>select]:flex-none">
      {children}
    </Label>
  )
}

/** A native select dressed as an `Input`, so a form's controls match. */
const SELECT =
  "h-8 rounded-sm border border-hairline bg-field px-2 text-label hover:border-ink-2"

function ProfileSection({
  params,
  pressureOnly,
  change,
}: {
  params: ProfileParams
  /** A pattern's art keeps its own shape, so only pressure reaches it. */
  pressureOnly: boolean
  change(params: Partial<ProfileParams>): void
}) {
  return (
    <FieldGroup className="gap-2.5">
      <Row>
        Pressure controls width
        <input
          type="checkbox"
          checked={params.pressure}
          onChange={(event) => change({ pressure: event.target.checked })}
        />
      </Row>
      <Row>
        Pressure curve
        <Input
          type="number"
          aria-label="Pressure curve"
          min={MIN_PRESSURE_CURVE}
          max={MAX_PRESSURE_CURVE}
          step={0.05}
          value={params.pressureCurve}
          onChange={(event) =>
            change({ pressureCurve: Number(event.target.value) })
          }
        />
      </Row>
      {!pressureOnly &&
        (["start", "end"] as const).map((end) => (
          <Row key={end}>
            {end === "start" ? "Start" : "End"} taper (%)
            <PercentInput
              label={`${end === "start" ? "Start" : "End"} profile taper`}
              max={0.5}
              value={params.taper[end]}
              change={(share) =>
                change({ taper: { ...params.taper, [end]: share } })
              }
            />
          </Row>
        ))}
      {!pressureOnly && (
        <Row>
          Caps
          <select
            aria-label="Profile caps"
            className={SELECT}
            value={params.caps}
            onChange={(event) =>
              change({ caps: event.target.value as ProfileParams["caps"] })
            }
          >
            <option value="style">Shape style</option>
            <option value="round">Round</option>
            <option value="flat">Flat</option>
          </select>
        </Row>
      )}
      {!pressureOnly &&
        SHARES.map(([key, label]) => (
          <Row key={key}>
            {label} (%)
            <PercentInput
              label={label}
              value={params[key]}
              change={(share) => change({ [key]: share })}
            />
          </Row>
        ))}
    </FieldGroup>
  )
}

function CalligraphySection({ brush, change }: SectionProps) {
  const { id, name, params } = brush
  const set = (patch: Partial<ProfileParams>) =>
    change({ ...brush, params: { ...params, ...patch } })
  const on = brush.kind === "calligraphy"
  return (
    <FieldGroup className="gap-2.5">
      <Row>
        Draw with a calligraphy nib
        <input
          type="checkbox"
          checked={on}
          onChange={(event) =>
            change({
              id,
              name,
              params,
              kind: event.target.checked ? "calligraphy" : "profile",
            })
          }
        />
      </Row>
      <Row>
        Nib angle (°)
        <Input
          type="number"
          aria-label="Nib angle"
          disabled={!on}
          min={0}
          max={180}
          value={params.nibAngle}
          onChange={(event) => set({ nibAngle: Number(event.target.value) })}
        />
      </Row>
      <Row>
        Nib edge (%)
        <PercentInput
          label="Nib edge"
          disabled={!on}
          value={params.minWidth}
          change={(minWidth) => set({ minWidth })}
        />
      </Row>
      <Row>
        Fixation (%)
        <PercentInput
          label="Nib fixation"
          disabled={!on}
          value={params.fixation}
          change={(fixation) => set({ fixation })}
        />
      </Row>
      <FieldDescription>
        Below 100% the nib follows the pen&apos;s tilt; a mouse keeps it at the
        nib angle. Pressure, taper and caps come from the width profile.
      </FieldDescription>
    </FieldGroup>
  )
}

const AXES = { horizontal: "Horizontal", vertical: "Vertical" } as const

type Role = "tile" | "start" | "end"

function PatternSection({
  brush,
  change,
  source,
  shapes,
  remake,
}: SectionProps) {
  if (brush.kind !== "pattern")
    return (
      <p className="text-xs text-muted-foreground">
        Select shapes on a vector layer and choose Make pattern brush to lay
        them along your strokes.
      </p>
    )
  const { pattern } = brush
  const set = (patch: Partial<PatternParams>) =>
    change({ ...brush, pattern: { ...pattern, ...patch } })
  const axis = source?.axis ?? "horizontal"
  const drawn = typeof axis === "object" ? axis.drawn : null
  const roleOf = (id: string): Role =>
    source?.start?.includes(id)
      ? "start"
      : source?.end?.includes(id)
        ? "end"
        : "tile"
  const assign = (id: string, role: Role) => {
    const without = (ids?: readonly string[]) =>
      (ids ?? []).filter((other) => other !== id)
    remake({
      ...source,
      start:
        role === "start"
          ? [...without(source?.start), id]
          : without(source?.start),
      end:
        role === "end" ? [...without(source?.end), id] : without(source?.end),
    })
  }
  return (
    <FieldGroup className="gap-2.5">
      <PatternPreview pattern={pattern} />
      {source && (
        <>
          <Row>
            Spine axis
            <select
              aria-label="Pattern axis"
              className={SELECT}
              value={drawn === null ? (axis as string) : `drawn:${drawn}`}
              onChange={(event) => {
                const value = event.target.value
                remake({
                  ...source,
                  axis: value.startsWith("drawn:")
                    ? { drawn: value.slice("drawn:".length) }
                    : (value as keyof typeof AXES),
                })
              }}
            >
              {Object.entries(AXES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
              {shapes.map((id, i) => (
                <option key={id} value={`drawn:${id}`}>
                  Drawn: shape {i + 1}
                </option>
              ))}
            </select>
          </Row>
          {shapes.map(
            (id, i) =>
              id !== drawn && (
                <Row key={id}>
                  Shape {i + 1}
                  <select
                    aria-label={`Shape ${i + 1} role`}
                    className={SELECT}
                    value={roleOf(id)}
                    onChange={(event) => assign(id, event.target.value as Role)}
                  >
                    <option value="tile">Tile</option>
                    <option value="start">Start cap</option>
                    <option value="end">End cap</option>
                  </select>
                </Row>
              )
          )}
        </>
      )}
      <Row>
        Fit
        <select
          aria-label="Pattern fit"
          className={SELECT}
          value={pattern.mode}
          onChange={(event) =>
            set({ mode: event.target.value as PatternParams["mode"] })
          }
        >
          <option value="stretch">Stretch</option>
          <option value="repeat">Repeat</option>
        </select>
      </Row>
      <Row>
        Corners
        <select
          aria-label="Pattern corners"
          className={SELECT}
          value={pattern.corners}
          onChange={(event) =>
            set({ corners: event.target.value as PatternParams["corners"] })
          }
        >
          <option value="bend">Bend</option>
          <option value="split">Split</option>
        </select>
      </Row>
      <FieldDescription>
        The art is a stroke width tall. &ldquo;Pressure controls width&rdquo; in
        the width profile scales its thickness.
      </FieldDescription>
    </FieldGroup>
  )
}

const SCATTER_SHARES = [
  ["sizeJitter", "Size jitter"],
  ["rotationJitter", "Rotation jitter"],
] as const

function ScatterSection({ brush, change }: SectionProps) {
  if (brush.kind !== "scatter")
    return (
      <p className="text-xs text-muted-foreground">
        Select shapes on a vector layer and choose Make scatter brush to drop
        copies of them along your strokes.
      </p>
    )
  const { scatter } = brush
  const set = (patch: Partial<ScatterParams>) =>
    change({ ...brush, scatter: { ...scatter, ...patch } })
  return (
    <FieldGroup className="gap-2.5">
      <Row>
        Spacing (%)
        <PercentInput
          label="Scatter spacing"
          min={MIN_SCATTER_SPACING}
          max={MAX_SCATTER_SPACING}
          value={scatter.spacing}
          change={(spacing) => set({ spacing })}
        />
      </Row>
      <Row>
        Size (%)
        <PercentInput
          label="Scatter size"
          min={MIN_SCATTER_SIZE}
          max={MAX_SCATTER_SIZE}
          value={scatter.size}
          change={(size) => set({ size })}
        />
      </Row>
      {SCATTER_SHARES.map(([key, label]) => (
        <Row key={key}>
          {label} (%)
          <PercentInput
            label={label}
            value={scatter[key]}
            change={(share) => set({ [key]: share })}
          />
        </Row>
      ))}
      <Row>
        Offset jitter (%)
        <PercentInput
          label="Offset jitter"
          max={MAX_SCATTER_OFFSET}
          value={scatter.offsetJitter}
          change={(offsetJitter) => set({ offsetJitter })}
        />
      </Row>
      <Row>
        Align to path
        <input
          type="checkbox"
          checked={scatter.align}
          onChange={(event) => set({ align: event.target.checked })}
        />
      </Row>
      <FieldDescription>
        Spacing, size and offset are shares of the stroke width; rotation jitter
        is a share of a half turn either way. &ldquo;Pressure controls
        width&rdquo; in the width profile scales each copy.
      </FieldDescription>
    </FieldGroup>
  )
}

/** A share edited as a whole percentage; `min` and `max` are shares too. */
function PercentInput({
  label,
  value,
  change,
  min = 0,
  max = 1,
  disabled,
}: {
  label: string
  value: number
  change(share: number): void
  min?: number
  max?: number
  disabled?: boolean
}) {
  return (
    <Input
      type="number"
      aria-label={label}
      disabled={disabled}
      min={min * 100}
      max={max * 100}
      value={Math.round(value * 100)}
      onChange={(event) => change(Number(event.target.value) / 100)}
    />
  )
}

/** The art laid out flat: start cap, tile, end cap, a stroke width tall. */
function PatternPreview({ pattern }: { pattern: PatternParams }) {
  const gap = 0.2
  let x = 0
  const pieces = [pattern.start, pattern.tile, pattern.end].flatMap(
    (piece, i) => {
      if (!piece) return []
      const at = x
      x += piece.length + gap
      return [{ piece, at, tile: i === 1 }]
    }
  )
  const width = x - gap
  return (
    <svg
      role="img"
      aria-label="Pattern preview"
      className="col-span-2 h-16 w-full rounded-md border bg-muted/40 text-foreground"
      viewBox={`${-gap} -0.7 ${width + 2 * gap} 1.4`}
      preserveAspectRatio="xMidYMid meet"
    >
      {pieces.map(({ piece, at, tile }) => (
        <g key={at} transform={`translate(${at} 0)`}>
          {tile && (
            <rect
              x={0}
              y={-0.5}
              width={piece.length}
              height={1}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.25}
              strokeWidth={0.02}
              strokeDasharray="0.06 0.04"
            />
          )}
          <path
            d={piece.paths.map(pathData).join(" ")}
            fill="currentColor"
            fillRule="nonzero"
          />
        </g>
      ))}
    </svg>
  )
}
