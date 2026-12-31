/**
 * The looks several controls share, from DESIGN.md. Class strings rather than
 * components, as each goes on a different Radix part.
 */

/** The paper a modal dialog lays over the page: paper at 70%, fading. */
export const VEIL =
  "fixed inset-0 z-50 bg-paper/70 ease-appear data-open:animate-in data-open:duration-popover-in data-open:fade-in-0 data-closed:animate-out data-closed:duration-popover-out data-closed:fade-out-0"

const FADE =
  "ease-appear data-open:animate-in data-open:duration-popover-in data-open:fade-in-0 data-closed:animate-out data-closed:duration-popover-out data-closed:fade-out-0"

/** How a dialog comes and goes: a fade and an 8px rise, and 4px of it back. */
export const RISE = `${FADE} slide-in-from-bottom-2 slide-out-to-bottom-1`

/** A popover or menu does so from the control that it opens beside. */
export const EMERGE = `${FADE} data-[side=top]:slide-in-from-bottom-2 data-[side=top]:slide-out-to-bottom-1 data-[side=bottom]:slide-in-from-top-2 data-[side=bottom]:slide-out-to-top-1 data-[side=left]:slide-in-from-right-2 data-[side=left]:slide-out-to-right-1 data-[side=right]:slide-in-from-left-2 data-[side=right]:slide-out-to-left-1`

/**
 * The same for a panel that is there for as long as it is open, with a class
 * each way for where it comes from. Its ref is `leaves`, for it to go.
 */
export const PANEL =
  "animate-in fade-in-0 fade-out-0 duration-popover-in ease-appear"

/** The surface of a menu and of a select's list, 4px around its items. */
export const MENU = "raised z-50 rounded-lg p-1 text-label outline-none"

/**
 * An item in either. The pointer moves the focus, so focus is its hover, and
 * the ring is left to the item the keyboard reached instead. The content's 4px
 * of padding is the room that ring takes.
 */
export const MENU_ITEM =
  "relative flex min-h-8 cursor-default items-center gap-2 rounded-sm px-2.5 text-label select-none hover:outline-none focus:bg-ink/6 active:bg-ink/10 aria-disabled:text-ink-3 data-disabled:pointer-events-none data-disabled:text-ink-3 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"

/** The track tabs and segmented controls lie in. */
export const CHOICE_TRACK = "isolate rounded-md bg-choice-track p-0.5"

/**
 * One choice in it. The one picked is Radix's to say, on a tab or on a radio;
 * the hand shows more lightly on the others than elsewhere, as drawn. Its fill
 * is a `PickedFill`, which glides from one to the next.
 */
export const CHOICE =
  "relative inline-flex h-7 items-center justify-center gap-1.5 rounded-sm px-3 text-label whitespace-nowrap text-choice-idle transition-colors select-none aria-disabled:cursor-default aria-disabled:text-ink-3 not-picked:not-aria-disabled:hover:bg-ink/4 not-picked:not-aria-disabled:hover:text-ink not-picked:not-aria-disabled:active:bg-ink/8 picked:font-medium picked:text-choice-on-selected picked:*:data-fill:bg-choice-selected picked:*:data-fill:shadow-choice disabled:pointer-events-none disabled:text-ink-3 picked:disabled:*:data-fill:bg-hairline picked:disabled:text-ink-3 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
