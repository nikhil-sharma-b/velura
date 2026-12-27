"use client"

import { EyedropperIcon, PlusIcon } from "@phosphor-icons/react"
import { useEffect, useMemo, useRef, useState } from "react"

import { IconButton } from "@/components/ui/icon-button"
import { Kbd } from "@/components/ui/kbd"
import { DEFAULT_PALETTE_NAME } from "@/convex/lib/palette"
import type { Engine, EngineSnapshot } from "@/engine"
import { useKeybindLabel } from "@/features/commands/hooks/use-keybinds"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import { studioCommands } from "@/features/studio/lib/studio-commands"
import { lastInputWasPointer } from "@/lib/input-modality"

import { type Choice, choiceFromHex, hexFor } from "../lib/color-choice"
import type { PaletteStore } from "../lib/palette-store"
import { ColorWheel } from "./color-wheel"
import { HexField } from "./hex-field"
import { LightnessSlider } from "./lightness-slider"
import { PaletteSection } from "./palette-section"
import { Swatch, SwatchRow } from "./swatch"

/** The recent colours that fit in one row. More of them are kept than that. */
const RECENT_SHOWN = 8

/**
 * The colour picker (app redesign 05). It opens above the swatches on the
 * bottom edge and grows upward from there, so nothing on the edge moves. With
 * more palettes than there is room for, only their list scrolls.
 *
 * While the eyedropper is up it is out of the way, as the colour wanted may be
 * under it, and it is back once a colour is picked.
 */
