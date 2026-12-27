"use client"

import { type ReactNode, useId } from "react"

import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/ui/segmented"
import { Switch } from "@/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  type Engine,
  type EngineCommand,
  type EngineSnapshot,
  MAX_TAPER,
} from "@/engine"
import { KeybindHint } from "@/features/commands/components/keybind-hint"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"

import { type RunCommand, studioCommands } from "../lib/studio-commands"
import {
  editorRefusal,
  type ToolNumber,
  toolOpacity,
  toolSize,
} from "../lib/tool-settings"
import { SliderSetting } from "./slider-setting"

const SAMPLES = [
  ["layer", "Active layer"],
  ["all", "All layers"],
] as const

const ERASES = [
  ["pixel", "Pixels"],
  ["object", "Shapes"],
] as const

/** A setting that is not a slider: its name, and its state at the row's end. */
function LabelledSetting({
  id,
  label,
  state,
  children,
}: {
  id: string
  label: string
  state?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex h-5 items-center justify-between text-label">
        <span id={id} className="text-ink-2">
          {label}
        </span>
        {state && <output aria-labelledby={id}>{state}</output>}
      </div>
      {children}
    </div>
  )
}

export type BrushCardProps = {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<
    EngineSnapshot,
    | "brush"
    | "brushDirty"
    | "cleanBrushAfterStroke"
    | "eraser"
    | "sampleAllLayers"
    | "selectionStyle"
    | "shapeStyle"
    | "smudge"
    | "stabilization"
    | "tool"
    | "vectorBrushPressure"
    | "vectorBrushTaper"
    | "vectorEraser"
  >
  /** Paint goes into the active layer's mask, which samples no other layer. */
  intoMask: boolean
  /** The layer in hand holds shapes, and it is they that would be marked. */
  onVectorLayer: boolean
  runCommand: RunCommand
  onEditBrush(): void
}

/**
 * What the brush dot opens: the size, opacity and smoothing of the tool in the
 * hand, then what that tool alone needs, and the way into the brush editor.
 */
export function BrushCard({
  engine,
  snapshot,
  intoMask,
  onVectorLayer,
  runCommand,
  onEditBrush,
}: BrushCardProps) {
  const id = useId()
  const commands = useBoundRegistry(studioCommands)
  const { tool } = snapshot
  const wet = tool === "brush" && snapshot.brush.rendering.wet
  const refusal = editorRefusal(tool)
  const send = (command: EngineCommand) =>
    void engine.dispatch(command).catch(() => {
      // A setting the engine will not take is simply not applied.
    })
  const slider = ({ set, ...number }: ToolNumber) => ({
    ...number,
    onChange: (value: number) => send(set(value)),
  })

  return (
    <>
      <SliderSetting {...slider(toolSize(snapshot))} decimals={1} unit="px" />
      <SliderSetting {...slider(toolOpacity(snapshot))} scale={100} unit="%" />
      <SliderSetting
        label="Smoothing"
        value={snapshot.stabilization}
        min={0}
        max={1}
        step={0.01}
        scale={100}
        unit="%"
        onChange={(strength) => send({ type: "setStabilization", strength })}
      />
      {wet && (
        <>
          <LabelledSetting
            id={`${id}-load`}
            label="Brush load"
            state={snapshot.brushDirty ? "Dirty" : "Clean"}
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  aria-disabled={!snapshot.brushDirty}
                  onClick={() => runCommand("brush.clean")}
                  className="w-full"
                >
                  Clean brush
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Undo leaves the brush load as it is
              </TooltipContent>
            </Tooltip>
          </LabelledSetting>
          <div className="flex h-5 items-center justify-between text-label">
            <label htmlFor={`${id}-after`}>Clean after each stroke</label>
            <Switch
              id={`${id}-after`}
              checked={snapshot.cleanBrushAfterStroke}
              onCheckedChange={(enabled) =>
                send({ type: "setCleanBrushAfterStroke", enabled })
              }
            />
          </div>
        </>
      )}
      {(wet || tool === "smudge") && !intoMask && (
        <LabelledSetting id={`${id}-sample`} label="Sample">
          <Segmented
            aria-labelledby={`${id}-sample`}
            options={SAMPLES}
            value={snapshot.sampleAllLayers ? "all" : "layer"}
            onChange={(sample) =>
              send({ type: "setSampleAllLayers", enabled: sample === "all" })
            }
          />
        </LabelledSetting>
      )}
      {tool === "pressure" && (
        <Tapers
          taper={snapshot.vectorBrushTaper}
          byPressure={snapshot.vectorBrushPressure}
          send={send}
        />
      )}
      {tool === "eraser" && onVectorLayer && (
        <LabelledSetting id={`${id}-erases`} label="Erases">
          <Tooltip>
            <TooltipTrigger asChild>
              <Segmented
                aria-labelledby={`${id}-erases`}
                options={ERASES}
                value={snapshot.vectorEraser}
                onChange={(mode) => send({ type: "setVectorEraser", mode })}
              />
            </TooltipTrigger>
            <TooltipContent>
              Pixels or shapes
              <KeybindHint registry={commands} id="tool.eraser" />
            </TooltipContent>
          </Tooltip>
        </LabelledSetting>
      )}
      <div className="mt-0.5 border-t border-hairline pt-1">
        <Button
          variant="ghost"
          aria-disabled={!!refusal}
          onClick={onEditBrush}
          className="-mx-2 h-8 w-[calc(100%+1rem)] justify-between px-[7px] text-ink"
        >
          Edit brush…
          {refusal && <span className="text-meta text-ink-2">{refusal}</span>}
        </Button>
      </div>
    </>
  )
}

/**
 * How far a vector stroke narrows to each tip. The pen's pressure already
 * shapes the ends of a pressure brush, so for one they stay, switched off, and
 * the pair takes the focus to say why.
 */
function Tapers({
  taper,
  byPressure,
  send,
}: {
  taper: EngineSnapshot["vectorBrushTaper"]
  byPressure: boolean
  send(command: EngineCommand): void
}) {
  const sliders = (["start", "end"] as const).map((end) => (
    <SliderSetting
      key={end}
      label={end === "start" ? "Start taper" : "End taper"}
      value={taper[end]}
      min={0}
      max={MAX_TAPER}
      step={0.01}
      scale={100}
      unit="%"
      disabled={byPressure}
      onChange={(share) => send({ type: "setVectorBrushTaper", [end]: share })}
    />
  ))
  if (!byPressure) return sliders
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          role="group"
          aria-label="Taper"
          tabIndex={0}
          className="space-y-3 rounded-sm"
        >
          {sliders}
        </div>
      </TooltipTrigger>
      <TooltipContent>Pressure shapes the ends of this brush</TooltipContent>
    </Tooltip>
  )
}
