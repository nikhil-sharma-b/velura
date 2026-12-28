/**
 * The looks several controls share, from DESIGN.md. Class strings rather than
 * components, as each goes on a different Radix part.
 */

/** The paper a modal dialog lays over the page: paper at 70%, fading. */
export const VEIL =
  "fixed inset-0 z-50 bg-paper/70 ease-appear data-open:animate-in data-open:duration-popover-in data-open:fade-in-0 data-closed:animate-out data-closed:duration-popover-out data-closed:fade-out-0"

/** How a dialog, popover or menu comes and goes: a fade and an 8px rise. */
export const RISE =
  "ease-appear data-open:animate-in data-open:duration-popover-in data-open:fade-in-0 data-open:slide-in-from-bottom-2 data-closed:animate-out data-closed:duration-popover-out data-closed:fade-out-0"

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
export const CHOICE_TRACK = "rounded-md bg-choice-track p-0.5"

/**
 * One choice in it. The one picked is Radix's to say, on a tab or on a radio;
 * the hand shows more lightly on the others than elsewhere, as drawn.
 */
export const CHOICE =
  "inline-flex h-7 items-center justify-center gap-1.5 rounded-sm px-3 text-label whitespace-nowrap text-choice-idle transition-colors select-none aria-disabled:cursor-default aria-disabled:text-ink-3 not-picked:not-aria-disabled:hover:bg-ink/4 not-picked:not-aria-disabled:hover:text-ink not-picked:not-aria-disabled:active:bg-ink/8 picked:bg-choice-selected picked:font-medium picked:text-choice-on-selected picked:shadow-choice disabled:pointer-events-none disabled:text-ink-3 picked:disabled:bg-hairline picked:disabled:text-ink-3 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
