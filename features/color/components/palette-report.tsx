"use client"

import { XIcon } from "@phosphor-icons/react"
import Link from "next/link"
import { useLayoutEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { IconButton } from "@/components/ui/icon-button"
import { WarningIcon } from "@/components/ui/warning-icon"

import type { PaletteFailure, Words } from "../lib/palette-change"

const WIDTH = 300
/** Between it and the picker, and at least that to the window's side. */
const GAP = 8

/**
 * A change to the palettes that did not go through: which, what happened and
 * what to do, on a card beside the picker so that nothing in the picker moves.
 * In a window too narrow for both it lies over the picker's side instead.
 */
export function PaletteReport({
  failure,
  nth,
  busy,
  onOffer,
  onDismiss,
}: {
  failure: PaletteFailure
  /** Goes up with each failure, so that one like the last is read out again. */
  nth: number
  /** What it offered is being tried. */
  busy: boolean
  onOffer(): void
  onDismiss(): void
}) {
  const report = useRef<HTMLElement>(null)
  const [left, setLeft] = useState<number>()
  useLayoutEffect(() => {
    const place = () => {
      const picker = report.current!.parentElement!.getBoundingClientRect()
      const most = window.innerWidth - GAP - WIDTH - picker.left
      setLeft(Math.min(picker.width + GAP, most))
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [])

  const { title, happened, advice, offer } = failure
  return (
    <section
      ref={report}
      role="alert"
      data-testid="palette-report"
      style={{ width: WIDTH, left }}
      className="absolute top-0 animate-in rounded-lg raised p-3 text-label leading-5 duration-popover-in ease-appear fade-in-0"
    >
      <div className="flex gap-2">
        <span className="flex h-5 items-center">
          <WarningIcon />
        </span>
        <h3 key={nth} className="min-w-0 flex-1 font-medium break-words">
          <Line words={title} />
        </h3>
        <IconButton
          label="Dismiss"
          size="icon-xs"
          className="size-5"
          onClick={onDismiss}
        >
          <XIcon />
        </IconButton>
      </div>
      <p className="mt-2.5 break-words">
        <Line words={happened} />
      </p>
      <p className="mt-2.5 text-ink-2">{advice}</p>
      {offer &&
        (offer === "sign-in" ? (
          <Button asChild variant="outline" className={OFFER}>
            <Link href="/signin">Sign in</Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            busy={busy && (offer === "start" ? "Starting…" : "Trying…")}
            className={OFFER}
            onClick={onOffer}
          >
            {offer === "start" ? "Start a new palette" : "Try again"}
          </Button>
        ))}
    </section>
  )
}

const OFFER = "mt-2.5 px-3 font-medium"

function Line({ words }: { words: Words }) {
  return words.map((part, at) =>
    typeof part === "string" ? part : <b key={at}>{part.name}</b>
  )
}
