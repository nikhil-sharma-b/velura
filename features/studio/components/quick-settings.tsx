"use client"

import { ChartLineUpIcon } from "@phosphor-icons/react"

import { Popover } from "@/components/ui/popover"
import { PressureCurve } from "@/components/ui/pressure-curve"
import type { Engine, EngineSnapshot } from "@/engine"

import type { PenSettingsStore } from "../lib/local-pen-settings"
import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import { IconButton } from "./icon-button"
import { TiltToggle } from "./tilt-toggle"

/**
 * How the pen answers the hand: a calibration rather than an adjustment, set
 * once and then left. It is here because the thing it has to be judged against
 * is the canvas, until Settings takes it (app redesign code 32).
 */
export function QuickSettings({
  engine,
  snapshot,
  open,
  setOpen,
  penStore,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<EngineSnapshot, "pressureCurve" | "tiltEnabled">
  open: Pick<OpenPanels, "penSettings">
  setOpen: SetPanelOpen<"penSettings">
  penStore: Pick<PenSettingsStore, "setPressureCurve" | "setTiltEnabled">
}) {
  return (
    <Popover.Root
      modal
      open={open.penSettings}
      onOpenChange={(next) => setOpen("penSettings", next)}
    >
      <Popover.Trigger asChild>
        <IconButton label="Pen settings">
          <ChartLineUpIcon />
        </IconButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          aria-label="Pen settings"
          className="flex flex-col gap-3"
        >
          {/* Driven by what the engine holds rather than by state of its own:
              the curve the artist drags and the curve every sample is shaped
              by are then the same one. */}
          <PressureCurve
            size="md"
            testArea
            value={snapshot.pressureCurve}
            onChange={(curve) => {
              penStore.setPressureCurve(curve)
              void engine.dispatch({
                type: "setPressureCurve",
                curve,
              })
            }}
          />
          {/* Switched off, a pen reads as upright, which is what a noisy or
              absent tilt sensor needs and what an artist who rests their hand
              at an angle asks for. */}
          <TiltToggle
            enabled={snapshot.tiltEnabled}
            onChange={(enabled) => {
              penStore.setTiltEnabled(enabled)
              void engine.dispatch({
                type: "setTiltEnabled",
                enabled,
              })
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
