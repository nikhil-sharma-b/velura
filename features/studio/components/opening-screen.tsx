"use client"

import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ArrowsClockwiseIcon,
  ExportIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { canvasTheme, DOCUMENT_PAPER } from "../lib/canvas-theme"
import { pinEdge, usePinnedEdges } from "../lib/studio-edges"
import { DeviceOnly } from "./device-only"
import { IconButton } from "./icon-button"
import { LoadingSlot } from "./loading-slot"
import { StateMessage } from "./state-message"
import { EdgePin, EdgeVeil } from "./studio-edge"

const SHOWN = {
  shown: { left: false, top: true, right: false, bottom: false },
  cut: true,
} as const

/** The redo of a painting not yet open is drawn fainter still than its undo. */
export const FAINT_REDO = "[&_svg]:opacity-35"

/**
 * A painting being opened (app redesign 15): its paper and title at once, and
 * over them a blurred picture of it, where one was saved, until what can be
 * seen is drawn. `failed` says it could not be opened, on the page's own
 * colours, as there is then no painting to follow.
 */
export function OpeningScreen({
  name,
  preview,
  size,
  libraryHref,
  synced,
  failed,
}: {
  /** Undefined until it is known. */
  name?: string
  /** A small picture of the whole painting, from the last time it was saved. */
  preview?: string | null
  /** The painting's, if it has one before it is open; otherwise the window's. */
  size?: { width: number; height: number }
  /** Where the documents are; a studio with no library has none. */
  libraryHref?: string
  /** It syncs to an account, so it has a slot that says how that goes. */
  synced: boolean
  failed?: { body: string; onRetry(): void }
}) {
  const pinned = usePinnedEdges()
  const edges = {
    pinned: {
      left: pinned.includes("left"),
      top: pinned.includes("top"),
      right: pinned.includes("right"),
      bottom: pinned.includes("bottom"),
    },
    togglePin: (edge: "top") => pinEdge(edge, !pinned.includes(edge)),
  }
  // The painting is fitted whole in the window as it opens, with the engine's
  // margin round it (`FIT_MARGIN`): a box that much in, and its own shape.
  const sheet = "pointer-events-none absolute inset-[2%] size-[96%]"
  return (
    <div
      data-testid="opening-screen"
      className={cn(
        "absolute inset-0 overflow-hidden",
        failed ? "bg-paper" : "bg-canvas-matting"
      )}
    >
      <div
        data-paper={failed ? undefined : canvasTheme(DOCUMENT_PAPER)}
        className="absolute inset-0"
      >
        {!failed && size && (
          <svg
            aria-hidden
            viewBox={`0 0 ${size.width} ${size.height}`}
            className={sheet}
          >
            <rect {...size} className="fill-paper" />
          </svg>
        )}
        {!failed &&
          preview && (
            // A blob or a signed address, which next/image cannot take.
            // oxlint-disable-next-line next/no-img-element
            <img
              src={preview}
              alt=""
              data-testid="opening-preview"
              className={cn(sheet, "object-contain blur-[12px]")}
            />
          )}
        <div aria-hidden>
          <EdgeVeil edge="top" edges={SHOWN} />
        </div>

        <div className="absolute top-5.5 left-5.5 flex h-9 max-w-[calc(100%-13rem)] items-center">
          {libraryHref ? (
            <IconButton
              label="Back to documents"
              side="bottom"
              size="icon-lg"
              asChild
            >
              <Link href={libraryHref}>
                <SquaresFourIcon />
              </Link>
            </IconButton>
          ) : (
            <IconButton
              label="Documents"
              detail="Sign in to keep this painting"
              aria-label="Documents: sign in to keep this painting"
              side="bottom"
              size="icon-lg"
              asChild
            >
              {/* oxlint-disable-next-line next/no-html-link-for-pages */}
              <a href="/signin">
                <SquaresFourIcon />
              </a>
            </IconButton>
          )}
          {/* Where the name's chip will be, and as wide. */}
          <span className="z-1 -ml-0.5 inline-flex h-9 max-w-64 min-w-0 items-center rounded-md border border-transparent px-[7px] text-label">
            <span className="truncate">{name}</span>
          </span>
          {synced ? (
            <div className="ml-1.75 flex size-9">
              {!failed && <LoadingSlot says="Opening…" />}
            </div>
          ) : (
            <DeviceOnly />
          )}
          <EdgePin
            edge="top"
            edges={edges}
            className={synced ? "ml-1.5" : "ml-2"}
          />
          {!synced && !failed && (
            <div className="ml-1.5 flex">
              <LoadingSlot says="Opening…" />
            </div>
          )}
        </div>

        <div className="absolute top-5.5 right-5.5 flex h-9 items-center gap-1">
          <IconButton label="Undo" side="bottom" size="icon-lg" disabled>
            <ArrowCounterClockwiseIcon />
          </IconButton>
          <IconButton
            label="Redo"
            side="bottom"
            size="icon-lg"
            disabled
            className={cn("mr-6", FAINT_REDO)}
          >
            <ArrowClockwiseIcon />
          </IconButton>
          <IconButton
            label="Share & export"
            side="bottom"
            size="icon-lg"
            disabled
          >
            <ExportIcon />
          </IconButton>
        </div>

        {failed && (
          <StateMessage
            role="alert"
            title={`Couldn't open ${name ?? "this painting"}.`}
            body={failed.body}
          >
            <Button variant="outline" className="pl-3" onClick={failed.onRetry}>
              <ArrowsClockwiseIcon />
              Try again
            </Button>
            {libraryHref && (
              <Button
                asChild
                variant="ghost"
                className="pr-[13px] pl-[11px] text-ink"
              >
                <Link href={libraryHref}>Back to library</Link>
              </Button>
            )}
          </StateMessage>
        )}
      </div>
    </div>
  )
}
