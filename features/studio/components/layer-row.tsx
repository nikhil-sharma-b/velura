"use client"

import {
  ArrowElbowDownRightIcon,
  CaretDownIcon,
  CaretRightIcon,
  EyeIcon,
  EyeSlashIcon,
  LockIcon,
  LockOpenIcon,
} from "@phosphor-icons/react"
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useRef,
  useState,
} from "react"

import { blendModes, type Engine, type LayerSummary } from "@/engine"
import { lastInputWasPointer } from "@/lib/input-modality"
import { cn } from "@/lib/utils"

import { type LayerRow as Row, leafCount } from "../lib/layer-tree"
import type { RunCommand } from "../lib/studio-commands"
import { HOLD_MS } from "../lib/use-layer-drag"
import { IconButton } from "./icon-button"
import { LayerMenu } from "./layer-menu"
import { LayerThumbnail } from "./layer-thumbnail"

/**
 * What is said of a layer under its name. A group says what it holds, until it
 * is laid over what is under it some other way.
 */
function metaOf(layer: LayerSummary): string {
  const opacity = Math.round(layer.opacity * 100)
  const lies = `${blendModes[layer.blend].label} · ${opacity}%`
  if (layer.kind === "group") {
    if (layer.blend !== "normal" || opacity !== 100) return lies
    const layers = leafCount(layer.children)
    return `Group · ${layers} ${layers === 1 ? "layer" : "layers"}`
  }
  const kind = isPhoto(layer)
    ? "Photo · "
    : layer.kind === "vector"
      ? "Vector · "
      : ""
  return `${kind}${lies}`
}

const isPhoto = (layer: LayerSummary) =>
  layer.kind === "raster" && !!layer.image

const ROW = "flex h-13 items-center gap-2 pr-2 pl-3"

/** The row's picture, or pictures: a mask has its own beside its layer's. */
function Thumbnails({
  engine,
  row: { layer, hiddenBy },
  paintingMask,
  paintingHere = false,
}: {
  engine: Engine
  row: Row
  paintingMask: boolean
  paintingHere?: boolean
}) {
  return (
    <>
      <LayerThumbnail
        engine={engine}
        id={layer.id}
        label={layer.name}
        folder={layer.kind === "group"}
        badge={
          layer.kind === "vector"
            ? "vector"
            : isPhoto(layer)
              ? "photo"
              : undefined
        }
        hiddenBy={hiddenBy}
        here={paintingHere}
      />
      {layer.mask && (
        <span data-mask className="flex">
          <LayerThumbnail
            engine={engine}
            id={layer.mask.id}
            label={`${layer.name} mask`}
            hiddenBy={hiddenBy}
            off={!layer.mask.enabled}
            painting={paintingMask}
          />
        </span>
      )}
    </>
  )
}

/** The indent, and the column a caret or a clipped layer's arrow stands in. */
function Lead({ row, children }: { row: Row; children?: ReactNode }) {
  return (
    <>
      <span className="shrink-0" style={{ width: row.depth * 16 }} />
      <span className="grid size-4 shrink-0 place-items-center">
        {children ||
          (row.layer.clip && (
            <ArrowElbowDownRightIcon
              role="img"
              aria-label="Clipped to the layer below"
              className="-m-0.5 size-5"
            />
          ))}
      </span>
    </>
  )
}

/** Which way the arrows go from a row. */
export type RowStep = "up" | "down" | "group"

/**
 * One layer in the sheet. The row is the button that takes it in hand, with
 * its own controls on top. A layer in hand takes the strokes; a group takes
 * none, and only the blend and opacity under the list go by it (40a).
 *
 * For the keyboard that button stands for the row: Tab comes to one row of the
 * list, then to its lock and eye, and the keys below do the rest from any of
 * them (22a).
 */
