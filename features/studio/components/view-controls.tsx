"use client"

import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ArrowsClockwiseIcon,
  CornersOutIcon,
  FlipHorizontalIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { type Engine, type EngineSnapshot, MAX_ZOOM, MIN_ZOOM } from "@/engine"
import { KeybindHint } from "@/features/commands/components/keybind-hint"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"

import { studioCommands } from "../lib/studio-commands"
import { NumberField } from "./slider-setting"

const VIEW_ACTIONS = [
  ["view.zoomOut", <MagnifyingGlassMinusIcon key="zoom-out" />],
  ["view.zoomIn", <MagnifyingGlassPlusIcon key="zoom-in" />],
  ["view.rotateLeft", <ArrowCounterClockwiseIcon key="rotate-left" />],
  ["view.rotateRight", <ArrowClockwiseIcon key="rotate-right" />],
  ["view.flip", <FlipHorizontalIcon key="flip" />],
  ["view.fit", <CornersOutIcon key="fit" />],
  ["view.reset", <ArrowsClockwiseIcon key="reset" />],
] as const

/** How the canvas is looked at: its zoom, and its turn and flip. */
export function ViewControls({
  engine,
  view,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  view: EngineSnapshot["view"]
  /** Runs a studio command by id, as its keybind or the palette would. */
  runCommand(id: string): void
}) {
  const commands = useBoundRegistry(studioCommands)
  return (
    <TooltipProvider delayDuration={350}>
      <div
        aria-label="View controls"
        className="pointer-events-auto mt-auto flex shrink-0 flex-col items-center gap-0.5 rounded-xl border border-studio-edge bg-studio-surface/88 p-1.5 shadow-lg backdrop-blur-xl"
      >
        {/* Typed as a percentage, dispatched as a factor: the view only knows
            how to scale by a ratio, and the ratio that lands on the asked-for
            zoom is that zoom over the current one. */}
        <NumberField
          label="Zoom level"
          value={view.zoom * 100}
          min={MIN_ZOOM * 100}
          max={MAX_ZOOM * 100}
          step={1}
          decimals={0}
          unit="%"
          className="w-10"
          onCommit={(percent) =>
            void engine.dispatch({
              type: "zoomView",
              factor: percent / 100 / view.zoom,
            })
          }
        />
        {VIEW_ACTIONS.map(([id, icon]) => (
          <Tooltip key={id}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={studioCommands.get(id)?.label}
                aria-pressed={id === "view.flip" ? view.flipped : undefined}
                onClick={() => runCommand(id)}
                className="rounded-lg"
              >
                {icon}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left" sideOffset={8}>
              {studioCommands.get(id)?.label}
              <KeybindHint registry={commands} id={id} />
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  )
}
