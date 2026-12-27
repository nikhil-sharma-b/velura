"use client"

import { Slider } from "radix-ui"
import { useId, useMemo } from "react"

import { cn } from "@/lib/utils"

import { type Choice, hexFor } from "../lib/color-choice"
import { KNOB, KNOB_FOCUS, knobTravel } from "../lib/knob"

/** How many steps the ramp is sampled at; each one costs a gamut search. */
const STOPS = 12

/**
 * Lightness as a ramp through the hue in the hand, from black to white. The
 * knob stays inside its track, so the ramp starts and ends where the knob's
 * centre does and the knob always stands on its own colour.
 */
export function LightnessSlider({
  choice,
  hex,
  onChange,
}: {
  choice: Choice
  /** The colour at the knob, which it is filled with. */
  hex: string
  onChange(lightness: number): void
}) {
  const id = useId()
  const { lightness, saturation, hue } = choice
  // Rebuilt only when what it is drawn against moves.
  const ramp = useMemo(() => {
    const stops = Array.from({ length: STOPS + 1 }, (_, step) => {
      const at = step / STOPS
      return `${hexFor({ lightness: at, saturation, hue })} ${knobTravel(at)}`
    })
    return `linear-gradient(to right, ${stops.join(", ")})`
  }, [saturation, hue])
  const percent = `${Math.round(lightness * 100)}%`

  return (
    <div className="flex shrink-0 flex-col gap-2 text-label leading-4">
      <div className="flex justify-between">
        <span id={id} className="text-ink-2">
          Lightness
        </span>
        <span className="text-ink tabular-nums">{percent}</span>
      </div>
      <Slider.Root
        min={0}
        max={1}
        step={1 / 360}
        value={[lightness]}
        onValueChange={([next]) => onChange(next)}
        className="relative flex h-5 touch-none items-center select-none"
      >
        <Slider.Track
          className="h-3 grow rounded-full border border-ink/10 bg-origin-border"
          style={{ backgroundImage: ramp }}
        />
        <Slider.Thumb
          aria-labelledby={id}
          aria-valuetext={percent}
          className={cn(
            "block rounded-full border-2 border-picker-rim shadow-[0_1px_3px_rgb(30_28_25/0.35)] after:absolute after:-inset-2 dark:shadow-[0_1px_3px_rgb(0_0_0/0.6)]",
            KNOB_FOCUS
          )}
          style={{ width: KNOB, height: KNOB, backgroundColor: hex }}
        />
      </Slider.Root>
    </div>
  )
}