export function LayerRow({
  engine,
  row,
  open,
  selected,
  active,
  paintingHere,
  paintingMask,
  dragging,
  dropInside,
  tabStop,
  onReached,
  onStep,
  onSelectGroup,
  onToggleOpen,
  onPointerDown,
  canRun,
  runCommand,
}: {
  engine: Engine
  row: Row
  /** A group's layers are showing. */
  open: boolean
  /** It is what the sheet has in hand. */
  selected: boolean
  /** It is the engine's active layer: the strokes go to it, or to a mask. */
  active: boolean
  /** A group is in hand, and the strokes still go to this layer. */
  paintingHere: boolean
  /** The pen is on this layer's mask. */
  paintingMask: boolean
  /** It has been lifted, and this is the slot it left. */
  dragging: boolean
  /** What is being dragged would land in this group. */
  dropInside: boolean
  /** The one row of the list that Tab comes to. */
  tabStop: boolean
  /** The focus is on the row, or on something in it. */
  onReached(): void
  onStep(to: RowStep): void
  /** Takes a group in hand, or with `null` puts it down. */
  onSelectGroup(id: string | null): void
  onToggleOpen(): void
  onPointerDown(event: ReactPointerEvent<HTMLElement>): void
  canRun(id: string, layerId: string): boolean
  runCommand: RunCommand
}) {
  const { layer, hiddenBy } = row
  const { name } = layer
  const group = layer.kind === "group"
  const locked = !group && layer.locked
  const [renaming, setRenaming] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  /**
   * A key brought the focus here, not a press. A row that was only pressed
   * leaves the arrows to the canvas, which they pan.
   */
  const [keyed, setKeyed] = useState(false)
  const stop = useRef<HTMLButtonElement>(null)
  const tabIndex = tabStop ? 0 : -1
  /** The pointer is on the layer it asks about; the keyboard is told which. */
  const called = keyed ? name : group ? "group" : "layer"

  const highlight = (id: string | null) =>
    void engine.dispatch({ type: "highlightLayer", id })
  // A finger has no hover, so a touch picks the layer out by holding still on
  // its row; lifting puts the canvas back.
  const press = useRef<number | undefined>(undefined)
  const release = () => {
    if (press.current === undefined) return
    window.clearTimeout(press.current)
    press.current = undefined
    highlight(null)
  }
  const touched = useRef(false)

  /** What a key does to the row, if anything. */
  const onKey = (event: KeyboardEvent): (() => void) | undefined => {
    const { key, shiftKey } = event
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (key === "ContextMenu" || (key === "F10" && shiftKey))
      return () => setMenuOpen(true)
    if (shiftKey) return
    if (key === "F2") return () => setRenaming(true)
    if (!keyed) return
    if (key === "ArrowUp") return () => onStep("up")
    if (key === "ArrowDown") return () => onStep("down")
    if (key === "ArrowLeft")
      return group && open ? onToggleOpen : () => onStep("group")
    // Taken where there is nothing to open too, or it would pan the canvas.
    if (key === "ArrowRight")
      return () => {
        if (group && !open) onToggleOpen()
      }
  }

  return (
    <div
      role="row"
      aria-level={row.depth + 1}
      aria-selected={selected}
      aria-expanded={group ? open : undefined}
      data-layer-row
      data-testid={`layer-row-${name}`}
      data-active={active || undefined}
      data-hidden={!!hiddenBy || undefined}
      data-dragging={dragging || undefined}
      data-drop-inside={dropInside || undefined}
      onFocus={(event) => {
        // What opens from the row is not on it, though React says so.
        if (!event.currentTarget.contains(event.target)) return
        setKeyed(!lastInputWasPointer())
        onReached()
      }}
      onKeyDown={(event) => {
        const on = event.target as Element
        if (!event.currentTarget.contains(on) || on.closest("input")) return
        const act = onKey(event)
        if (!act) return
        event.preventDefault()
        act()
      }}
      onClick={(event) => {
        const on = event.target as Element
        if (!event.currentTarget.contains(on)) return
        if (on.closest("button:not([data-select]), input")) return
        onSelectGroup(group ? layer.id : null)
        // A mask that is off can't be painted; its picture is then the row's.
        if (on.closest("[data-mask]") && layer.mask?.enabled)
          runCommand("layer.mask", layer.id)
        else if (!group)
          void engine.dispatch({ type: "selectLayer", id: layer.id })
      }}
      onContextMenu={(event) => {
        if (!event.currentTarget.contains(event.target as Node)) return
        if ((event.target as Element).closest("input")) return
        event.preventDefault()
        // A finger that rests on a row is about to drag it.
        if (!touched.current) setMenuOpen(true)
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch" && !event.buttons) highlight(layer.id)
      }}
      onPointerDown={(event) => {
        const on = event.target as Element
        if (!event.currentTarget.contains(on)) return
        touched.current = event.pointerType === "touch"
        setKeyed(false)
        if (on.closest("button:not([data-select]), input")) return
        if (touched.current)
          press.current = window.setTimeout(() => highlight(layer.id), HOLD_MS)
        onPointerDown(event)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      className={cn(
        // Opaque, as rows pass over each other on their way (lib/motion.ts).
        "group/row relative bg-paper-raised select-none [-webkit-touch-callout:none]",
        ROW,
        selected && "bg-[color-mix(in_srgb,var(--ink)_6%,var(--paper-raised))]",
        dragging && "opacity-35"
      )}
    >
      <div role="gridcell" className="contents">
        <button
          ref={stop}
          type="button"
          data-row-stop
          data-select
          tabIndex={tabIndex}
          aria-label={`${selected ? "Selected" : "Select"} ${name}`}
          className="focus-ring-inset absolute! inset-0 cursor-default"
        />
        {dropInside && (
          <span className="pointer-events-none absolute inset-1 rounded-md border border-vermilion bg-vermilion/10" />
        )}
        {menuOpen && (
          <span className="pointer-events-none absolute inset-0.5 rounded-md border border-ink-2" />
        )}
        <Lead row={row}>
          {group && (
            <button
              type="button"
              // → and ← do this from the row, so Tab passes it by.
              tabIndex={-1}
              aria-label={`${open ? "Close" : "Open"} ${name}`}
              aria-expanded={open}
              onClick={onToggleOpen}
              className="relative grid size-4 place-items-center rounded-xs after:absolute after:-inset-x-1.5 after:-inset-y-3"
            >
              {open ? (
                <CaretDownIcon className="-m-0.5 size-5" />
              ) : (
                <CaretRightIcon className="-m-0.5 size-5" />
              )}
            </button>
          )}
        </Lead>
        <Thumbnails
          engine={engine}
          row={row}
          paintingMask={paintingMask}
          paintingHere={paintingHere}
        />
        {/*
          Room for the button a finger opens the menu with. "Painting mask"
          runs under it: it is never cut short, beside two pictures in a group.
        */}
        <div className="relative min-w-0 flex-1">
          <div
            className={cn(
              "flex flex-col gap-0.5",
              renaming &&
                "rounded-[4px] border border-ink bg-paper-raised px-1.5 py-0.5"
            )}
          >
            {renaming ? (
              <NameField
                name={name}
                // Leaving it is what ends it. A key that began it goes on from
                // the row.
                onLeave={(field) =>
                  keyed ? stop.current?.focus() : field.blur()
                }
                onDone={(typed) => {
                  setRenaming(false)
                  if (typed && typed !== name)
                    void engine.dispatch({
                      type: "setLayer",
                      id: layer.id,
                      name: typed,
                    })
                }}
              />
            ) : (
              <span
                onDoubleClick={() => setRenaming(true)}
                className={cn(
                  "truncate text-label leading-4 group-data-hidden/row:text-ink-3",
                  selected && "pointer-coarse:pr-9"
                )}
              >
                {name}
              </span>
            )}
            <span
              className={cn(
                "truncate text-meta leading-[15px]",
                dropInside || paintingMask || paintingHere
                  ? "text-vermilion-ink"
                  : "text-ink-2 group-data-hidden/row:text-ink-3",
                selected && !paintingMask && "pointer-coarse:pr-9"
              )}
            >
              {dropInside
                ? "Drop to move inside"
                : paintingMask
                  ? "Painting mask"
                  : paintingHere
                    ? "Painting here"
                    : metaOf(layer)}
            </span>
          </div>
        </div>
        <LayerMenu
          layer={layer}
          selected={selected}
          open={menuOpen}
          onOpenChange={setMenuOpen}
          onReturnFocus={() => stop.current?.focus()}
          // As a click on the mask's picture does.
          onPaintMask={() => onSelectGroup(group ? layer.id : null)}
          canRun={canRun}
          runCommand={runCommand}
        />
      </div>
      <div role="gridcell" className="contents">
        {group ? (
          <span className="size-7 shrink-0" />
        ) : (
          <IconButton
            label={`${locked ? "Unlock" : "Lock"} ${called}`}
            aria-label={`${locked ? "Unlock" : "Lock"} ${name}`}
            size="icon-sm"
            tabIndex={tabIndex}
            onClick={() => runCommand("layer.toggleLock", layer.id)}
            className={cn(
              !locked &&
                "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100",
              // Without a hover, the row in hand is the one that shows it.
              !locked && selected && "[@media(hover:none)]:opacity-100"
            )}
          >
            {locked ? (
              <LockIcon className="size-5" />
            ) : (
              <LockOpenIcon className="size-5" />
            )}
          </IconButton>
        )}
      </div>
      <div role="gridcell" className="contents">
        <IconButton
          label={`${layer.visible ? "Hide" : "Show"} ${called}`}
          aria-label={`${layer.visible ? "Hide" : "Show"} ${name}`}
          size="icon-sm"
          tabIndex={tabIndex}
          onClick={() => runCommand("layer.toggleVisible", layer.id)}
        >
          <VisibilityIcon visible={layer.visible} />
        </IconButton>
      </div>
    </div>
  )
}

const VisibilityIcon = ({ visible }: { visible: boolean }) =>
  visible ? <EyeIcon className="size-5" /> : <EyeSlashIcon className="size-5" />

/** The name, typed over in place. Enter and leaving keep it, Escape does not. */
function NameField({
  name,
  onLeave,
  onDone,
}: {
  name: string
  /** A key has ended it, and the focus is to go. */
  onLeave(field: HTMLInputElement): void
  onDone(typed: string | null): void
}) {
  const abandoned = useRef(false)
  return (
    <input
      autoFocus
      aria-label="Layer name"
      defaultValue={name}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={(event) =>
        onDone(abandoned.current ? null : event.currentTarget.value.trim())
      }
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== "Escape") return
        // Escape is for this first, and not for what else it would close.
        event.preventDefault()
        abandoned.current = event.key === "Escape"
        onLeave(event.currentTarget)
      }}
      className="h-4 w-full min-w-0 bg-transparent p-0 text-label leading-4 text-ink outline-none select-text"
    />
  )
}

