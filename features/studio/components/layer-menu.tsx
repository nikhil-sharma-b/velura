"use client"

import { DotsThreeIcon } from "@phosphor-icons/react"
import { type ComponentProps, useRef } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FILTER_LABELS, filterRefusal, type LayerSummary } from "@/engine"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import { useKeybindLabel } from "@/features/commands/hooks/use-keybinds"
import { lastInputWasPointer } from "@/lib/input-modality"

import { type RunCommand, studioCommands } from "../lib/studio-commands"
import { IconButton } from "./icon-button"

/**
 * What can be done to one layer: a right-click on its row opens it, or the
 * keyboard's context key. The button it hangs from is for whoever has neither,
 * so it shows only on the selected row under a finger.
 */
export function LayerMenu({
  layer,
  selected,
  open,
  onOpenChange,
  onReturnFocus,
  onPaintMask,
  canRun,
  runCommand,
}: {
  layer: LayerSummary
  selected: boolean
  open: boolean
  onOpenChange(open: boolean): void
  /** A key has closed it: the focus goes back to the row. */
  onReturnFocus(): void
  /** Its mask is about to be painted. */
  onPaintMask(): void
  /** Whether a command would do anything to a layer. */
  canRun(id: string, layerId: string): boolean
  runCommand: RunCommand
}) {
  const transformKey = useKeybindLabel(
    useBoundRegistry(studioCommands),
    "layer.transform"
  )
  /** What opens a dialog waits for the menu to have given the focus back. */
  const next = useRef<(() => void) | null>(null)
  const refusal = filterRefusal(layer)
  const kind = layer.kind === "group" ? "group" : "layer"
  const photo = layer.kind === "raster" && layer.image

  const on = { canRun, layerId: layer.id, runCommand }
  const ask = (id: string) => {
    next.current = () => runCommand(id, layer.id)
  }

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <IconButton
          label="More"
          aria-label={`More for ${layer.name}`}
          size="icon-sm"
          tabIndex={-1}
          className={
            // Out of the pointer's way, and out of sight: no frame draws it.
            selected
              ? "pointer-events-none absolute top-3 right-20 opacity-0 pointer-coarse:pointer-events-auto pointer-coarse:opacity-100"
              : "pointer-events-none absolute top-3 right-20 opacity-0"
          }
        >
          <DotsThreeIcon className="size-5" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        // From the button to a pixel under the row, and out over the eye.
        alignOffset={-39}
        sideOffset={13}
        className="w-55"
        // The context key can ask twice, and the second time finds the menu.
        onContextMenu={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (!lastInputWasPointer()) onReturnFocus()
          next.current?.()
          next.current = null
        }}
      >
        <Item {...on} id="layer.duplicate">
          Duplicate {kind}
        </Item>
        <Item
          {...on}
          id="layer.toggleClip"
          role="menuitemcheckbox"
          aria-checked={layer.clip}
        >
          Clip to layer below
        </Item>
        {layer.mask ? (
          <>
            <Divider />
            {layer.mask.enabled ? (
              <Item
                {...on}
                id="layer.mask"
                onSelect={() => {
                  onPaintMask()
                  runCommand("layer.mask", layer.id)
                }}
              >
                Paint mask
              </Item>
            ) : (
              <DropdownMenuItem
                disabled
                reason="Mask is off"
                className="focus:bg-transparent"
              >
                Paint mask
              </DropdownMenuItem>
            )}
            <Item {...on} id="layer.toggleMask">
              {layer.mask.enabled ? "Disable" : "Enable"} mask
            </Item>
            <Item {...on} id="layer.removeMask">
              Remove mask
            </Item>
          </>
        ) : (
          <Item {...on} id="layer.mask">
            Add mask
          </Item>
        )}
        <Divider />
        <Item {...on} id="layer.transform" shortcut={transformKey}>
          Move, scale or rotate
        </Item>
        <Item {...on} id="layer.flipHorizontal">
          Flip horizontally
        </Item>
        <Item {...on} id="layer.flipVertical">
          Flip vertically
        </Item>
        <Divider />
        {refusal ? (
          <DropdownMenuItem
            disabled
            reason={<span className="text-meta">{refusal.reason}</span>}
            tip={
              <>
                {refusal.wrong}
                <span className="in-data-[slot=tooltip-content]:text-ink-3">
                  {refusal.todo}
                </span>
              </>
            }
            className="focus:bg-transparent"
          >
            Filters
          </DropdownMenuItem>
        ) : (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Filters</DropdownMenuSubTrigger>
            <DropdownMenuSubContent
              alignOffset={-5}
              sideOffset={9}
              className="w-50"
            >
              {Object.entries(FILTER_LABELS).map(([filter, label]) => (
                <DropdownMenuItem
                  key={filter}
                  onSelect={() => ask(`filter.${filter}`)}
                >
                  {label}…
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        <Divider />
        {photo ? (
          <Item {...on} id="layer.makePaintable">
            Paint on it (changes the photo)
          </Item>
        ) : (
          <Item
            {...on}
            id="layer.clear"
            disabled={isEmpty(layer)}
            onSelect={() => ask("layer.clear")}
          >
            Clear layer
          </Item>
        )}
        <Item
          {...on}
          id="layer.delete"
          variant="destructive"
          onSelect={() => ask("layer.delete")}
        >
          Delete {kind}
        </Item>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Nothing is on it, so there is nothing to clear. */
const isEmpty = (layer: LayerSummary) =>
  (layer.kind === "raster" && layer.empty) ||
  (layer.kind === "vector" && layer.objects === 0)

/** An item that runs a command on the layer, dimmed where that can't be. */
function Item({
  id,
  layerId,
  canRun,
  runCommand,
  disabled = false,
  ...props
}: ComponentProps<typeof DropdownMenuItem> & {
  id: string
  layerId: string
} & Pick<ComponentProps<typeof LayerMenu>, "canRun" | "runCommand">) {
  return (
    <DropdownMenuItem
      disabled={disabled || !canRun(id, layerId)}
      onSelect={() => runCommand(id, layerId)}
      {...props}
    />
  )
}

/** Drawn from side to side of the items, with no room around it. */
const Divider = () => <DropdownMenuSeparator className="mx-0 my-0" />
