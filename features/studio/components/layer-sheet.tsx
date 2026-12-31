"use client"

import {
  CaretRightIcon,
  CopyIcon,
  FolderSimpleIcon,
  ImageIcon,
  MaskHappyIcon,
  PenNibIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import {
  Fragment,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  type BlendMode,
  blendModes,
  type Engine,
  type EngineSnapshot,
  type LayerSummary,
} from "@/engine"
import { slides } from "@/lib/motion"
import { cn } from "@/lib/utils"

import { BLEND_GROUPS } from "../lib/blend-groups"
import { type LayerDrop, ROW_HEIGHT } from "../lib/layer-drop"
import { findSummary, layerRows } from "../lib/layer-tree"
import type { RunCommand } from "../lib/studio-commands"
import { useLayerDrag } from "../lib/use-layer-drag"
import { IconButton } from "./icon-button"
import { LayerRow, LiftedRow, type RowStep } from "./layer-row"
import { SliderSetting } from "./slider-setting"

export type LayerSheetProps = {
  engine: Engine
  snapshot: EngineSnapshot
  /** The group in hand, in place of the layer the strokes go to. */
  selectedGroup: LayerSummary | undefined
  /** Takes a group in hand, or with `null` puts it down. */
  onSelectGroup(id: string | null): void
  /** The groups whose layers are put away. */
  closedGroups: ReadonlySet<string>
  onToggleGroup(id: string): void
  onCollapse(): void
  collapseRef: Ref<HTMLButtonElement>
  /** The right edge's pin, which the sheet stands in for while it is open. */
  pin: ReactNode
  onPlaceImage(file: File): void
  /** Whether a command would do anything to a layer. */
  canRun(id: string, layerId?: string): boolean
  runCommand: RunCommand
}

/**
 * Every layer of the piece, topmost first, and what can be done with them (app
 * redesign code 26). A long list scrolls; what is under it stays put.
 */
export function LayerSheet({
  engine,
  snapshot,
  selectedGroup,
  onSelectGroup,
  closedGroups,
  onToggleGroup,
  onCollapse,
  collapseRef,
  pin,
  onPlaceImage,
  canRun,
  runCommand,
}: LayerSheetProps) {
  const { activeLayerId, layers, maskedGroupId, paintingMask } = snapshot
  const rows = layerRows(layers, closedGroups)
  const selectedId = selectedGroup?.id ?? activeLayerId
  const selected = selectedGroup ?? findSummary(layers, activeLayerId)
  const masked = paintingMask ? (maskedGroupId ?? activeLayerId) : null
  const { list, drag, onPointerDown } = useLayerDrag(
    rows,
    (id, { index, parentId }) =>
      void engine.dispatch({ type: "moveLayer", id, index, parentId }),
    (id) => closedGroups.has(id) && onToggleGroup(id)
  )
  const lifted = drag && rows.find((row) => row.layer.id === drag.id)

  /** Where the focus last was, while `active` was the active layer. */
  const [reached, setReached] = useState({ id: "", active: "" })
  // Tab comes to the active row, or back to the one it left. Either can have
  // gone since, or be in a group that is closed.
  const tabStop = (
    rows.find(
      ({ layer }) => layer.id === reached.id && reached.active === activeLayerId
    ) ??
    rows.find(({ layer }) => layer.id === selectedId) ??
    rows[0]
  )?.layer.id
  const stepFrom = (at: number, to: RowStep) => {
    const next = {
      up: at - 1,
      down: at + 1,
      group: rows.findIndex(({ layer }) => layer.id === rows[at].parentId),
    }[to]
    const stop =
      list.current?.querySelectorAll<HTMLElement>("[data-row-stop]")[next]
    stop?.focus({ preventScroll: true })
    // The whole of the row, and not only the caret a group is focused by.
    stop?.closest("[data-layer-row]")?.scrollIntoView({ block: "nearest" })
  }

  // A sheet that has gone cannot leave a layer picked out behind it.
  useEffect(
    () => () => void engine.dispatch({ type: "highlightLayer", id: null }),
    [engine]
  )

  return (
    <section
      aria-label="Layers"
      className={cn("flex min-h-0 flex-1 flex-col", drag && "cursor-grabbing")}
    >
      <header className="flex h-14 shrink-0 items-center gap-1 pt-4 pr-3 pb-3 pl-4">
        <h2 className="flex-1 text-body leading-[18px] font-medium">Layers</h2>
        {pin}
        <IconButton
          ref={collapseRef}
          label="Collapse layers"
          size="icon-sm"
          aria-expanded
          onClick={onCollapse}
          // Open is what the sheet is, and not a state to light the caret for.
          className="aria-expanded:not-hover:bg-transparent"
        >
          <CaretRightIcon className="size-5" />
        </IconButton>
      </header>

      <div className="relative min-h-0 flex-1">
        {/*
          Pointing at a row picks its layer out on the canvas, everything else
          dimmed; leaving the list, rather than each row, puts it back, so
          moving from row to row does not flash the whole stack between them.
        */}
        <div
          ref={list}
          role="treegrid"
          aria-label="Layers"
          data-testid="layer-list"
          className="scroll-rounded h-full overflow-y-auto overscroll-contain [--scroll-inset:0.25rem] [overflow-anchor:none]"
          onPointerLeave={(event) => {
            if (event.pointerType !== "touch")
              void engine.dispatch({ type: "highlightLayer", id: null })
          }}
        >
          <div
            ref={slides}
            role="rowgroup"
            className="relative isolate transition-none duration-glide ease-appear"
          >
            {rows.map((row, at) => (
              <LayerRow
                key={row.layer.id}
                engine={engine}
                row={row}
                open={!closedGroups.has(row.layer.id)}
                selected={row.layer.id === selectedId}
                active={row.layer.id === activeLayerId}
                paintingHere={
                  !!selectedGroup &&
                  !paintingMask &&
                  row.layer.id === activeLayerId
                }
                onSelectGroup={onSelectGroup}
                paintingMask={row.layer.id === masked}
                dragging={row.layer.id === drag?.id}
                dropInside={row.layer.id === drag?.drop?.into}
                tabStop={row.layer.id === tabStop}
                onReached={() =>
                  setReached({ id: row.layer.id, active: activeLayerId })
                }
                onStep={(to) => stepFrom(at, to)}
                onToggleOpen={() => onToggleGroup(row.layer.id)}
                onPointerDown={(event) => onPointerDown(event, row.layer.id)}
                canRun={canRun}
                runCommand={runCommand}
              />
            ))}
            {drag?.drop && !drag.drop.into && <DropLine drop={drag.drop} />}
          </div>
        </div>
        {drag && lifted && (
          <LiftedRow
            engine={engine}
            row={lifted}
            open={!closedGroups.has(lifted.layer.id)}
            paintingMask={lifted.layer.id === masked}
            top={drag.top}
          />
        )}
      </div>

      {selected && <SelectedSettings engine={engine} layer={selected} />}

      <Footer
        engine={engine}
        activeLayerId={activeLayerId}
        selected={selected}
        onSelectGroup={onSelectGroup}
        paintingSelected={paintingMask && masked === selectedId}
        onPlaceImage={onPlaceImage}
        canRun={canRun}
        runCommand={runCommand}
      />
    </section>
  )
}

/** Where the lifted row lands, between two others. */
function DropLine({ drop }: { drop: LayerDrop }) {
  return (
    <div
      data-testid="layer-drop-line"
      className="pointer-events-none absolute right-2 h-0.5 -translate-y-px bg-vermilion"
      style={{ top: drop.line * ROW_HEIGHT, left: 11 + drop.depth * 16 }}
    >
      <span className="absolute top-1/2 -left-1 size-2 -translate-y-1/2 rounded-full border-2 border-vermilion bg-paper-raised" />
    </div>
  )
}

/** How the layer or group in hand lies over what is under it. */
function SelectedSettings({
  engine,
  layer,
}: {
  engine: Engine
  layer: LayerSummary
}) {
  const set = (settings: { blend: BlendMode } | { opacity: number }) =>
    void engine.dispatch({ type: "setLayer", id: layer.id, ...settings })
  return (
    <div className="flex shrink-0 flex-col gap-3.5 border-t border-hairline p-4">
      <Select
        value={layer.blend}
        onValueChange={(blend: BlendMode) => set({ blend })}
      >
        <SelectTrigger
          aria-label="Blend mode"
          className="w-full gap-1.5 rounded-md bg-transparent pr-2.5 pl-3 data-[size=default]:h-9 [&_svg]:size-5"
        >
          <span className="flex-1 text-left text-ink-2">Blend</span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          side="top"
          sideOffset={2}
          // As wide as drawn, a pixel past the field on each side.
          className="w-72 p-[5px] [&_[data-radix-select-viewport]]:min-w-0"
        >
          {BLEND_GROUPS.map((modes, index) => (
            <Fragment key={modes[0]}>
              {index > 0 && <SelectSeparator className="mx-0" />}
              {modes.map((mode) => (
                <SelectItem
                  key={mode}
                  value={mode}
                  // Its weight says which it is, so no tick does.
                  className="min-h-7 pr-2.5 data-[state=checked]:font-medium data-[state=checked]:not-focus:bg-ink/4 [&>span:first-child]:hidden"
                >
                  {blendModes[mode].label}
                </SelectItem>
              ))}
            </Fragment>
          ))}
        </SelectContent>
      </Select>
      {/* The label sits 2px higher than in the brush's card, as drawn. */}
      <div className="-mt-0.5">
        <SliderSetting
          label="Opacity"
          value={layer.opacity}
          min={0}
          max={1}
          step={0.01}
          scale={100}
          unit="%"
          onChange={(opacity) => set({ opacity })}
        />
      </div>
    </div>
  )
}

/**
 * What makes, copies and deletes layers. New ones go by the layer the strokes
 * go to; masking, copying and deleting by what is in hand, which may be a group.
 */
function Footer({
  engine,
  activeLayerId,
  selected,
  onSelectGroup,
  paintingSelected,
  onPlaceImage,
  canRun,
  runCommand,
}: Pick<
  LayerSheetProps,
  "canRun" | "engine" | "onPlaceImage" | "onSelectGroup" | "runCommand"
> &
  Pick<EngineSnapshot, "activeLayerId"> & {
    selected: LayerSummary | undefined
    /** The pen is on the mask of what is in hand. */
    paintingSelected: boolean
  }) {
  const imageInput = useRef<HTMLInputElement>(null)
  const id = selected?.id
  const kind = selected?.kind === "group" ? "group" : "layer"
  const maskOff = !paintingSelected && selected?.mask?.enabled === false
  const button = {
    size: "icon-lg",
    className: "not-aria-disabled:hover:bg-ink/8",
  } as const
  return (
    <footer className="flex shrink-0 justify-between border-t border-hairline px-2.5 py-2">
      <IconButton
        {...button}
        label="Add layer"
        command="layer.add"
        onClick={() => runCommand("layer.add")}
      >
        <PlusIcon />
      </IconButton>
      <IconButton
        {...button}
        label="Add vector layer"
        command="layer.addVector"
        onClick={() => runCommand("layer.addVector")}
      >
        <PenNibIcon className="size-5" />
      </IconButton>
      <IconButton
        {...button}
        label="Group active layer"
        command="layer.group"
        onClick={() => runCommand("layer.group")}
      >
        <FolderSimpleIcon className="size-5" />
      </IconButton>
      {/*
        The button is the control and the input is only how it reaches a file:
        the browser's picker cannot be opened any other way, but a bare file
        input would sit beside its neighbours looking like something else.
      */}
      <IconButton
        {...button}
        label="Place an image"
        onClick={() => imageInput.current?.click()}
      >
        <ImageIcon className="size-5" />
      </IconButton>
      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Cleared, so placing the same file twice in a row is a change the
          // input reports rather than silently swallows.
          event.target.value = ""
          if (file) onPlaceImage(file)
        }}
      />
      {/* A mask that is off can't be painted, so this turns it back on. */}
      <IconButton
        {...button}
        label={
          paintingSelected
            ? "Paint the layer"
            : maskOff
              ? "Enable mask"
              : "Add mask"
        }
        command={maskOff ? "layer.toggleMask" : "layer.mask"}
        aria-pressed={paintingSelected}
        onClick={() => {
          if (maskOff) return runCommand("layer.toggleMask", id)
          if (!paintingSelected) return runCommand("layer.mask", id)
          onSelectGroup(null)
          void engine.dispatch({ type: "selectLayer", id: activeLayerId })
        }}
        className={cn(button.className, paintingSelected && "bg-ink/8")}
      >
        <MaskHappyIcon className="size-5" />
      </IconButton>
      <IconButton
        {...button}
        label={`Duplicate ${kind}`}
        command="layer.duplicate"
        onClick={() => runCommand("layer.duplicate", id)}
      >
        <CopyIcon className="size-5" />
      </IconButton>
      <IconButton
        {...button}
        label={`Delete ${kind}`}
        command="layer.delete"
        disabled={!canRun("layer.delete", id)}
        reason={
          kind === "group"
            ? "Holds every layer · add another first"
            : "The only layer · add another first"
        }
        onClick={() => runCommand("layer.delete", id)}
      >
        <TrashIcon className="size-5" />
      </IconButton>
    </footer>
  )
}
