"use client"

import { ArrowsClockwiseIcon, XIcon } from "@phosphor-icons/react"
import { useConvex } from "convex/react"
import { useRouter } from "next/navigation"
import { ToggleGroup } from "radix-ui"
import { type FormEvent, useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { FieldNote } from "@/components/ui/field"
import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import {
  canvasSizeProblem,
  DEFAULT_PRESET,
  DOCUMENT_PRESETS,
  MAX_CANVAS_SIZE,
  MAX_DOCUMENT_NAME_LENGTH,
  MIN_CANVAS_SIZE,
} from "@/convex/lib/documents"
import { DEFAULT_PAPER, type Paper, PAPERS } from "@/engine/doc/paper"
import {
  PAPER_LABELS,
  PaperSwatch,
} from "@/features/studio/components/paper-swatch"
import { useIsMobile } from "@/hooks/use-mobile"
import { returnFocusForKeysOnly } from "@/lib/input-modality"
import { sendNow } from "@/lib/send-now"
import { cn } from "@/lib/utils"

/** Asks for a new document's name, size and paper, makes it, and goes to it. */
export function NewDocumentDialog({
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  open: boolean
  onOpenChange(open: boolean): void
  /** Takes the focus back to what opened it. */
  onCloseAutoFocus(event: Event): void
}) {
  const router = useRouter()
  const phone = useIsMobile()

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent
        aria-describedby={undefined}
        // The drawer a phone gets has no close button of its own to hide.
        {...(!phone && { showCloseButton: false })}
        onCloseAutoFocus={(event: Event) => {
          if (phone) returnFocusForKeysOnly(event)
          onCloseAutoFocus(event)
        }}
        className="md:flex md:max-h-[calc(100svh-2rem)] md:w-120 md:max-w-120 md:flex-col md:gap-0 md:p-0"
      >
        <NewDocumentForm
          open={open}
          onCreated={(documentId) => {
            onOpenChange(false)
            router.push(`/d/${documentId}`)
          }}
        />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const CUSTOM = "custom"

/** What was typed, as pixels: nothing typed is no number, not zero. */
const pixels = (text: string) =>
  text.trim() === "" ? Number.NaN : Number(text)

/** A field's name, above it. */
const LABEL = "text-label leading-4 text-ink-2"

/** Mounted with the dialog, so that each opening starts afresh. */
function NewDocumentForm({
  open,
  onCreated,
}: {
  open: boolean
  onCreated(documentId: Id<"documents">): void
}) {
  const convex = useConvex()
  const id = useId()
  const [name, setName] = useState("")
  const [preset, setPreset] = useState<string>(DEFAULT_PRESET.id)
  const [width, setWidth] = useState(String(DEFAULT_PRESET.width))
  const [height, setHeight] = useState(String(DEFAULT_PRESET.height))
  const [paper, setPaper] = useState<Paper>(DEFAULT_PAPER)
  const [state, setState] = useState<"ready" | "creating" | "failed">("ready")
  const fields = useRef<HTMLFieldSetElement>(null)
  const confirm = useRef<HTMLButtonElement>(null)
  /** Closed while the account was still answering, it goes nowhere. */
  const waiting = useRef(open)
  useEffect(() => {
    waiting.current = open
    return () => {
      waiting.current = false
    }
  }, [open])

  const creating = state === "creating"
  const problem = canvasSizeProblem(pixels(width), pixels(height))

  function choose(chosen: string) {
    // Pressing the one already chosen does not let it go.
    const next = DOCUMENT_PRESETS.find((each) => each.id === chosen)
    if (next) {
      setWidth(String(next.width))
      setHeight(String(next.height))
    }
    if (chosen) setPreset(chosen)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (problem !== null || creating) return
    // The fields lock, and a locked one would drop the focus.
    if (fields.current?.contains(document.activeElement))
      confirm.current?.focus()
    setState("creating")
    try {
      const documentId = await sendNow(convex)(api.documents.create, {
        name,
        width: pixels(width),
        height: pixels(height),
        // Named only where it is so: a backend not yet deployed with it takes
        // every other document as before.
        ...(paper !== DEFAULT_PAPER ? { paper } : {}),
      })
      if (waiting.current) onCreated(documentId)
    } catch {
      setState("failed")
    }
  }

  const axis = (
    label: string,
    value: string,
    set: (value: string) => void,
    wrong: boolean
  ) => (
    <div className="flex w-30 flex-col gap-[5px]">
      <label
        htmlFor={`${id}-${label}`}
        className="text-meta leading-[15px] text-ink-2"
      >
        {label}
      </label>
      <div className="relative">
        <Input
          id={`${id}-${label}`}
          type="number"
          inputMode="numeric"
          min={MIN_CANVAS_SIZE}
          max={MAX_CANVAS_SIZE}
          value={value}
          onChange={(event) => {
            set(event.target.value)
            setPreset(CUSTOM)
          }}
          aria-invalid={wrong}
          aria-describedby={`${id}-note`}
          className="[appearance:textfield] pr-8 pl-[9px] tabular-nums disabled:bg-transparent [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-[9px] right-[9px] text-meta leading-[15px] text-ink-2"
        >
          px
        </span>
      </div>
    </div>
  )

  return (
    <div className="scroll-rounded relative min-h-0 overflow-y-auto rounded-xl">
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col px-[23px] pt-[23px] pb-[15px]"
      >
        <ResponsiveDialogTitle className="leading-6">
          New document
        </ResponsiveDialogTitle>
        <fieldset ref={fields} disabled={creating} className="min-w-0">
          <label htmlFor={`${id}-name`} className={cn(LABEL, "mt-5 block")}>
            Name
          </label>
          <Input
            id={`${id}-name`}
            placeholder="Untitled"
            maxLength={MAX_DOCUMENT_NAME_LENGTH}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 block px-[9px] disabled:bg-transparent"
          />

          <div id={`${id}-size`} className={cn(LABEL, "mt-4")}>
            Size
          </div>
          <ToggleGroup.Root
            type="single"
            role="radiogroup"
            aria-labelledby={`${id}-size`}
            orientation="vertical"
            disabled={creating}
            value={preset}
            onValueChange={choose}
            className="-mx-2 mt-1 flex flex-col"
          >
            {[...DOCUMENT_PRESETS, { id: CUSTOM, label: "Custom" }].map(
              (each) => (
                <ToggleGroup.Item
                  key={each.id}
                  value={each.id}
                  className="group/choice focus-ring-inset flex h-9 items-center gap-3 rounded-sm px-2 text-left text-label text-ink enabled:hover:bg-ink/6 enabled:active:bg-ink/10 disabled:text-ink-3"
                >
                  <Radio />
                  <span className="flex-1">{each.label}</span>
                  {"width" in each && (
                    <span className="pr-px text-meta text-ink-2 tabular-nums">
                      {each.width} × {each.height}
                    </span>
                  )}
                </ToggleGroup.Item>
              )
            )}
          </ToggleGroup.Root>

          <div className="mt-5 flex items-end">
            {axis(
              "Width",
              width,
              setWidth,
              canvasSizeProblem(pixels(width), MIN_CANVAS_SIZE) !== null
            )}
            <span
              aria-hidden
              className="w-8 text-center text-label leading-8 text-ink-2"
            >
              ×
            </span>
            {axis(
              "Height",
              height,
              setHeight,
              canvasSizeProblem(MIN_CANVAS_SIZE, pixels(height)) !== null
            )}
          </div>
          <FieldNote
            id={`${id}-note`}
            help={`Up to ${MAX_CANVAS_SIZE} pixels on a side.`}
            error={problem}
            className="mt-2 min-h-[15px] leading-[15px] *:leading-[15px]"
          />

          <div id={`${id}-paper`} className={cn(LABEL, "mt-[25px]")}>
            Paper
          </div>
          <ToggleGroup.Root
            type="single"
            role="radiogroup"
            aria-labelledby={`${id}-paper`}
            aria-describedby={`${id}-paper-note`}
            disabled={creating}
            value={paper}
            onValueChange={(next) => next && setPaper(next as Paper)}
            className="mt-1 grid grid-cols-3 gap-3"
          >
            {PAPERS.map((each) => (
              <ToggleGroup.Item
                key={each}
                value={each}
                className="group/paper flex h-24 flex-col text-left text-label text-ink focus-visible:outline-none disabled:text-ink-3"
              >
                <span
                  className={cn(
                    "relative block h-17 overflow-visible rounded-lg after:absolute after:inset-0 after:rounded-lg after:border after:border-hairline",
                    "group-data-[state=on]/paper:after:border-2 group-data-[state=on]/paper:after:border-ink group-data-[state=on]/paper:group-disabled/paper:after:border-ink-3",
                    "before:absolute before:inset-0 before:z-1 before:rounded-lg group-enabled/paper:group-hover/paper:before:bg-ink/6",
                    // The ring goes round the paper, and not its name as well.
                    "group-focus-visible/paper:outline-2 group-focus-visible/paper:outline-offset-2 group-focus-visible/paper:outline-focus-ring"
                  )}
                >
                  <PaperSwatch
                    paper={each}
                    width={136}
                    height={68}
                    tone="dialog"
                    className="block size-full rounded-lg"
                  />
                </span>
                <span className="mt-2.5 leading-4">{PAPER_LABELS[each]}</span>
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>
          <p
            id={`${id}-paper-note`}
            className="mt-2 text-meta leading-[15px] text-ink-2"
          >
            Fluid brushes settle into its grain. You can change it later in the
            studio.
          </p>
        </fieldset>

        <div className="-mx-[23px] mt-[21px] flex items-center justify-end gap-2 border-t border-hairline px-[23px] pt-4">
          {state === "failed" && (
            <p
              role="alert"
              className="mr-auto text-label leading-4 text-vermilion-ink"
            >
              Could not create that document.
            </p>
          )}
          <ResponsiveDialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </ResponsiveDialogClose>
          {/* One button all along, so the focus stays on it. */}
          <Button
            ref={confirm}
            type="submit"
            disabled={problem !== null}
            aria-disabled={creating || undefined}
            aria-busy={creating || undefined}
            className="w-27 px-3"
          >
            {creating ? (
              <>
                <ArrowsClockwiseIcon
                  aria-hidden
                  className="motion-safe:animate-spin"
                />
                Creating…
              </>
            ) : state === "failed" ? (
              "Try again"
            ) : (
              "Create"
            )}
          </Button>
        </div>
      </form>

      {/* Last, so that the dialog opens on the name. */}
      <ResponsiveDialogClose asChild>
        <IconButton
          label="Close"
          shortcut={<Kbd>Esc</Kbd>}
          size="icon-lg"
          side="bottom"
          align="end"
          sideOffset={2}
          alignOffset={-23}
          className="absolute top-[17px] right-[13px] [&_svg:not([class*='size-'])]:size-5"
        >
          <XIcon />
        </IconButton>
      </ResponsiveDialogClose>
    </div>
  )
}

/** The ring of a radio, with its dot while its row is the one chosen. */
function Radio() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0">
      <circle
        cx={8}
        cy={8}
        r={7.25}
        fill="none"
        strokeWidth={1.5}
        className="stroke-ink-3 group-data-[state=on]/choice:stroke-ink group-data-[state=on]/choice:group-disabled/choice:stroke-ink-3"
      />
      <circle
        cx={8}
        cy={8}
        r={4}
        className="hidden fill-ink group-disabled/choice:fill-ink-3 group-data-[state=on]/choice:block"
      />
    </svg>
  )
}
