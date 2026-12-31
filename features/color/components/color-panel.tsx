"use client"

import { EyedropperIcon, PlusIcon } from "@phosphor-icons/react"
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { IconButton } from "@/components/ui/icon-button"
import { Kbd } from "@/components/ui/kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { PANEL } from "@/components/ui/styles"
import type { Engine, EngineSnapshot } from "@/engine"
import { useKeybindLabel } from "@/features/commands/hooks/use-keybinds"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import { studioCommands } from "@/features/studio/lib/studio-commands"
import { lastInputWasPointer } from "@/lib/input-modality"
import { leaves } from "@/lib/motion"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"

import { type Choice, choiceFromHex, hexFor } from "../lib/color-choice"
import {
  carryOut,
  type PaletteChange,
  type PaletteFailure,
  paletteFailure,
  supersedes,
  wordsOf,
} from "../lib/palette-change"
import { RECENT_SHOWN, useShape } from "../lib/palette-shape"
import type { PaletteRecord, PaletteStore } from "../lib/palette-store"
import { ColorWheel } from "./color-wheel"
import { DeletePaletteDialog } from "./delete-palette-dialog"
import { HexField } from "./hex-field"
import { LightnessSlider } from "./lightness-slider"
import { PaletteReport } from "./palette-report"
import { PalettePlace, PaletteSection } from "./palette-section"
import { Swatch, SwatchPlaces, SwatchRow } from "./swatch"

