"use client"

import { ArrowsClockwiseIcon, XIcon } from "@phosphor-icons/react"
import {
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react"

import { Skeleton } from "@/components/ui/skeleton"
import type { RestorePoint } from "@/engine"
import { lastInputWasPointer } from "@/lib/input-modality"
import { cn } from "@/lib/utils"

import {
  groupRestorePointsByDay,
  restorePointLabel,
  restorePointTimes,
} from "../lib/restore-point-label"
import type { VersionHistory } from "../lib/use-version-history"
import { IconButton } from "./icon-button"
import { TipHint } from "./studio-bar"

/** Puts the tooltip of the panel's × 8 clear of the panel, past its edge. */
const BESIDE_PANEL = 17

/** How the rows still to come are grouped, and how long each one's name is. */
const TO_COME = [[64, 48, 56], [44, 60], [50]]

/**
 * What the sync icon opens (app redesign 11): the document as it is, and its
 * restore points under the days they were made. Pressing one puts it on the
 * canvas, to be looked at; the bar over the painting says what then.
 */
export function VersionPanel({
  history,
  onClose,
  backTo,
}: {
  history: VersionHistory
  onClose(): void
  /** What opened it, which takes the keyboard's focus back from it. */
  backTo: RefObject<HTMLButtonElement | null>
}) {
  const { points, unlisted, now, picture, doing, shown, failed } = history
  const empty = points?.length === 0 || (!points && unlisted)

  // "Back to now" goes with its bar, and the keyboard's place with it.
  const nowRow = useRef<HTMLButtonElement>(null)
  const wasShown = useRef(shown)
  useEffect(() => {
    const back = wasShown.current && !shown
    wasShown.current = shown
    if (back && document.activeElement === document.body)
      if (!lastInputWasPointer()) nowRow.current?.focus()
  }, [shown])

  const panel = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const going = panel.current
    const opener = backTo.current
    return () => {
      if (going?.contains(document.activeElement) && !lastInputWasPointer())
        opener?.focus()
    }
  }, [backTo])

  return (
    <aside
      ref={panel}
      aria-label="Version history"
      data-testid="version-panel"
      className={cn(
        "flex max-h-[calc(100dvh-5.625rem-var(--rulers))] w-75 flex-col rounded-xl raised",
        // One height for as long as there is a list or one on its way, so that
        // nothing moves when it comes.
        !empty && "h-130"
      )}
    >
      <header className="flex h-12 shrink-0 items-center justify-between pr-2 pl-4">
        <h2 className="text-body leading-5 font-medium">Version history</h2>
        <IconButton
          label="Close"
          aria-label="Close version history"
          shortcut={<TipHint>Esc</TipHint>}
          side="right"
          sideOffset={BESIDE_PANEL}
          onClick={onClose}
          className="[&_svg]:size-4.5!"
        >
          <XIcon />
        </IconButton>
      </header>

      <div
        className={cn(
          "scroll-rounded min-h-0 flex-1 overflow-y-auto px-1.5",
          empty ? "pb-1.5" : "pb-5"
        )}
      >
        <Row
          ref={nowRow}
          name="Now"
          picture={picture}
          current={!shown}
          lit={!shown && !failed}
          onClick={() => void history.backToNow()}
        >
          Your canvas as it is
        </Row>
        {points ? (
          groupRestorePointsByDay(points, now).map((group) => {
            const times = restorePointTimes(group.points)
            return (
              <section key={group.day} aria-label={group.day}>
                <h3 className="px-2.5 pt-3 pb-1 text-meta text-ink-2">
                  {group.day}
                </h3>
                {group.points.map((point) => (
                  <PointRow
                    key={point.id}
                    point={point}
                    time={times.get(point.id)!}
                    now={now}
                    current={shown?.id === point.id}
                    failed={failed === point.id}
                    lit={failed ? failed === point.id : shown?.id === point.id}
                    opening={doing?.is === "opening" && doing.id === point.id}
                    onClick={() => history.preview(point)}
                  />
                ))}
              </section>
            )
          })
        ) : unlisted ? null : (
          <RowsToCome />
        )}
        {/* What a button holds is its name, and is not read out as news. */}
        <span role="alert" className="sr-only">
          {failed && "That version couldn’t be opened. Try another one."}
        </span>
        {empty && (
          <div className="space-y-0.5 px-2.5 pt-3 pb-2.5">
            <p className="text-label leading-4">
              {unlisted && !points
                ? "Earlier versions could not be loaded"
                : "No earlier versions yet"}
            </p>
            <p className="text-meta text-ink-2">
              {unlisted && !points
                ? "Close this and open it again to try again."
                : "One is kept each time this document syncs to the cloud."}
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}

function PointRow({
  point,
  time,
  now,
  failed,
  opening,
  ...row
}: {
  point: RestorePoint
  time: string
  now: number
  current: boolean
  failed: boolean
  lit: boolean
  opening: boolean
  onClick(): void
}) {
  return (
    <Row
      {...row}
      name={time}
      label={`Preview ${restorePointLabel(point.createdAt, now)}`}
      picture={point.picture}
      busy={opening}
    >
      {failed ? (
        <span className="text-vermilion-ink">
          Couldn’t open. Try another one.
        </span>
      ) : (
        point.beforeRestore && "Saved before a restore"
      )}
    </Row>
  )
}

/** A moment of the document: what it looked like, and when. */
function Row({
  ref,
  name,
  label,
  picture,
  current,
  lit,
  busy = false,
  onClick,
  children,
}: {
  ref?: Ref<HTMLButtonElement>
  name: string
  /** What it is called out of sight of its day. */
  label?: string
  picture: ArrayBuffer | undefined
  /** It is what the canvas shows. */
  current: boolean
  /** It is the one to look at: that, or the one that would not open. */
  lit: boolean
  busy?: boolean
  onClick(): void
  children?: ReactNode
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={current}
      aria-busy={busy || undefined}
      onClick={onClick}
      className={cn(
        "focus-ring-inset flex h-[51px] w-full items-center gap-2.5 rounded-md px-2.5 text-left transition-colors duration-tooltip",
        lit ? "bg-ink/6" : "hover:bg-ink/4 active:bg-ink/6"
      )}
    >
      <Picture bytes={picture} />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className={cn("text-label leading-4", current && "font-medium")}>
          {label ? (
            <>
              <span className="sr-only">{label}</span>
              <span aria-hidden>{name}</span>
            </>
          ) : (
            name
          )}
        </span>
        {children && <span className="text-meta text-ink-2">{children}</span>}
      </span>
      {busy && (
        <ArrowsClockwiseIcon
          aria-hidden
          className="size-4 shrink-0 text-ink-2 motion-safe:animate-spin"
        />
      )}
    </button>
  )
}

/** A point from before pictures were kept has a blank one. */
function Picture({ bytes }: { bytes: ArrayBuffer | undefined }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (!bytes || !image.current) return
    const url = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" }))
    image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [bytes])
  return (
    <span className="relative h-[35px] w-14 shrink-0 overflow-hidden rounded-[4px] bg-ink/6 after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-hairline">
      {bytes && (
        // oxlint-disable-next-line next/no-img-element
        <img ref={image} alt="" className="size-full object-cover" />
      )}
    </span>
  )
}

/** The list at its final size while it is on its way. */
function RowsToCome() {
  return (
    <div role="status">
      <span className="sr-only">Looking for earlier versions</span>
      {TO_COME.map((group, index) => (
        <div key={index} aria-hidden className="pt-4">
          {group.map((width) => (
            <div
              key={width}
              className="flex h-[51px] items-center gap-2.5 px-2.5"
            >
              <Skeleton className="h-[35px] w-14 rounded-[4px] bg-ink/6" />
              <Skeleton
                className="h-2.5 rounded-[3px] bg-ink/6"
                style={{ width }}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
