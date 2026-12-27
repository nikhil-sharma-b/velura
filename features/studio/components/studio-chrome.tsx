"use client"

import { type ComponentProps, type ReactNode, useState } from "react"

import { Kbd } from "@/components/ui/kbd"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import { useKeybindLabel } from "@/features/commands/hooks/use-keybinds"

import { studioCommands } from "../lib/studio-commands"
import { EDGES } from "../lib/studio-edges"
import type { StudioEdges } from "../lib/use-studio-edges"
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
 * How to leave zen, for the two seconds after it begins, or until the tools
 * are `back`. A stroke goes through it. Ink in either theme, rather than the
 * theme's own: what it lies on is the painting, which has none.
 */
export function ZenHint({ back }: { back: boolean }) {
  const [read, setRead] = useState(false)
  if (back && !read) setRead(true)
  const zenKey = useKeybindLabel(useBoundRegistry(studioCommands), "view.zen")
  if (read) return null
  const cap = "border-[#5e5950] bg-[#f4f0e8]/10 text-current"
  return (
    <p
      role="status"
      onAnimationEnd={() => setRead(true)}
      className="pointer-events-none absolute bottom-7 left-1/2 flex h-8 -translate-x-1/2 animate-out items-center gap-2 rounded-full bg-[#1e1c19]/90 px-3.5 text-meta whitespace-nowrap text-[#f4f0e8] delay-2000 duration-tooltip ease-appear fade-out-0 fill-mode-both"
    >
      Zen
      <span className="flex items-center gap-1.5 text-[#a39c90]">
        <Kbd className={cap}>Esc</Kbd>
        {zenKey && (
          <>
            or
            <Kbd className={cap}>{zenKey}</Kbd>
          </>
        )}
        to return
      </span>
    </p>
  )
}
