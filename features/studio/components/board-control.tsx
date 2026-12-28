"use client"

import { useRef, useState, type KeyboardEvent } from "react"

import { Kbd } from "@/components/ui/kbd"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { boardDown, type Board, type Engine } from "@/engine"
import { cn } from "@/lib/utils"

import { BESIDE_CARD } from "../lib/beside-card"
import { SliderSetting } from "./slider-setting"

/** The dial's side in CSS pixels, and how far from its middle the hand goes. */
const DIAL = 64
const REACH = 22
/** How far an arrow key turns the dial, and with shift. */
const TURN = 15
const TURN_FINE = 1

/** Which way is down, in degrees clockwise from the paper's bottom edge, of a point about the dial's middle. */
const directionOf = (dx: number, dy: number) =>
  Math.round(((Math.atan2(-dx, dy) * 180) / Math.PI + 360) % 360)

/**
 * Which way is down on the paper, as a dial: a hand from the middle, and the
 * paper's bottom edge at the bottom. A flat board has no such way, so its dial
 * is there and takes nothing. It turns as it is dragged and is
 * told the new direction once, as it is let go, so a turn is one step.
 */
function DirectionDial({
  direction,
  disabled,
  onTurn,
}: {
  direction: number
  disabled: boolean
  onTurn: (direction: number) => void
}) {
  const [draft, setDraft] = useState<number | null>(null)
  const shown = draft ?? direction
  const dial = useRef<HTMLDivElement>(null)
  const at = (event: { clientX: number; clientY: number }) => {
    const box = dial.current!.getBoundingClientRect()
    return directionOf(
      event.clientX - box.left - box.width / 2,
      event.clientY - box.top - box.height / 2
    )
  }
  const down = boardDown({ steepness: 1, direction: shown })
  const keys = (event: KeyboardEvent) => {
    const by = event.shiftKey ? TURN_FINE : TURN
    const turned =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? direction + by
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? direction - by
          : null
    if (turned === null) return
    event.preventDefault()
    onTurn((turned + 360) % 360)
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          ref={dial}
          role="slider"
          aria-label="Which way is down"
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={shown}
          aria-valuetext={`${shown}° from the bottom edge`}
          aria-disabled={disabled}
          tabIndex={disabled ? -1 : 0}
          onKeyDown={disabled ? undefined : keys}
          onPointerDown={(event) => {
            if (disabled) return
            event.currentTarget.setPointerCapture(event.pointerId)
            setDraft(at(event))
          }}
          onPointerMove={(event) => {
            if (draft !== null) setDraft(at(event))
          }}
          onPointerUp={(event) => {
            if (draft === null) return
            const turned = at(event)
            setDraft(null)
            if (turned !== direction) onTurn(turned)
          }}
          onPointerCancel={() => setDraft(null)}
          style={{ width: DIAL, height: DIAL }}
          className={cn(
            "relative shrink-0 touch-none rounded-full border border-hairline bg-field text-ink aria-disabled:text-ink-3",
            !disabled && "cursor-grab active:cursor-grabbing"
          )}
        >
          <svg
            aria-hidden
            width={DIAL}
            height={DIAL}
            viewBox={`${-DIAL / 2} ${-DIAL / 2} ${DIAL} ${DIAL}`}
            className="absolute -inset-px"
          >
            {/* The paper's bottom edge. */}
            <rect
              x={-10}
              y={DIAL / 2 - 6}
              width={20}
              height={2}
              rx={1}
              className={disabled ? "fill-ink-3" : "fill-ink-2"}
            />
            <line
              x1={0}
              y1={0}
              x2={down.x * REACH}
              y2={down.y * REACH}
              className="stroke-current"
              strokeWidth={1.5}
            />
            <circle
              cx={down.x * REACH}
              cy={down.y * REACH}
              r={3.5}
              className="fill-current"
            />
          </svg>
        </div>
      </TooltipTrigger>
      <TooltipContent {...BESIDE_CARD}>
        Which way is down
        {!disabled && <Kbd>← →</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

/**
 * The board the document's paper lies on (fluid brushes 38): how steep, and
 * which way is down on the paper. It is the document's, beside its paper.
 * A change is a step that undoes, and wet paint runs the new way at once.
 */
export function BoardControl({
  engine,
  board,
}: {
  engine: Pick<Engine, "dispatch">
  board: Board
}) {
  // The steepness while the slider is dragged; the board's the rest of the
  // time, so undo moves the slider too.
  const [dragged, setDragged] = useState<number | null>(null)
  const steepness = dragged ?? board.steepness
  const tilt = (next: Board) => {
    if (
      next.steepness === board.steepness &&
      next.direction === board.direction
    )
      return
    void engine.dispatch({ type: "setBoard", ...next })
  }
  return (
    <div className="flex items-center gap-4">
      {/* Up a pixel, as its rows are drawn a little closer than the card's. */}
      <div className="-mt-0.5 min-w-0 flex-1">
        <SliderSetting
          label="Board steepness"
          value={steepness}
          min={0}
          max={1}
          step={0.01}
          scale={100}
          unit="%"
          nothing="Flat"
          onChange={setDragged}
          onCommit={(value) => {
            setDragged(null)
            tilt({ steepness: value, direction: board.direction })
          }}
        />
      </div>
      <DirectionDial
        direction={board.direction}
        disabled={steepness <= 0}
        onTurn={(direction) => tilt({ steepness, direction })}
      />
    </div>
  )
}
