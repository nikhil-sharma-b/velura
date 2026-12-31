"use client"

import {
  CaretDownIcon,
  CircleDashedIcon,
  IntersectSquareIcon,
  LassoIcon,
  MagicWandIcon,
  PolygonIcon,
  SelectionIcon,
  SquareIcon,
  SubtractSquareIcon,
  UniteSquareIcon,
} from "@phosphor-icons/react"
import { ToggleGroup } from "radix-ui"
import type { ReactNode } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Kbd } from "@/components/ui/kbd"
import { Popover } from "@/components/ui/popover"
import type {
  Engine,
  EngineSnapshot,
  SelectionGesture,
  SelectionMode,
  SelectionTool,
  WandSample,
} from "@/engine"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import {
  useKeybindLabel,
  usePlatform,
} from "@/features/commands/hooks/use-keybinds"
import { formatChord } from "@/features/commands/lib/chord"
import { glides } from "@/lib/motion"

import { type RunCommand, studioCommands } from "../lib/studio-commands"
import { SliderSetting } from "./slider-setting"
import {
  BarButton,
  BarDivider,
  BarEnd,
  BarField,
  BarTip,
  StudioBar,
  TipHint,
} from "./studio-bar"

/** Moving the outline is on its key and in the palette, so it has no button. */
const TOOLS: readonly {
  tool: SelectionTool
  label: string
  icon: ReactNode
}[] = [
  { tool: "rectSelect", label: "Rectangle selection", icon: <SelectionIcon /> },
  {
    tool: "ellipseSelect",
    label: "Ellipse selection",
    icon: <CircleDashedIcon />,
  },
  { tool: "lasso", label: "Lasso", icon: <LassoIcon className="size-6" /> },
  { tool: "polygonLasso", label: "Polygonal lasso", icon: <PolygonIcon /> },
  { tool: "magicWand", label: "Magic wand", icon: <MagicWandIcon /> },
]

/** What a new shape does to the selection, and the keys that say so instead. */
const MODES: readonly {
  mode: SelectionMode
  label: string
  keys?: string
  icon: ReactNode
}[] = [
  { mode: "replace", label: "Replace selection", icon: <SquareIcon /> },
  {
    mode: "add",
    label: "Add to selection",
    keys: "shift",
    icon: <UniteSquareIcon />,
  },
  {
    mode: "subtract",
    label: "Subtract from selection",
    keys: "alt",
    icon: <SubtractSquareIcon />,
  },
  {
    mode: "intersect",
    label: "Intersect with selection",
    keys: "shift+alt",
    icon: <IntersectSquareIcon />,
  },
]

const SAMPLES: Record<WandSample, string> = {
  layer: "Active layer",
  composite: "All layers",
}

/** What closes a lasso, said while one is being drawn. */
const CLOSES: Partial<Record<SelectionGesture["shape"], string>> = {
  lasso: "Let go to close",
  polygon: "Double-click closes",
}

/**
 * The selection tools, how the next shape meets the selection there is, and
 * what the tool in the hand has to set. The options change with the tool, past
 * the last button, so the buttons stay where they are.
 */
export function SelectionBar({
  engine,
  snapshot,
  mode,
  whyNoFeather,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<
    EngineSnapshot,
    "selection" | "selectionGesture" | "tool" | "wand"
  >
  /** What the next shape does, by the keys held or as picked here. */
  mode: SelectionMode
  /** What keeps the selection from being feathered, if anything does. */
  whyNoFeather: string | undefined
  runCommand: RunCommand
}) {
  const platform = usePlatform()
  const selectAll = useKeybindLabel(
    useBoundRegistry(studioCommands),
    "select.all"
  )
  const { selection, selectionGesture, tool, wand } = snapshot
  const closes = selectionGesture && CLOSES[selectionGesture.shape]

  return (
    <StudioBar
      aria-label="Selection"
      className={tool === "magicWand" ? undefined : "pr-3.5"}
    >
      <ToggleGroup.Root
        ref={glides}
        type="single"
        aria-label="Selection tools"
        value={tool}
        onValueChange={(next) => next && runCommand(`tool.${next}`)}
        className="flex gap-0.5"
      >
        {TOOLS.map(({ tool, label, icon }) => (
          <ToggleGroup.Item key={tool} value={tool} asChild>
            <BarButton label={label} command={`tool.${tool}`}>
              {icon}
            </BarButton>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <BarDivider />
      <ToggleGroup.Root
        ref={glides}
        type="single"
        aria-label="Selection mode"
        value={mode}
        onValueChange={(next) =>
          next &&
          void engine.dispatch({
            type: "setSelectionMode",
            mode: next as SelectionMode,
          })
        }
        className="flex gap-0.5"
      >
        {MODES.map(({ mode, label, keys, icon }) => (
          <ToggleGroup.Item key={mode} value={mode} asChild>
            <BarButton
              label={label}
              shortcut={
                keys && (
                  <TipHint>
                    Hold <Kbd>{formatChord(keys, platform)}</Kbd>
                  </TipHint>
                )
              }
            >
              {icon}
            </BarButton>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <BarDivider />
      {tool === "magicWand" ? (
        <>
          <Popover.Root modal>
            <Popover.Trigger asChild>
              {/* Wide enough for 255, so Sample stays put as it is dragged. */}
              <BarField
                label="Tolerance"
                value={wand.tolerance}
                className="w-26.5"
              />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                side="bottom"
                align="start"
                sideOffset={13}
                aria-label="Tolerance"
                className="w-60"
              >
                <SliderSetting
                  label="Tolerance"
                  value={wand.tolerance}
                  min={0}
                  max={255}
                  step={1}
                  onChange={(tolerance) =>
                    void engine.dispatch({ type: "setWandOptions", tolerance })
                  }
                />
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <BarField
                label="Sample"
                value={SAMPLES[wand.sample]}
                className="flex-1 pl-1.25"
              >
                <CaretDownIcon className="ml-auto size-5 text-ink" />
              </BarField>
            </DropdownMenuTrigger>
            <DropdownMenuContent sideOffset={13}>
              <DropdownMenuRadioGroup
                value={wand.sample}
                onValueChange={(sample) =>
                  void engine.dispatch({
                    type: "setWandOptions",
                    sample: sample as WandSample,
                  })
                }
              >
                {Object.entries(SAMPLES).map(([sample, label]) => (
                  <DropdownMenuRadioItem key={sample} value={sample}>
                    {label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      ) : (
        <>
          <BarField
            label="Feather"
            value={`${selection?.feather ?? 0} px`}
            tip={
              <>
                Feather selection
                {whyNoFeather && <TipHint>{whyNoFeather}</TipHint>}
              </>
            }
            disabled={!!whyNoFeather}
            onClick={() => runCommand("select.feather")}
          />
          <BarEnd>
            <BarTip
              keys={
                selection
                  ? [
                      [formatChord("shift", platform), "Add"],
                      [formatChord("alt", platform), "Subtract"],
                    ]
                  : [[selectAll, "Select all"]]
              }
            >
              {closes}
            </BarTip>
          </BarEnd>
        </>
      )}
    </StudioBar>
  )
}
