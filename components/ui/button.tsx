import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * 40 × 40 to hit, however small the button is drawn. The drawn box lies over
 * its neighbours' larger ones, so where two overlap the one seen is the one
 * pressed. Held, only the icon gives.
 */
const HIT_AREA =
  "icon-gives before:absolute before:inset-0 before:z-1 after:absolute after:top-1/2 after:left-1/2 after:z-0 after:size-10 after:-translate-1/2"

/**
 * The whole of a button with words gives. Held, it takes the pen 4px further
 * out than it is drawn, as it would otherwise let go of a press on its edge.
 */
const GIVES = "gives active:after:absolute active:after:-inset-1"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-sm border border-transparent text-label whitespace-nowrap transition-colors duration-tooltip select-none disabled:pointer-events-none aria-disabled:cursor-default aria-invalid:border-vermilion-ink [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-ink font-medium text-paper-raised not-aria-disabled:hover:bg-primary-hover not-aria-disabled:active:bg-primary-pressed disabled:bg-hairline disabled:text-ink-3 aria-disabled:bg-hairline aria-disabled:text-ink-3",
        outline:
          "border-hairline text-ink not-aria-disabled:hover:bg-ink/6 not-aria-disabled:active:bg-ink/10 disabled:text-ink-3 aria-disabled:text-ink-3 aria-expanded:bg-ink/6 aria-pressed:border-ink aria-pressed:bg-ink/6",
        /** Words alone, or an icon alone at one of the icon sizes. */
        ghost:
          "text-ink not-aria-disabled:hover:bg-ink/6 not-aria-disabled:active:bg-ink/10 disabled:text-ink-3 aria-disabled:text-ink-3 aria-expanded:bg-ink/6",
        // The overlay every other surface gets under the hand, ink at 6% and
        // 10%, mixed into the fill.
        destructive:
          "bg-vermilion-ink font-medium text-paper-raised not-aria-disabled:hover:bg-[color-mix(in_srgb,var(--ink)_6%,var(--vermilion-ink))] not-aria-disabled:active:bg-[color-mix(in_srgb,var(--ink)_10%,var(--vermilion-ink))] disabled:bg-hairline disabled:text-ink-3 aria-disabled:bg-hairline aria-disabled:text-ink-3",
      },
      size: {
        default: cn(
          "h-8 gap-2 px-3.5 max-md:h-10 [&_svg:not([class*='size-'])]:size-4",
          GIVES
        ),
        /** For tight spots. */
        sm: cn(
          "h-7 gap-1.5 px-2.5 [&_svg:not([class*='size-'])]:size-4",
          GIVES
        ),
        /** Sign-in, and wherever a page has one thing to press. */
        lg: cn("h-10 gap-2 px-3.5 [&_svg:not([class*='size-'])]:size-4", GIVES),
        icon: cn("size-8 [&_svg:not([class*='size-'])]:size-6", HIT_AREA),
        "icon-xs": cn("size-6 [&_svg:not([class*='size-'])]:size-4", HIT_AREA),
        "icon-sm": cn("size-7 [&_svg:not([class*='size-'])]:size-4", HIT_AREA),
        "icon-lg": cn(
          "size-9 rounded-md [&_svg:not([class*='size-'])]:size-6",
          HIT_AREA
        ),
      },
    },
    compoundVariants: [
      {
        variant: "ghost",
        size: ["default", "sm", "lg"],
        className:
          "px-2 text-ink-2 not-aria-disabled:hover:text-ink aria-expanded:text-ink",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/** Keeps a press from doing anything, here or in whatever is around it. */
function swallow(event: React.SyntheticEvent) {
  event.preventDefault()
  event.stopPropagation()
}

/**
 * For a button that can be found but not pressed. The `disabled` attribute
 * would drop the focus and the pointer with it, and then nothing could say why
 * the button is off or that it is at work.
 */
const HELD_BACK = {
  "aria-disabled": true,
  onClick: swallow,
  onPointerDown: undefined,
  onKeyDown: undefined,
} as const

/**
 * `busy` puts a spinner in the label's place, with the word for what is going
 * on ("Saving…") where one is given and fits; the button keeps its width.
 *
 * `reason` says in a tooltip why the button is disabled. `aria-disabled` alone
 * holds the button back too, for a caller with a tooltip of its own.
 */
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  busy = false,
  reason,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    busy?: boolean | string
    reason?: React.ReactNode
  }) {
  const Comp = asChild ? Slot.Root : "button"
  const why = disabled ? reason : undefined
  const heldBack =
    !!busy ||
    !!why ||
    props["aria-disabled"] === true ||
    props["aria-disabled"] === "true"

  const button = (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled && !heldBack}
      aria-busy={busy ? true : undefined}
      {...props}
      {...(heldBack && HELD_BACK)}
    >
      {busy && !asChild ? (
        <>
          <span className="invisible contents">{children}</span>
          <BusyLabel>{busy === true ? null : busy}</BusyLabel>
        </>
      ) : (
        children
      )}
    </Comp>
  )

  if (!reason) return button
  // There whether or not it has anything to say: a button that turns off as it
  // is pressed would be a new one otherwise, and lose the focus.
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      {why && <TooltipContent>{why}</TooltipContent>}
    </Tooltip>
  )
}

/**
 * One line high, and wrapping: a word that does not fit beside the spinner
 * goes to a second line, out of sight, and leaves the spinner alone.
 */
function BusyLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="absolute inset-x-1 top-1/2 flex h-4 -translate-y-1/2 flex-wrap justify-center gap-x-2 overflow-hidden">
      <Spinner aria-hidden className="size-4!" />
      {children && <span className="leading-4">{children}</span>}
    </span>
  )
}

export { Button, buttonVariants }
