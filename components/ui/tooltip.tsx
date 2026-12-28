"use client"

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "radix-ui"
import { flushSync } from "react-dom"

import { paperUnder } from "@/lib/paper-under"
import { cn } from "@/lib/utils"

/** The pointer's rest before a tooltip shows: `--transition-delay-tooltip`. */
const DELAY_MS = 400

/**
 * One for the whole app (app/layout.tsx), so that going from any control to
 * the next swaps tooltips at once instead of waiting out the delay again.
 */
function TooltipProvider({
  delayDuration = DELAY_MS,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  )
}

const TooltipState = React.createContext<{
  escaped: boolean
  escape: () => void
  /** Told what the focus or the pointer is on, in the trigger. */
  reach: (control: Element) => void
  /** The control has been pressed. */
  press: () => void
}>({ escaped: false, escape: () => {}, reach: () => {}, press: () => {} })

/**
 * Escape takes a tooltip down and then goes on to whatever it was meant for.
 * Radix has it stop at the topmost layer, which a tooltip would be: with one
 * showing on its close button, a dialog would need the key twice.
 *
 * Scrolling takes one down too, unless the keyboard is on its control: coming
 * to a control may be what scrolled it into view.
 *
 * `stays`, it is up again once the control has been pressed, out of the way
 * only while it is held down: what the control then says is the answer.
 */
function Tooltip({
  onOpenChange,
  stays = false,
  ...props
}: Omit<
  React.ComponentProps<typeof TooltipPrimitive.Root>,
  "open" | "defaultOpen"
> & { stays?: boolean }) {
  const [state, setState] = React.useState<"open" | "closed" | "escaped">(
    "closed"
  )
  const reached = React.useRef<Element>(null)
  const shared = React.useMemo(
    () => ({
      escaped: state === "escaped",
      escape: () => setState("escaped"),
      reach: (control: Element) => {
        reached.current = control
      },
      press: () => {
        if (stays) setState("open")
      },
    }),
    [state, stays]
  )
  return (
    <TooltipState value={shared}>
      <TooltipPrimitive.Root
        data-slot="tooltip"
        open={state === "open"}
        onOpenChange={(open) => {
          // Radix does not say why it closes; the event under way does.
          if (
            !open &&
            window.event?.type === "scroll" &&
            reached.current?.matches(":focus-visible")
          )
            return
          // Radix closes on the click too, which `press` has just answered.
          if (!open && stays && window.event?.type === "click") return
          setState(open ? "open" : "closed")
          onOpenChange?.(open)
        }}
        {...props}
      />
    </TooltipState>
  )
}

/** Mounted for as long as the tooltip is, its fade out included. */
function EscapeFirst() {
  const { escape } = React.use(TooltipState)
  React.useEffect(() => {
    // Radix listens on the document, so the window hears of it sooner. The
    // tooltip has to be gone by then, not merely on its way.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") flushSync(escape)
    }
    window.addEventListener("keydown", onKeyDown, true)
    return () => window.removeEventListener("keydown", onKeyDown, true)
  }, [escape])
  return null
}

function TooltipTrigger({
  onFocus,
  onClick,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  const { reach, press } = React.use(TooltipState)
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      {...props}
      onClick={(event) => {
        onClick?.(event)
        press()
      }}
      onFocus={(event) => {
        onFocus?.(event)
        reach(event.target)
        // Focus the keyboard did not move, as when a closing dialog hands it
        // back after a click, is nobody asking what this is. It may land on
        // one of several controls the trigger holds, as in a segmented one.
        if (!event.target.matches(":focus-visible")) event.preventDefault()
      }}
    />
  )
}

/**
 * A pill of ink with the control's name, and its shortcut in a `Kbd` beside
 * it. A second line rounds the pill no further, so it stays a card. The ink is
 * the theme's over a card, a menu or a page, and over a painting the one that
 * stands out on its paper, whatever the control belongs to.
 */
function TooltipContent({
  className,
  sideOffset = 8,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  const pill = React.useRef<HTMLDivElement>(null)
  const [paper, setPaper] = React.useState<string>()
  if (React.use(TooltipState).escaped) return null
  // Radix hands this on to Popper, which calls it before the first paint in
  // place, though a tooltip's own type leaves it out.
  const placed = {
    onPlaced: () => setPaper(paperUnder(pill.current!.getBoundingClientRect())),
  }
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        ref={pill}
        data-slot="tooltip-content"
        data-paper={paper}
        sideOffset={sideOffset}
        collisionPadding={8}
        // Its control may scroll out of sight with the focus still on it.
        hideWhenDetached
        className={cn(
          // Over every veil, dialog and menu, which are at 50.
          "z-60 inline-flex min-h-7 w-fit max-w-xs items-center gap-2 rounded-[14px] bg-ink/90 px-3 py-1 text-meta text-paper ease-appear",
          // Its colour is settled once it has a place, and does not fade there.
          "transition-none",
          // Only the first of a run fades in; one that takes over from another
          // is there at once, and the other gone (app/globals.css).
          "data-[state=delayed-open]:animate-in data-[state=delayed-open]:duration-tooltip data-[state=delayed-open]:fade-in-0 data-closed:animate-out data-closed:duration-tooltip data-closed:fade-out-0",
          className
        )}
        {...placed}
        {...props}
      >
        {children}
        <EscapeFirst />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
