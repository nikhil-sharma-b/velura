"use client"

import {
  type ComponentProps,
  createContext,
  useContext,
  useEffect,
  useRef,
} from "react"
import { Popover as PopoverPrimitive } from "radix-ui"
import { useComposedRefs, useControllableState } from "radix-ui/internal"

import { EMERGE } from "@/components/ui/styles"
import { lastInputWasPointer } from "@/lib/input-modality"
import { cn } from "@/lib/utils"

/**
 * What the parts of one popover share. A modal popover is dismissed by the
 * press outside it, and the trigger counts as outside. The dismissal unmounts
 * the modal layer, so the click that ends the press reaches the trigger and
 * opens the popover again: a second click on the trigger would close and
 * reopen it, never close it. A dismissal by a press on the trigger is
 * marked so the trigger can swallow its click. The refs stay in `Root`;
 * the parts reach them through these functions.
 */
type Shared = {
  modal: boolean
  open: boolean
  focusTrigger: () => void
  setTrigger: (node: HTMLElement | null) => void
  /** Notes whether a press outside the content landed on the trigger. */
  markDismissal: (target: EventTarget | null) => void
  /** Forgets the mark, for a fresh press on the trigger. */
  clearDismissal: () => void
  /** Whether the click is the tail of a dismissal, clearing the mark. */
  takeDismissal: () => boolean
}

const PopoverContext = createContext<Shared | null>(null)

function Root({
  modal = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Root>) {
  const [open, setOpen] = useControllableState({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  })
  const trigger = useRef<HTMLElement | null>(null)
  const dismissedByTrigger = useRef(false)
  const shared: Shared = {
    modal,
    open,
    focusTrigger: () => trigger.current?.focus(),
    setTrigger: (node) => {
      trigger.current = node
    },
    markDismissal: (target) => {
      dismissedByTrigger.current =
        target instanceof Node && !!trigger.current?.contains(target)
    },
    clearDismissal: () => {
      dismissedByTrigger.current = false
    },
    takeDismissal: () => {
      const dismissed = dismissedByTrigger.current
      dismissedByTrigger.current = false
      return dismissed
    },
  }
  return (
    <PopoverContext value={shared}>
      <PopoverPrimitive.Root
        modal={modal}
        open={open}
        onOpenChange={setOpen}
        {...props}
      />
    </PopoverContext>
  )
}

function Trigger({
  onClick,
  onPointerDown,
  ref,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Trigger>) {
  const shared = useContext(PopoverContext)
  return (
    <PopoverPrimitive.Trigger
      {...props}
      ref={(node) => {
        shared?.setTrigger(node)
        if (typeof ref === "function") ref(node)
        else if (ref) ref.current = node
      }}
      onPointerDown={(event) => {
        // A press that reaches the trigger is a fresh one, not the tail of a
        // dismissal.
        shared?.clearDismissal()
        onPointerDown?.(event)
      }}
      onClick={(event) => {
        if (shared?.takeDismissal()) {
          event.preventDefault()
          return
        }
        onClick?.(event)
      }}
    />
  )
}

/**
 * An anchor that is also pressed to toggle the popover, as a button on an edge
 * is when its own handler decides what the press does. The guard is a capture
 * handler that stops the swallowed click before the button's own handler sees
 * it.
 */
function Anchor({
  onClickCapture,
  onPointerDown,
  ref,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Anchor>) {
  const shared = useContext(PopoverContext)
  return (
    <PopoverPrimitive.Anchor
      {...props}
      ref={(node) => {
        shared?.setTrigger(node)
        if (typeof ref === "function") ref(node)
        else if (ref) ref.current = node
      }}
      onPointerDown={(event) => {
        shared?.clearDismissal()
        onPointerDown?.(event)
      }}
      onClickCapture={(event) => {
        if (shared?.takeDismissal()) {
          event.stopPropagation()
          return
        }
        onClickCapture?.(event)
      }}
    />
  )
}

/**
 * Closed, the content is only a picture fading out. The next stroke or key may
 * come before it has gone, so it lets go of the pointer (app/globals.css) and
 * of the focus at once rather than when Radix unmounts it. Closed by a key,
 * the focus goes to the trigger; closed by a click or a tap it goes nowhere, as
 * a trigger focused that way opens its tooltip under a pointer that has already
 * moved on.
 */
function Content({
  className,
  onPointerDownOutside,
  ref,
  ...props
}: Omit<ComponentProps<typeof PopoverPrimitive.Content>, "onCloseAutoFocus">) {
  const shared = useContext(PopoverContext)
  const content = useRef<HTMLDivElement>(null)
  const open = shared?.open
  const focusTrigger = shared?.focusTrigger
  const wasOpen = useRef(false)
  useEffect(() => {
    const closed = wasOpen.current && !open
    wasOpen.current = !!open
    const focused = document.activeElement
    if (!closed || !content.current?.contains(focused)) return
    if (lastInputWasPointer()) (focused as HTMLElement).blur()
    else focusTrigger?.()
  })
  return (
    <PopoverPrimitive.Content
      ref={useComposedRefs(ref, content)}
      data-slot="popover-content"
      sideOffset={10}
      collisionPadding={12}
      onCloseAutoFocus={(event) => event.preventDefault()}
      {...props}
      className={cn(
        "z-50 rounded-xl raised p-3 outline-none",
        EMERGE,
        className
      )}
      onPointerDownOutside={(event) => {
        // Only a modal popover needs this: a non-modal one already ignores a
        // press on its trigger and lets the click toggle it.
        if (shared?.modal && open) shared.markDismissal(event.target)
        onPointerDownOutside?.(event)
      }}
    />
  )
}

/** Radix's popover, with the trigger toggling it shut as well as open. */
export const Popover = {
  Root,
  Trigger,
  Content,
  Portal: PopoverPrimitive.Portal,
  Anchor,
}
