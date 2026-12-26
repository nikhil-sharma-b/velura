"use client"

import type { ComponentProps, ReactNode } from "react"

import { EDGES } from "../lib/studio-edges"
import type { StudioEdges } from "../lib/use-studio-edges"
import { IconButton } from "./icon-button"
import { RULER_SIZE } from "./rulers-and-guides"
import { EdgeVeil } from "./studio-edge"

/**
 * A box over the canvas that steps in past the rulers while they show, so
 * nothing in it sits under them; only what it holds moves, never the canvas.
 * It lets the pointer through, and what is in it takes the pointer for itself.
 */
function ChromeBox({
  rulersVisible,
  ...props
}: ComponentProps<"div"> & { rulersVisible: boolean }) {
  return (
    <div
      className="pointer-events-none absolute right-0 bottom-0 motion-safe:transition-[top,left] motion-safe:duration-150 motion-safe:ease-out"
      style={{
        top: rulersVisible ? RULER_SIZE : 0,
        left: rulersVisible ? RULER_SIZE : 0,
      }}
      {...props}
    />
  )
}

type Shown = {
  /** Out of sight but still mounted, so what was open is open on return. */
  hidden: boolean
  rulersVisible: boolean
}

/**
 * The paper under the edges' tools. It lies on the painting itself, so the
 * boxes, guides and bars that are drawn over the painting are over it too.
 */
export function StudioVeils({ edges, ...box }: Shown & { edges: StudioEdges }) {
  return (
    <ChromeBox {...box} aria-hidden>
      {EDGES.map((edge) => (
        <EdgeVeil key={edge} edge={edge} edges={edges} />
      ))}
    </ChromeBox>
  )
}

/** The four edges' tools, and what stands in the painting whatever they do. */
export function StudioChrome({
  children,
  ...box
}: Shown & { children: ReactNode }) {
  return (
    <ChromeBox {...box} data-testid="studio-chrome">
      {children}
    </ChromeBox>
  )
}

/**
 * Zen's one mark: says the controls are put away, not broken, and brings them
 * back.
 */
export function ZenMark({ onLeave }: { onLeave(): void }) {
  return (
    <IconButton
      label="Leave zen mode"
      command="view.zen"
      side="right"
      variant="ghost"
      // A white dot that subtracts itself from whatever is beneath: dark on
      // light paint, light on dark. The blend sits on the button, not the dot,
      // as opacity on the button would blend the dot only with the button.
      className="group absolute top-2 left-2 size-6 rounded-full mix-blend-difference not-aria-disabled:hover:bg-transparent not-aria-disabled:active:bg-transparent"
      onClick={onLeave}
    >
      <span
        aria-hidden
        className="size-1.5 shrink-0 rounded-full bg-white transition-transform group-hover:scale-150 motion-reduce:transition-none"
      />
    </IconButton>
  )
}