/** The row in the hand, over the list. Nothing in it can be used. */
export function LiftedRow({
  engine,
  row,
  open,
  paintingMask,
  top,
}: {
  engine: Engine
  row: Row
  open: boolean
  paintingMask: boolean
  top: number
}) {
  const { layer } = row
  const Caret = open ? CaretDownIcon : CaretRightIcon
  return (
    <div
      aria-hidden
      data-testid="lifted-layer"
      style={{ top }}
      className={cn(
        "pointer-events-none absolute right-1.75 left-3.75 z-1 rounded-md border border-hairline bg-paper-raised shadow-[0_8px_20px_color-mix(in_srgb,#1e1c19_20%,transparent)] dark:shadow-[0_8px_20px_rgb(0_0_0/0.5)]",
        ROW
      )}
    >
      <Lead row={row}>
        {layer.kind === "group" && <Caret className="-m-0.5 size-5" />}
      </Lead>
      <Thumbnails engine={engine} row={row} paintingMask={paintingMask} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-label leading-4">{layer.name}</span>
        <span className="truncate text-meta leading-[15px] text-ink-2">
          {metaOf(layer)}
        </span>
      </span>
      <span className="grid size-7 shrink-0 place-items-center">
        {layer.kind !== "group" && layer.locked && (
          <LockIcon className="size-5" />
        )}
      </span>
      <span className="grid size-7 shrink-0 place-items-center">
        <VisibilityIcon visible={layer.visible} />
      </span>
    </div>
  )
}
