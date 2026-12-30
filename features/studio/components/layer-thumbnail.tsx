"use client"

import { ImageIcon, FolderSimpleIcon, PenNibIcon } from "@phosphor-icons/react"
import { useCallback, useState } from "react"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { Engine } from "@/engine"
import { cn } from "@/lib/utils"

import type { LayerRow } from "../lib/layer-tree"
import { ThumbnailCanvas } from "./thumbnail-canvas"

/** CSS pixels a side, inside the 1px border of a 36px tile. */
const THUMBNAIL_EDGE = 34
/** The preview shown beside a thumbnail pointed at: big enough to read. */
const PREVIEW_EDGE = 176

/** What a layer is, where its picture alone does not say. */
const BADGES = { vector: PenNibIcon, photo: ImageIcon }

/**
 * A live picture of one layer or mask, framed on its own work, with a larger
 * one beside it while pointed at. A group is a folder, and only its preview
 * shows what is in it.
 *
 * Empty and hidden are both states a reader must tell apart from work at a
 * glance, and neither is a picture: empty is a dashed outline with nothing in
 * it, hidden is the picture faded. Until the engine has drawn it, it is a plain
 * tile that the picture then fades into (22g). A mask that is off is fainter
 * still, with a line across it (40c).
 */
export function LayerThumbnail({
  engine,
  id,
  label,
  folder = false,
  badge,
  hiddenBy,
  painting = false,
  here = false,
  off = false,
}: {
  engine: Engine
  id: string
  label: string
  folder?: boolean
  badge?: keyof typeof BADGES
  hiddenBy: LayerRow["hiddenBy"]
  /** It is a mask, and the pen is painting it. */
  painting?: boolean
  /** A group is in hand, and the strokes still go to this layer. */
  here?: boolean
  /** It is a mask, and it is switched off. */
  off?: boolean
}) {
  const [state, setState] = useState<"loading" | "empty" | "shown">("loading")
  const onDrawn = useCallback(
    (drawn: { empty: boolean }) => setState(drawn.empty ? "empty" : "shown"),
    []
  )
  const empty = state === "empty"
  const loading = !folder && state === "loading"
  const Badge = badge && BADGES[badge]
  return (
    // Nothing in the preview can be used, so it closes the moment the pointer
    // leaves the thumbnail rather than waiting for it to cross the preview —
    // which, heading back to the canvas, it never does.
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild>
        <span
          data-testid={`thumbnail-${label}`}
          // Hidden wins; an empty hidden layer still draws its outline.
          data-state={
            hiddenBy ? "hidden" : off ? "off" : folder ? "shown" : state
          }
          data-hidden-by={hiddenBy || undefined}
          data-painting={painting || undefined}
          data-here={here || undefined}
          className={cn(
            "relative size-9 shrink-0 rounded-sm",
            painting && "ring-2 ring-vermilion"
          )}
        >
          <span
            className={cn(
              "grid size-full place-items-center overflow-hidden rounded-sm",
              folder && "bg-ink/5",
              !folder &&
                !empty &&
                "border transition-colors duration-tooltip ease-appear",
              loading ? "border-transparent bg-hairline" : "border-ink/12",
              off ? "opacity-35" : hiddenBy && "opacity-40"
            )}
          >
            {folder ? (
              <FolderSimpleIcon aria-hidden className="size-5" />
            ) : (
              <>
                <ThumbnailCanvas
                  engine={engine}
                  id={id}
                  edge={THUMBNAIL_EDGE}
                  onDrawn={onDrawn}
                  className={cn(
                    "rounded-[5px] transition-opacity duration-tooltip ease-appear",
                    loading && "opacity-0",
                    empty && "invisible"
                  )}
                />
                {empty && <EmptyOutline />}
              </>
            )}
          </span>
          {here && (
            <span className="pointer-events-none absolute inset-0 rounded-sm border-2 border-vermilion" />
          )}
          {off && (
            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full stroke-ink-2"
            >
              <line x1="4" y1="32" x2="32" y2="4" strokeWidth="1.5" />
            </svg>
          )}
          {Badge && (
            <span className="absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full border border-hairline bg-paper-raised text-ink-2">
              <Badge aria-hidden className="size-3" />
            </span>
          )}
        </span>
      </TooltipTrigger>
      <TooltipContent
        side="left"
        sideOffset={12}
        data-testid={`preview-${label}`}
        // Radix repeats tooltip content for screen readers unless given a
        // label, and a repeated canvas is a second thumbnail to draw.
        aria-label={`${label}${empty ? ", empty" : hiddenBy ? ", hidden" : off ? ", off" : ""}`}
        className="flex-col items-stretch gap-1.5 p-1.5"
      >
        {!empty && (
          <ThumbnailCanvas engine={engine} id={id} edge={PREVIEW_EDGE} />
        )}
        <span className="px-0.5">
          {label}
          {empty
            ? " — empty"
            : hiddenBy === "group"
              ? " — hidden with its group"
              : hiddenBy
                ? " — hidden"
                : off
                  ? " — off"
                  : ""}
        </span>
      </TooltipContent>
    </Tooltip>
  )
}

/** Drawn, as a dashed border's dashes are the browser's to size. */
function EmptyOutline() {
  return (
    <svg
      aria-hidden
      className="absolute inset-0 size-full fill-none stroke-ink-2"
    >
      <rect
        x="0.5"
        y="0.5"
        width="35"
        height="35"
        rx="5.5"
        strokeDasharray="3 3"
      />
    </svg>
  )
}
