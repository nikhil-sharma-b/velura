"use client"

import { useEffect, useId, useRef, useState } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ChangedDot } from "@/components/ui/changed-dot"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"

import { readNumber, writeNumber } from "../lib/number-text"
import {
  CURVE_STEP,
  type SliderCurve,
  valueAt,
} from "../lib/vector-brush-draft"

/**
 * A number the artist can both drag to and type. It reads in the units they
 * think in — pixels, per cent, degrees — so the field carries the unit beside
 * it rather than inside the value.
 *
 * While the field has focus it holds the typed text as-is, because a half-typed
 * "1." or "" is a number on its way to being one; the value only moves when the
 * entry is committed on Enter or blur, and Escape abandons it. Anything
 * unreadable falls back to the value that is actually set.
 */
export function NumberField({
  value,
  min,
  max,
  step,
  decimals,
  unit,
  label,
  labelledBy,
  className,
  disabled,
  signed = false,
  padded = false,
  inTabOrder = true,
  fitted = false,
  mixed = false,
  nothing,
  bar,
  onCommit,
}: {
  /** In display units, already scaled. */
  value: number
  min: number
  max: number
  /** One press of an arrow key, in display units. Shift takes ten of them. */
  step: number
  decimals: number
  unit?: string
  label?: string
  labelledBy?: string
  className?: string
  disabled?: boolean
  /** Reads as so much either way of nothing: "+12", "−12". */
  signed?: boolean
  /** Keeps its last noughts: "2.40". */
  padded?: boolean
  /** Whether Tab stops here, or only at the slider that sets the same. */
  inTabOrder?: boolean
  /** As wide as its number, which starts where a label beside it leaves off. */
  fitted?: boolean
  /** Several selected things differ in it, until a number is given them all. */
  mixed?: boolean
  /** What nought reads as, where a word says it better: "Flat". */
  nothing?: string
  /**
   * For a field of a bar that Enter and Esc end from anywhere in it. Tabbed to
   * and not typed in, it hands those keys on; typed in, they set the number or
   * drop it and the field keeps the keyboard. Clicked, it wears no ring, and
   * they give the keyboard back to what the bar is about.
   */
  bar?: { apply(): void; cancel(): void; leave(): void }
  /** Called with a finite value clamped to [min, max], in display units. */
  onCommit(value: number): void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  /** Esc has just dropped an entry, before the field heard of the key. */
  const dropped = useRef(false)
  // The same draft, readable synchronously. Enter commits and then blurs, and
  // the blur handler runs before React has re-rendered, so a handler reading
  // the state would still see the entry it has just consumed.
  const pending = useRef<string | null>(null)

  function edit(text: string | null): void {
    dropped.current = false
    pending.current = text
    setDraft(text)
  }

  /**
   * Commits the draft, and only the draft: Enter blurs the field, so without
   * this guard the blur commits the same entry a second time — and a setting
   * that is dispatched as a change from where it was (the zoom is) would then
   * apply that change twice, landing past what was asked for.
   */
  function commit(): void {
    const entry = pending.current
    if (entry === null) return
    edit(null)
    const typed = readNumber(entry)
    if (!Number.isFinite(typed)) return
    const clamped = Math.min(max, Math.max(min, typed))
    // Rounded to what the field can show, so reading it back gives the same
    // number the artist typed rather than a long tail they cannot see.
    const rounded = Number(clamped.toFixed(decimals))
    if (mixed || rounded !== value) onCommit(rounded)
  }

  /**
   * Steps from what the field is showing, so an arrow after a half-finished
   * entry moves that entry rather than the value it has not replaced yet.
   */
  function nudge(direction: 1 | -1, coarse: boolean): void {
    const shown = pending.current === null ? value : readNumber(pending.current)
    const from = Number.isFinite(shown) ? shown : value
    const next = from + direction * step * (coarse ? 10 : 1)
    edit(null)
    const clamped = Number(Math.min(max, Math.max(min, next)).toFixed(decimals))
    if (mixed || clamped !== value) onCommit(clamped)
  }

  // Escape abandons the entry before anything else hears of it: what the field
  // is in may close on the same key, and the blur that follows would commit it.
  const typing = draft !== null
  useEffect(() => {
    if (!typing) return
    const abandon = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      dropped.current = true
      pending.current = null
      setDraft(null)
    }
    window.addEventListener("keydown", abandon, true)
    return () => window.removeEventListener("keydown", abandon, true)
  }, [typing])

  /** Enter or Esc, as the field or the bar it is in has it. */
  function end(key: "Enter" | "Escape", field: HTMLInputElement): void {
    const typed = pending.current !== null || dropped.current
    dropped.current = false
    if (key === "Enter") commit()
    const clicked = field.closest("label")?.dataset.clicked !== undefined
    if (!bar) field.blur()
    else if (clicked) {
      field.blur()
      bar.leave()
    } else if (typed) field.select()
    else if (key === "Enter") bar.apply()
    else bar.cancel()
  }

  const unset = mixed && draft === null
  const shown = padded
    ? value.toFixed(decimals)
    : writeNumber(value, decimals, signed)
  const word = mixed ? "Mixed" : value === 0 ? nothing : undefined
  const text = draft ?? word ?? shown

  // A field that keeps the keyboard stays selected, so that the next number
  // typed takes the place of the one in it rather than joining on.
  const kept = !!bar
  useEffect(() => {
    if (!kept || pending.current !== null) return
    if (document.activeElement === input.current) input.current?.select()
  }, [kept, text])

  return (
    // A label, so that a press on the unit is one on the number.
    <label
      className={cn(
        fitted ? "-mx-[5px]" : "-mr-[5px]",
        "flex h-6 items-center rounded-sm border border-transparent px-1 text-label text-ink tabular-nums focus-ring-within transition-colors duration-tooltip has-enabled:hover:border-hairline has-disabled:text-ink-3",
        // As they are written: "32 px", but "80%" and "45°".
        unit && unit.length > 1 && "gap-1",
        unset && "text-ink-2",
        className
      )}
      onPointerDown={(event) => {
        if (bar) event.currentTarget.dataset.clicked = ""
      }}
      onBlur={(event) => delete event.currentTarget.dataset.clicked}
    >
      <Input
        ref={input}
        // Text, not number: the spinner and the wheel-to-change behaviour both
        // fight a canvas, and parsing is ours either way.
        type="text"
        inputMode="decimal"
        aria-label={label}
        aria-labelledby={labelledBy}
        disabled={disabled}
        tabIndex={inTabOrder ? undefined : -1}
        value={text}
        // A click is for typing another number, not for editing this one.
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => edit(event.target.value)}
        onBlur={() => commit()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === "Escape") {
            // A bar ends on these keys, so a held one must not run on into it.
            if (bar) event.preventDefault()
            if (!bar || !event.repeat) end(event.key, event.currentTarget)
          } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            // Ours rather than the caret's: in a field holding one number
            // there is nowhere for up and down to go.
            event.preventDefault()
            nudge(event.key === "ArrowUp" ? 1 : -1, event.shiftKey)
          }
          // The canvas listens for keys on the window; typing a value is not
          // meant to zoom or pick a tool.
          event.stopPropagation()
        }}
        style={fitted ? { width: `${Math.max(1, text.length)}ch` } : undefined}
        className={cn(
          "h-full rounded-none border-0 bg-transparent p-0 text-[length:inherit] text-inherit outline-none disabled:text-inherit",
          !fitted && "w-12 text-right"
        )}
      />
      {(draft !== null || !word) && unit}
    </label>
  )
}