/** A change that did not go through, for as long as the picker says so. */
type Failed = Readonly<{
  change: PaletteChange
  failure: PaletteFailure
  /** What the card offered is being tried. */
  busy: boolean
  /** Which failure in a row this is, as the same one can come twice. */
  nth: number
}>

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
  const shape = useShape()
  // Only what was waited for fades in as it lands.
  const [waited] = useState(!state.loaded)
  const landing = waited && "animate-in duration-tooltip fade-in-0"
  const [failed, setFailed] = useState<Failed | null>(null)
  // A palette just created, so it opens with its name selected rather than
  // leaving the artist to find the rename affordance for it.
  const [naming, setNaming] = useState<string | null>(null)

  // Gone while a change is still on its way, the picker has nowhere to say
  // that it failed.
  const open = useRef(false)
  useLayoutEffect(() => {
    open.current = true
    return () => void (open.current = false)
  }, [])

  /**
   * Makes a change, and says so when it fails: a silent failure is how an
   * artist loses a scheme. `instead` is the failed one it makes good. Resolves
   * with whether it went through.
   */
  const attempt = async (change: PaletteChange, instead?: PaletteChange) => {
    try {
      const made = await carryOut(change, store)
      if (made) setNaming(made)
      setFailed(
        (now) =>
          now &&
          (now.change === instead || supersedes(change, now.change)
            ? null
            : now)
      )
      return true
    } catch (error) {
      const failure = paletteFailure(change, error)
      if (open.current)
        setFailed((now) => ({
          change,
          failure,
          busy: false,
          nth: (now?.nth ?? 0) + 1,
        }))
      else
        toast.error(`${wordsOf(failure.title)}. ${wordsOf(failure.happened)}`)
      return false
    }
  }
  /** What the card has to press: the change again, or a palette of its own. */
  const takeOffer = (failed: Failed) => {
    const { change, failure } = failed
    setFailed({ ...failed, busy: true })
    void attempt(
      failure.offer === "start" && change.kind === "add"
        ? { kind: "create", hex: change.hex }
        : change,
      change
    )
  }

  const [asking, setAsking] = useState(false)
  const [doomed, setDoomed] = useState<PaletteRecord | null>(null)
  const deleted = useRef(false)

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
  // A card dismissed, or a palette deleted, takes the focus with it.
  useEffect(() => {
    if (document.activeElement === document.body) card.current?.focus()
  }, [failed, state.palettes.length])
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
    <div
      ref={leaves}
      hidden={picking}
      data-takes-pointer
      className={cn(
        "absolute bottom-full left-1/2 mb-4 w-75 max-w-[calc(100vw-3rem)] -translate-x-1/2 slide-in-from-bottom-2 slide-out-to-bottom-1",
        PANEL
      )}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return
        // The eyedropper's to hear. Hidden, the card can still have the focus
        // for a frame.
        if (picking) return
        event.preventDefault()
        onClose()
      }}
    >
      <aside
        ref={card}
        tabIndex={-1}
        aria-label="Colour picker"
        aria-busy={!state.loaded}
        data-testid="colour-panel"
        className="scroll-rounded flex max-h-[calc(100dvh-6.875rem)] flex-col gap-4 overflow-y-auto rounded-xl raised p-4 outline-none"
      >
        <div className="flex shrink-0 items-center gap-2">
          <div
            data-testid="current-colour"
            data-colour={hex}
            aria-label={`Current colour ${hex}`}
            role="img"
            className="size-9 shrink-0 rounded-md border border-ink/12"
            style={{ backgroundColor: hex }}
          />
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
            // Tab comes to it before the hex, which it stands to the right of.
            className="order-last"
          >
            <EyedropperIcon />
          </IconButton>
          <HexField hex={hex} onChange={chooseHex} />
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
          {!state.loaded && shape.recent > 0 ? (
            <SwatchPlaces count={shape.recent} />
          ) : state.recent.length === 0 ? (
            <EmptyLine waiting={!state.loaded} className={cn(landing)}>
              Colours you paint with collect here.
            </EmptyLine>
          ) : (
            <SwatchRow
              aria-label="Recent colours"
              data-testid="recent-colours"
              className={cn(landing)}
              colors={state.recent.slice(0, RECENT_SHOWN)}
              swatch={(recent, _, tabIndex) => (
                <Swatch
                  key={recent}
                  hex={recent}
                  label={`Recent colour ${recent}`}
                  tabIndex={tabIndex}
                  onClick={() => chooseHex(recent)}
                />
              )}
            />
          )}
        </section>

        <div className="h-px shrink-0 bg-hairline" />

        <div className="flex h-7 shrink-0 items-center justify-between text-label">
          <h3 className="text-ink-2">Palettes</h3>
          <IconButton
            size="icon-sm"
            label="New palette"
            disabled={!state.loaded}
            onClick={() => void attempt({ kind: "create", hex })}
          >
            <PlusIcon className="size-6" />
          </IconButton>
        </div>
        {!state.loaded && shape.palettes.length > 0 ? (
          <div className={PALETTES}>
            {shape.palettes.map((colors, index) => (
              <PalettePlace key={index} colors={colors} />
            ))}
          </div>
        ) : state.palettes.length === 0 ? (
          <EmptyLine
            waiting={!state.loaded}
            className={cn("text-label leading-5", landing)}
          >
            No palettes yet. Start one from the colour you are on.
          </EmptyLine>
        ) : (
          <div data-testid="palettes" className={cn(PALETTES, landing)}>
            {state.palettes.map((palette) => (
              <PaletteSection
                key={palette.id}
                palette={palette}
                currentHex={hex}
                onPick={chooseHex}
                onChange={attempt}
                onDelete={() => {
                  deleted.current = false
                  setDoomed(palette)
                  setAsking(true)
                }}
                startNamed={palette.id === naming}
              />
            ))}
          </div>
        )}
      </aside>
      {failed && (
        <PaletteReport
          failure={failed.failure}
          nth={failed.nth}
          busy={failed.busy}
          onOffer={() => takeOffer(failed)}
          onDismiss={() => setFailed(null)}
        />
      )}
      <DeletePaletteDialog
        palette={doomed}
        open={asking}
        onOpenChange={setAsking}
        onConfirm={(palette) => {
          deleted.current = true
          void attempt({ kind: "delete", palette })
        }}
        onCloseAutoFocus={(event) => {
          // The menu it was asked from goes with the palette.
          if (!deleted.current) return
          event.preventDefault()
          card.current?.focus()
        }}
      />
    </div>
  )
}

// To the card's own edges, so the ring round a swatch is not cut off and the
// scrollbar stands at the side. Never less than one palette high: in a window
// too short for that, the card scrolls as well.
const PALETTES =
  "scroll-rounded -mx-4 -my-4 flex min-h-22 flex-col gap-4 overflow-y-auto p-4"

/**
 * How something with nothing in it fills. While it is still being read, a bar
 * stands in the line's place, and the line keeps its height.
 */
function EmptyLine({
  waiting,
  className,
  children,
}: {
  waiting: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("relative shrink-0 text-ink-2", className)}>
      {waiting && (
        <Skeleton className="absolute top-[0.5lh] h-2.5 w-36 -translate-y-1/2 rounded-[5px]" />
      )}
      <p className={waiting ? "invisible" : undefined}>{children}</p>
    </div>
  )
}