export function ColorPanel({
  engine,
  snapshot,
  store,
  picking,
  onEyedropper,
  onClose,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<EngineSnapshot, "color">
  store: PaletteStore
  /** The next press on the canvas picks up its colour. */
  picking: boolean
  /** Takes up the eyedropper for one press. */
  onEyedropper(): void
  onClose(): void
}) {
  const state = store.usePaletteState()
  const [problem, setProblem] = useState<string | null>(null)
  // A palette just created, so it opens with its name selected rather than
  // leaving the artist to find the rename affordance for it.
  const [naming, setNaming] = useState<string | null>(null)

  /**
   * Runs a store change and says so when it fails. Saving a colour is a small
   * action, but a silent failure is how an artist loses a scheme: a full
   * palette or a dropped connection has to reach them as words.
   */
  const run = (work: Promise<unknown>) => {
    setProblem(null)
    void work.catch((error: unknown) =>
      setProblem(
        error instanceof Error
          ? error.message
          : "That change could not be saved."
      )
    )
  }

  const inHand = snapshot.color.hex
  const [choice, setChoice] = useState<Choice>(() => choiceFromHex(inHand))
  const hex = useMemo(() => hexFor(choice), [choice])
  // The engine owns the ink, and the eyedropper changes it without going
  // through this panel. When it does, the picker follows the canvas — adjusted
  // during render rather than in an effect, so no frame shows the old colour.
  // Only a colour the panel did not itself send counts, which is what
  // comparing against the last dispatched hex distinguishes.
  const [sentHex, setSentHex] = useState(inHand)
  if (inHand !== sentHex) {
    setSentHex(inHand)
    setChoice(choiceFromHex(inHand))
  }

  const choose = (next: Choice) => {
    const nextHex = hexFor(next)
    setChoice(next)
    setSentHex(nextHex)
    void engine.dispatch({ type: "setColor", hex: nextHex })
  }
  const chooseHex = (next: string) => {
    // A grey's hex has no hue, so choosing the colour already shown keeps the
    // hue the artist was on rather than one read back from the hex.
    if (next !== hex) choose(choiceFromHex(next))
  }

  // The card itself, not its first field, which would keep the canvas keys to
  // itself. From here Tab goes on into it.
  const card = useRef<HTMLElement>(null)
  useEffect(() => card.current?.focus(), [])
  // Hidden, it lost the focus to nothing. Put down by a key, the eyedropper
  // hands it back.
  const eyedropper = useRef<HTMLButtonElement>(null)
  const wasPicking = useRef(picking)
  useEffect(() => {
    if (
      wasPicking.current &&
      !picking &&
      !lastInputWasPointer() &&
      document.activeElement === document.body
    )
      eyedropper.current?.focus()
    wasPicking.current = picking
  }, [picking])

  // The eyedropper's key as the registry has it, spelled for the keyboard in
  // front of the artist (⌥ on a Mac, Alt elsewhere).
  const key = useKeybindLabel(
    useBoundRegistry(studioCommands),
    "tool.eyedropper"
  )

  return (
    <aside
      ref={card}
      tabIndex={-1}
      hidden={picking}
      aria-label="Colour picker"
      data-testid="colour-panel"
      data-takes-pointer
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return
        // The eyedropper's to hear. Hidden, the card can still have the focus
        // for a frame.
        if (picking) return
        event.preventDefault()
        onClose()
      }}
      className="scroll-rounded absolute bottom-full left-1/2 mb-4 flex max-h-[calc(100dvh-6.875rem)] w-75 max-w-[calc(100vw-3rem)] -translate-x-1/2 animate-in flex-col gap-4 overflow-y-auto rounded-xl raised p-4 duration-popover-in ease-appear fade-in-0 outline-none slide-in-from-bottom-2"
    >
      {problem && (
        <p role="alert" className="shrink-0 text-meta text-vermilion-ink">
          {problem}
        </p>
      )}

      <div className="flex shrink-0 items-center gap-2">
        <div
          data-testid="current-colour"
          data-colour={hex}
          aria-label={`Current colour ${hex}`}
          role="img"
          className="size-9 shrink-0 rounded-md border border-[#1e1c19]/12"
          style={{ backgroundColor: hex }}
        />
        <HexField hex={hex} onChange={chooseHex} />
        <IconButton
          ref={eyedropper}
          size="icon-lg"
          label="Eyedropper"
          shortcut={
            key && (
              <span className="flex items-center gap-1 in-data-[slot=tooltip-content]:text-ink-3">
                Hold <Kbd>{key}</Kbd>
              </span>
            )
          }
          // Clear of the card, whose edge it would sit across.
          sideOffset={24}
          onClick={onEyedropper}
        >
          <EyedropperIcon />
        </IconButton>
      </div>

      <ColorWheel
        choice={choice}
        hex={hex}
        onChange={(turn) => choose({ ...choice, ...turn })}
      />
      <LightnessSlider
        choice={choice}
        hex={hex}
        onChange={(lightness) => choose({ ...choice, lightness })}
      />

      <section className="flex shrink-0 flex-col gap-2 text-label leading-4">
        <h3 className="text-ink-2">Recent</h3>
        {state.recent.length === 0 ? (
          <p className="text-ink-2">Colours you paint with collect here.</p>
        ) : (
          <SwatchRow data-testid="recent-colours">
            {state.recent.slice(0, RECENT_SHOWN).map((recent) => (
              <Swatch
                key={recent}
                hex={recent}
                label={`Recent colour ${recent}`}
                onClick={() => chooseHex(recent)}
              />
            ))}
          </SwatchRow>
        )}
      </section>

      <div className="h-px shrink-0 bg-hairline" />

      <div className="flex h-7 shrink-0 items-center justify-between text-label">
        <h3 className="text-ink-2">Palettes</h3>
        <IconButton
          size="icon-sm"
          label="New palette"
          onClick={() => {
            setProblem(null)
            void store
              .create(DEFAULT_PALETTE_NAME, [hex])
              .then(setNaming, () =>
                setProblem("That palette could not be created.")
              )
          }}
        >
          <PlusIcon className="size-6" />
        </IconButton>
      </div>
      {state.palettes.length > 0 ? (
        // To the card's own edges, so the ring round a swatch is not cut off
        // and the scrollbar stands at the side. Never less than one palette
        // high: in a window too short for that, the card scrolls as well.
        <div
          data-testid="palettes"
          className="scroll-rounded -mx-4 -my-4 flex min-h-22 flex-col gap-4 overflow-y-auto p-4"
        >
          {state.palettes.map((palette) => (
            <PaletteSection
              key={palette.id}
              palette={palette}
              store={store}
              currentHex={hex}
              onPick={chooseHex}
              onRun={run}
              startNamed={palette.id === naming}
            />
          ))}
        </div>
      ) : (
        state.loaded && (
          <p className="shrink-0 text-label leading-5 text-ink-2">
            No palettes yet. Start one from the colour you are on.
          </p>
        )
      )}
    </aside>
  )
}
