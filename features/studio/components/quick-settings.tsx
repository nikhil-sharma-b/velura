"use client"

import {
  ChartLineUpIcon,
  CircleIcon,
  DropHalfIcon,
  WaveSineIcon,
} from "@phosphor-icons/react"

import { PressureCurve } from "@/components/ui/pressure-curve"
import {
  type Engine,
  type EngineSnapshot,
  isVectorTool,
  type ShapeStyle,
} from "@/engine"
import type { Brush } from "@/engine/brush/brush"
import { returnFocusForKeysOnly } from "@/lib/input-modality"
import { cn } from "@/lib/utils"

import { brushCommand, isBrushEdited } from "../lib/brush-draft"
import type { BrushLibraryState, BrushStore } from "../lib/brush-store"
import type { PenSettingsStore } from "../lib/local-pen-settings"
import { KRITA_TEXTURES } from "../lib/shipped-textures"
import type { RunCommand } from "../lib/studio-commands"
import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import { studioImport } from "../lib/texture-import"
import type {
  VectorBrushLibrary as VectorBrushLibraryState,
  VectorBrushStore,
} from "../lib/vector-brush-store"
import {
  BrushIcon,
  EraserToolIcon,
  SmudgeToolIcon,
  VectorBrushToolIcon,
} from "./brush-icon"
import { BrushLibrary } from "./brush-library"
import { IconButton } from "./icon-button"
import { MenuNotch } from "./menu-notch"
import { Popover as PopoverPrimitive } from "./popover"
import { QuickSetting } from "./quick-setting"
import { SliderSetting } from "./slider-setting"
import { TiltToggle } from "./tilt-toggle"
import { VectorBrushLibrary } from "./vector-brush-library"

/**
 * How far a rail card's top edge sits above its first button: the card's 1px
 * border and 6px padding. A panel opened from that button lifts by it, so its
 * top meets the card's rather than the button's.
 */
const RAIL_CARD_INSET = -7
/**
 * What the pixel and vector brush panels share, so one is as tall as the
 * other: the height they may grow to before they scroll, and their look.
 */
const BRUSH_PANEL =
  "scroll-rounded z-50 max-h-[min(36rem,var(--radix-popover-content-available-height))] overflow-y-auto rounded-xl border bg-background shadow-xl"

type QuickSettingsPanel =
  | "brushLibrary"
  | "erasers"
  | "penSettings"
  | "vectorBrushes"

/**
 * What the tool in the hand paints with, and the settings a hand reaches for
 * between one stroke and the next.
 *
 * The brush, the eraser and the vector brush are chosen from one button in one
 * place, whichever tool is held, so a key that changes the tool leaves the
 * focus where it was.
 */