/**
 * One named setting: a label, the value in the units the artist thinks in as a
 * field they can type into, and the slider that moves it.
 *
 * Shared between the brush editor and the controls on the canvas, so that the
 * quick size and opacity adjustments read as the same control as the ones
 * inside the editor — which they are, pointed at the same brush.
 */
export function SliderSetting({
  label,
  value,
  min,
  max,
  step,
  scale = 1,
  decimals = 0,
  unit,
  disabled,
  changed = false,
  signed,
  padded,
  mixed,
  fieldInTabOrder,
  nothing,
  curve,
  onChange,
  onCommit,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  /**
   * Display units per stored unit: 2 turns a radius into a diameter, 100 turns
   * a fraction into per cent. Every setting here scales linearly, so the field
   * and the slider stay two views of one number.
   */
  scale?: number
  decimals?: number
  /** How the artist reads the number: px, %, °. */
  unit?: string
  disabled?: boolean
  /** Not what was saved, which a dot beside the label says. */
  changed?: boolean
  signed?: boolean
  /** Keeps its last noughts: "2.40". */
  padded?: boolean
  /** Several selected things differ in it, and `value` is one of theirs. */
  mixed?: boolean
  /** Off, Tab goes from slider to slider, past the fields. */
  fieldInTabOrder?: boolean
  /** What nought reads as, where a word says it better: "Flat". */
  nothing?: string
  /**
   * For a setting whose range is too wide to lie evenly along the slider, so
   * that small values can be set. Not for one that has `onCommit`.
   */
  curve?: SliderCurve
  onChange(value: number): void
  /**
   * For a setting whose every change is a step to undo: told the value once,
   * as the slider is let go of or the number is set.
   */
  onCommit?(value: number): void
}) {
  // Generated, because the same setting can appear twice on one page: the
  // brush card's size slider and the editor's are two controls over one value.
  const id = useId()
  /** A key's commit comes before its change, which says it over again. */
  const settled = useRef<number | null>(null)
  return (
    <div
      data-slot="slider-setting"
      data-disabled={disabled || undefined}
      className="group space-y-1"
    >
      <div className="flex h-5 items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <Label id={id} className="text-ink-2">
            {label}
          </Label>
          {changed && <ChangedDot label={`${label} changed`} />}
        </span>
        <NumberField
          value={value * scale}
          min={min * scale}
          max={max * scale}
          step={step * scale}
          decimals={decimals}
          unit={unit}
          label={label}
          disabled={disabled}
          signed={signed}
          padded={padded}
          mixed={mixed}
          inTabOrder={fieldInTabOrder}
          nothing={nothing}
          onCommit={(next) => (onCommit ?? onChange)(next / scale)}
        />
      </div>
      <Slider
        aria-labelledby={id}
        min={curve ? 0 : min}
        max={curve ? 1 : max}
        step={curve ? CURVE_STEP : step}
        disabled={disabled}
        mixed={mixed}
        value={[curve ? curve.toPosition(value) : value]}
        // A position is no news to a reader of the screen.
        aria-valuetext={
          curve && `${writeNumber(value * scale, decimals)}${unit ?? ""}`
        }
        onPointerDown={() => {
          settled.current = null
        }}
        onValueChange={([at]) => {
          const next = curve
            ? valueAt(curve, at, { value, min, max, step })
            : at
          if (settled.current !== next) onChange(next)
          settled.current = null
        }}
        onValueCommit={
          onCommit &&
          (([next]) => {
            settled.current = next
            onCommit(next)
          })
        }
      />
    </div>
  )
}
