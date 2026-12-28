"use client"

import { useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { CurveEditor } from "@/components/ui/curve-editor"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import type { Curve } from "@/engine/brush/curve"
import {
  DEFAULT_PRESSURE_PRESET,
  pressureCurvePreset,
} from "@/engine/input/pressure-curve"
import type { PenSettingsStore } from "@/features/studio/lib/local-pen-settings"

import { GroupLabel, SectionText, SettingRow } from "./setting-row"
import { TryOut } from "./try-out"

/** The steps from Light to Heavy, by what each asks of the hand. */
const STEPS = ["Light", "Default", "Firm", "Heavy"]

/** The step a curve is, if it is one and not the artist's own. */
function stepOf(curve: Curve): number | undefined {
  const step = STEPS.findIndex((_, position) => {
    const preset = pressureCurvePreset(position)
    return (
      preset.length === curve.length &&
      preset.every(({ x, y }, i) => x === curve[i].x && y === curve[i].y)
    )
  })
  return step < 0 ? undefined : step
}

/**
 * How the pen on this device is read, before any brush sees it. It describes
 * the pen and the hand, so it stays here and never goes to the account.
 */
export function PenSection({ pen }: { pen: PenSettingsStore }) {
  const id = useId()
  const { pressureCurve, tiltEnabled } = pen.usePenSettings()
  const step = stepOf(pressureCurve)
  // Where the slider rests under a curve of the artist's own.
  const [lastStep, setLastStep] = useState(DEFAULT_PRESSURE_PRESET)
  const takeStep = (position: number) => {
    setLastStep(position)
    pen.setPressureCurve(pressureCurvePreset(position))
  }
  const says = step === undefined ? "Your own curve" : STEPS[step]

  return (
    <>
      <SectionText>
        How Velura reads the pen on this device, for every brush. It is not
        synced: another pen needs its own.
      </SectionText>
      <div className="flex items-center justify-between pt-4 pb-1">
        <GroupLabel className="py-0">Pressure</GroupLabel>
        <Button
          variant="outline"
          disabled={step === DEFAULT_PRESSURE_PRESET}
          reason="Nothing to reset · the pressure is the default"
          onClick={() => takeStep(DEFAULT_PRESSURE_PRESET)}
        >
          Reset
        </Button>
      </div>
      <div className="space-y-1.5 pt-2 pb-2.5">
        <div className="flex justify-between text-label leading-4 text-ink-2">
          <span>Light</span>
          <span className="text-ink">{says}</span>
          <span>Heavy</span>
        </div>
        <Slider
          min={0}
          max={STEPS.length - 1}
          step={1}
          ticks
          value={[step ?? lastStep]}
          onValueChange={([position]) => takeStep(position)}
          aria-label="Pressure"
          aria-valuetext={says}
        />
      </div>
      <div className="flex gap-4 max-sm:flex-col">
        <div className="min-w-0 flex-1">
          <CurveEditor
            label="Pressure curve"
            width={207}
            room={{ x: 8, y: 8 }}
            value={pressureCurve}
            onChange={pen.setPressureCurve}
          >
            {(reading) => (
              <div className="flex justify-between text-meta text-ink-2">
                <span>Light</span>
                <span className="text-ink tabular-nums">{reading}</span>
                <span>Firm</span>
              </div>
            )}
          </CurveEditor>
        </div>
        <TryOut curve={pressureCurve} />
      </div>
      <div className="pt-2">
        {/* Off, a pen reads as upright: what a noisy or absent tilt sensor
            needs, and a hand that rests at an angle. */}
        <SettingRow
          label="Pen tilt"
          hint={
            tiltEnabled
              ? "Shading follows how far you lean"
              : "Every stroke draws upright"
          }
          labelId={`${id}-tilt`}
          hintId={`${id}-tilt-hint`}
        >
          <Switch
            aria-labelledby={`${id}-tilt`}
            aria-describedby={`${id}-tilt-hint`}
            checked={tiltEnabled}
            onCheckedChange={pen.setTiltEnabled}
          />
        </SettingRow>
      </div>
    </>
  )
}