export function QuickSettings({
  engine,
  snapshot,
  intoMask,
  shapeOptions,
  open,
  setOpen,
  library,
  brushStore,
  savedBrush,
  onSavedBrush,
  vectorBrushLibrary,
  vectorBrushStore,
  penStore,
  runCommand,
}: {
  engine: Pick<
    Engine,
    "dispatch" | "patternBrushFromSelection" | "scatterBrushFromSelection"
  >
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
    | "vectorBrush"
    | "vectorBrushPressure"
    | "vectorSelection"
  >
  /** Paint goes into the active layer's mask, which samples no other layer. */
  intoMask: boolean
  /** The selected objects' style, or with none selected what the tool gives. */
  shapeOptions: ShapeStyle
  open: Pick<OpenPanels, QuickSettingsPanel>
  setOpen: SetPanelOpen<QuickSettingsPanel>
  library: BrushLibraryState
  brushStore: BrushStore
  /** The brush as it was last saved, which the one in the hand may be ahead of. */
  savedBrush: Brush
  onSavedBrush(brush: Brush): void
  vectorBrushLibrary: VectorBrushLibraryState
  vectorBrushStore: VectorBrushStore
  penStore: Pick<PenSettingsStore, "setPressureCurve" | "setTiltEnabled">
  runCommand: RunCommand
}) {
  const activeTip =
    snapshot.tool === "eraser" ? snapshot.eraser : snapshot.brush
  // Smudge keeps a size of its own, apart from the brush whose tip it wears.
  const smudging = snapshot.tool === "smudge"
  // With a vector tool in the hand, the size setting is the outline width.
  const vectorWidth = isVectorTool(snapshot.tool)
  const tipRadius = smudging ? snapshot.smudge.radius : activeTip.shape.radius
  /** Half the size setting, as a tip's radius or half an outline's width. */
  const sizeRadius = vectorWidth ? shapeOptions.strokeWidth / 2 : tipRadius
  /** Sets the size of whichever paint tool is in the hand. */
  const setTipRadius = (radius: number) =>
    void engine.dispatch({
      type: smudging
        ? "setSmudge"
        : snapshot.tool === "eraser"
          ? "setEraser"
          : "setBrush",
      radius,
    })

  return (
    <div
      aria-label="Brush adjustments"
      className="flex flex-col items-center gap-1 rounded-xl border border-studio-edge bg-studio-surface/88 p-1.5 shadow-lg backdrop-blur-xl"
    >
      {snapshot.tool === "pressure" ||
      ((snapshot.tool === "node" || snapshot.tool === "objectSelect") &&
        snapshot.vectorSelection.length > 0) ? (
        <PopoverPrimitive.Root
          modal
          open={open.vectorBrushes}
          onOpenChange={(next) => setOpen("vectorBrushes", next)}
        >
          <PopoverPrimitive.Trigger asChild>
            <IconButton
              variant="ghost"
              size="sm"
              label={`Choose vector brush: ${snapshot.vectorBrush.name}`}
              side="right"
              className="relative size-8 rounded-lg p-0"
            >
              <VectorBrushToolIcon
                kind={snapshot.vectorBrushPressure ? "pressure" : "solid"}
              />
              <MenuNotch />
            </IconButton>
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content
              onCloseAutoFocus={returnFocusForKeysOnly}
              side="right"
              align="start"
              alignOffset={RAIL_CARD_INSET}
              sideOffset={10}
              collisionPadding={12}
              aria-label="Choose a vector brush"
              className={cn(BRUSH_PANEL, "w-72 p-3")}
            >
              <VectorBrushLibrary
                library={vectorBrushLibrary}
                store={vectorBrushStore}
                current={snapshot.vectorBrush}
                select={(brush) => {
                  void engine.dispatch({
                    type: "setVectorBrush",
                    brush,
                  })
                }}
                apply={(brush) => {
                  void engine.dispatch({
                    type: "applyVectorBrush",
                    brush,
                  })
                }}
                canApply={snapshot.vectorSelection.length > 0}
                makeArt={(kind) =>
                  kind === "scatter"
                    ? engine.scatterBrushFromSelection()
                    : engine.patternBrushFromSelection()
                }
                close={() => setOpen("vectorBrushes", false)}
              />
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
      ) : snapshot.tool === "eraser" ? (
        <PopoverPrimitive.Root
          modal
          open={open.erasers}
          onOpenChange={(next) => setOpen("erasers", next)}
        >
          <PopoverPrimitive.Trigger asChild>
            <IconButton
              variant="ghost"
              size="sm"
              label={`Choose eraser: ${snapshot.eraser.name}`}
              side="right"
              className="size-8 rounded-lg p-0"
            >
              <span className="flex items-center gap-2">
                <EraserToolIcon
                  kind={
                    snapshot.eraser.id === "eraser:pressure"
                      ? "pressure"
                      : "solid"
                  }
                />
              </span>
            </IconButton>
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content
              onCloseAutoFocus={returnFocusForKeysOnly}
              side="right"
              align="end"
              sideOffset={10}
              collisionPadding={12}
              aria-label="Choose an eraser"
              className="scroll-rounded z-50 max-h-[var(--radix-popover-content-available-height)] w-72 overflow-y-auto rounded-xl border bg-background p-3 shadow-xl"
            >
              <h2 className="mb-2 text-sm font-medium">Erasers</h2>
              {(["solid", "pressure"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={snapshot.eraser.id === `eraser:${kind}`}
                  className="mb-1 flex w-full items-center gap-3 rounded-lg border border-transparent p-3 text-left hover:bg-muted aria-pressed:border-primary aria-pressed:bg-accent dark:aria-pressed:bg-primary/10"
                  onClick={() => {
                    void engine.dispatch({
                      type: "setEraser",
                      kind,
                    })
                    setOpen("erasers", false)
                  }}
                >
                  <EraserToolIcon kind={kind} className="size-5" />
                  <span>
                    <span className="block text-xs font-medium">
                      {kind === "solid" ? "Solid eraser" : "Pressure eraser"}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {kind === "solid"
                        ? "Hard edge · constant size at any pressure"
                        : "Hard edge · press harder for a wider erase"}
                    </span>
                  </span>
                </button>
              ))}
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
      ) : (
        <PopoverPrimitive.Root
          modal
          open={open.brushLibrary}
          onOpenChange={(next) => setOpen("brushLibrary", next)}
        >
          <PopoverPrimitive.Trigger asChild>
            <IconButton
              variant="ghost"
              size="sm"
              label={`Choose brush: ${snapshot.brush.name}`}
              side="right"
              className="relative size-8 rounded-lg p-0"
            >
              {/* The corner mark says this opens a choice of brushes; without
                  it the button reads as the brush tool itself. */}
              <BrushIcon id={snapshot.brush.id} className="shrink-0" />
              <MenuNotch />
            </IconButton>
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content
              onCloseAutoFocus={returnFocusForKeysOnly}
              side="right"
              align="start"
              alignOffset={RAIL_CARD_INSET}
              sideOffset={10}
              collisionPadding={12}
              aria-label="Choose a brush"
              className={cn(
                BRUSH_PANEL,
                "w-80 max-w-[calc(100vw-24px)] outline-none"
              )}
            >
              <BrushLibrary
                library={library}
                store={brushStore}
                brush={snapshot.brush}
                edited={isBrushEdited(savedBrush, snapshot.brush)}
                onSelect={(next, keepOpen) => {
                  void engine.dispatch(brushCommand(next))
                  onSavedBrush(next)
                  if (!keepOpen) setOpen("brushLibrary", false)
                }}
                onClose={() => setOpen("brushLibrary", false)}
                onImport={(files, options) =>
                  studioImport(files, {
                    ...options,
                    store: brushStore,
                    shipped: KRITA_TEXTURES,
                    register: (id, texture) =>
                      engine.dispatch({
                        type: "registerTexture",
                        id,
                        texture,
                      }),
                  })
                }
              />
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
      )}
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
      {/* Size and opacity are the two a hand reaches for mid-piece, so they
          stay on the canvas: the editor is for shaping a brush, not for the
          adjustment made between one stroke and the next. */}
      {/* One size for whatever is in the hand: a brush's tip, or the width a
          vector tool outlines with — the same width the shape options set, so
          the two are one control, not two. */}
      <QuickSetting
        label={vectorWidth ? "Width" : "Size"}
        value={
          vectorWidth
            ? `${shapeOptions.strokeWidth} px`
            : `${(tipRadius * 2).toFixed(1)} px`
        }
        readout={`${Math.round(sizeRadius * 2)}`}
        icon={
          // The dot grows with the brush, up to the icon's own size.
          <CircleIcon
            weight="fill"
            style={{
              transform: `scale(${Math.min(1, 0.45 + sizeRadius / 40)})`,
            }}
          />
        }
      >
        {vectorWidth ? (
          <SliderSetting
            label="Outline width"
            value={shapeOptions.strokeWidth}
            min={1}
            max={64}
            step={1}
            unit="px"
            disabled={!shapeOptions.stroke}
            onChange={(strokeWidth) =>
              void engine
                .dispatch({ type: "setShapeStyle", strokeWidth })
                .catch(() => {})
            }
          />
        ) : (
          <SliderSetting
            label="Size"
            value={tipRadius}
            min={0.5}
            max={200}
            step={0.5}
            scale={2}
            decimals={1}
            unit="px"
            onChange={setTipRadius}
          />
        )}
      </QuickSetting>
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
      <PopoverPrimitive.Root
        modal
        open={open.penSettings}
        onOpenChange={(next) => setOpen("penSettings", next)}
      >
        <PopoverPrimitive.Trigger asChild>
          <IconButton
            variant="ghost"
            size="sm"
            label="Pen settings"
            side="right"
            className="size-8 rounded-lg p-0"
          >
            <ChartLineUpIcon />
          </IconButton>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            onCloseAutoFocus={returnFocusForKeysOnly}
            side="right"
            align="start"
            sideOffset={10}
            collisionPadding={12}
            aria-label="Pen settings"
            title="Pen settings"
            className="z-50 flex flex-col gap-3 rounded-xl border bg-background p-3 shadow-xl outline-none"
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
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  )
}
