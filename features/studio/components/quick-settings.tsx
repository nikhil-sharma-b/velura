"use client"

import {
  ChartLineUpIcon,
  DropHalfIcon,
  SlidersIcon,
  WaveSineIcon,
} from "@phosphor-icons/react"
import type { Ref } from "react"

import { Popover } from "@/components/ui/popover"
import { PressureCurve } from "@/components/ui/pressure-curve"
import type { Engine, EngineSnapshot } from "@/engine"

import type { PenSettingsStore } from "../lib/local-pen-settings"
import type { RunCommand } from "../lib/studio-commands"
import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import { SmudgeToolIcon } from "./brush-icon"
import { IconButton } from "./icon-button"
import { QuickSetting } from "./quick-setting"
import { SliderSetting } from "./slider-setting"
import { TiltToggle } from "./tilt-toggle"

/**
 * The settings of the tool in the hand that are not its size, as buttons at
 * the foot of the bottom edge. The brush card takes them (app redesign code
 * 20), and Settings the pen's (32).
 */
export function QuickSettings({
  engine,
  snapshot,
  intoMask,
  open,
  setOpen,
  onToggleBrushEditor,
  brushEditorButtonRef,
  penStore,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<
    EngineSnapshot,
    | "brush"
    | "brushDirty"
    | "cleanBrushAfterStroke"
    | "eraser"
    | "pressureCurve"
    | "sampleAllLayers"
    | "smudge"
    | "stabilization"
    | "tiltEnabled"
    | "tool"
  >
  /** Paint goes into the active layer's mask, which samples no other layer. */
  intoMask: boolean
  open: Pick<OpenPanels, "brushEditor" | "penSettings">
  setOpen: SetPanelOpen<"penSettings">
  /** The editor and the open layers share a place, so the host opens it. */
  onToggleBrushEditor(): void
  /** The brush editor's button, which takes focus back when the editor closes. */
  brushEditorButtonRef: Ref<HTMLButtonElement>
  penStore: Pick<PenSettingsStore, "setPressureCurve" | "setTiltEnabled">
  runCommand: RunCommand
}) {
  const activeTip =
    snapshot.tool === "eraser" ? snapshot.eraser : snapshot.brush
  const smudging = snapshot.tool === "smudge"

  return (
    <div
      role="group"
      aria-label="Brush adjustments"
      className="flex items-center gap-1"
    >
      {snapshot.tool === "brush" && snapshot.brush.rendering.wet && (
        <QuickSetting
          label="Brush load"
          value={snapshot.brushDirty ? "Dirty" : "Clean"}
          readout={snapshot.brushDirty ? "Dirty" : "Clean"}
          icon={<DropHalfIcon />}
        >
          <div className="flex flex-col gap-2 text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={snapshot.cleanBrushAfterStroke}
                onChange={(event) =>
                  void engine.dispatch({
                    type: "setCleanBrushAfterStroke",
                    enabled: event.target.checked,
                  })
                }
              />
              Clean brush after each stroke
            </label>
            <button
              type="button"
              disabled={!snapshot.brushDirty}
              onClick={() => runCommand("brush.clean")}
              className="rounded px-2 py-1 hover:bg-studio-edge disabled:opacity-50"
            >
              {snapshot.brushDirty
                ? "Dirty brush · Clean brush"
                : "Brush is clean"}
            </button>
            <span>Undo leaves the brush load as it is.</span>
          </div>
        </QuickSetting>
      )}
      {!intoMask &&
        (smudging ||
          (snapshot.tool === "brush" && snapshot.brush.rendering.wet)) && (
          <QuickSetting
            label="Sample"
            value={snapshot.sampleAllLayers ? "All layers" : "Active layer"}
            readout={snapshot.sampleAllLayers ? "All" : "Layer"}
            icon={<DropHalfIcon />}
          >
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={snapshot.sampleAllLayers}
                onChange={(event) =>
                  void engine.dispatch({
                    type: "setSampleAllLayers",
                    enabled: event.target.checked,
                  })
                }
              />
              Sample all layers
            </label>
          </QuickSetting>
        )}
      {/* Smudge lays nothing down, so it has no opacity to set: in its place is
          how hard it drags what is already there. */}
      {smudging ? (
        <QuickSetting
          label="Strength"
          value={`${Math.round(snapshot.smudge.strength * 100)}%`}
          readout={`${Math.round(snapshot.smudge.strength * 100)}%`}
          icon={<SmudgeToolIcon />}
        >
          <SliderSetting
            label="Strength"
            value={snapshot.smudge.strength}
            min={0}
            max={1}
            step={0.01}
            scale={100}
            unit="%"
            onChange={(strength) =>
              void engine.dispatch({ type: "setSmudge", strength })
            }
          />
        </QuickSetting>
      ) : (
        <QuickSetting
          label="Opacity"
          value={`${Math.round(activeTip.rendering.opacity * 100)}%`}
          readout={`${Math.round(activeTip.rendering.opacity * 100)}%`}
          icon={<DropHalfIcon />}
        >
          <SliderSetting
            label="Opacity"
            value={activeTip.rendering.opacity}
            min={0}
            max={1}
            step={0.01}
            scale={100}
            unit="%"
            onChange={(opacity) =>
              void engine.dispatch({
                type: snapshot.tool === "eraser" ? "setEraser" : "setBrush",
                opacity,
              })
            }
          />
        </QuickSetting>
      )}
      <QuickSetting
        label="Smoothing"
        value={`${Math.round(snapshot.stabilization * 100)}%`}
        readout={`${Math.round(snapshot.stabilization * 100)}%`}
        icon={<WaveSineIcon />}
      >
        <SliderSetting
          label="Smoothing"
          value={snapshot.stabilization}
          min={0}
          max={1}
          step={0.01}
          scale={100}
          unit="%"
          onChange={(strength) =>
            void engine.dispatch({
              type: "setStabilization",
              strength,
            })
          }
        />
      </QuickSetting>
      {/* Pen response is a calibration rather than an adjustment, so it sits
          behind a popover instead of taking a fourth slider: an artist sets it
          once for their hand and then leaves it. It is here rather than only in
          app settings because the thing it has to be judged against is the
          canvas. */}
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
      <IconButton
        label="Brush editor"
        ref={brushEditorButtonRef}
        // The eraser has no editor.
        disabled={snapshot.tool === "eraser"}
        aria-pressed={open.brushEditor}
        onClick={onToggleBrushEditor}
        className="aria-pressed:bg-ink/8!"
      >
        <SlidersIcon />
      </IconButton>
    </div>
  )
}
