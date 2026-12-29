import { cn } from "@/lib/utils"

/** `lg` is for the palette's footer, `sm` for everywhere else. */
type KeySize = "sm" | "lg"

// A keycap. Its symbols are text, in Inter's own cut of them (lib/fonts.ts),
// so they sit with the letters beside them; `font-sans` is said because a
// `kbd` is otherwise monospaced. In a tooltip the key is bare: the pill is its
// cap.
function Kbd({
  className,
  size = "sm",
  children,
  ...props
}: React.ComponentProps<"kbd"> & { size?: KeySize }) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex w-fit shrink-0 items-center justify-center rounded-[4px] border border-hairline bg-ink/6 font-sans leading-none text-ink-2 tabular-nums select-none in-data-[slot=tooltip-content]:h-auto in-data-[slot=tooltip-content]:min-w-0 in-data-[slot=tooltip-content]:border-0 in-data-[slot=tooltip-content]:bg-transparent in-data-[slot=tooltip-content]:p-0 in-data-[slot=tooltip-content]:text-[length:inherit] in-data-[slot=tooltip-content]:text-ink-3",
        size === "lg"
          ? "h-5 min-w-5 px-1.5 text-[12px]"
          : "h-4 min-w-4 px-1 text-[10px]",
        // Inter's ↵ rides high in the larger cap, and is drawn set down.
        size === "lg" && children === "↵" && "pt-[1.25px]",
        className
      )}
      {...props}
    >
      {children}
    </kbd>
  )
}

/**
 * A key and what it does, as "↵ Save": the word names the action and stays
 * apart from the cap. Several go in a `KeyHints`, which spaces them.
 */
function KeyHint({
  keys,
  size = "sm",
  className,
  children,
  ...props
}: React.ComponentProps<"span"> & { keys: string; size?: KeySize }) {
  return (
    <span
      data-slot="key-hint"
      className={cn(
        "inline-flex items-center text-meta whitespace-nowrap text-ink-2",
        size === "lg" ? "gap-1.5" : "gap-1",
        className
      )}
      {...props}
    >
      <Kbd size={size}>{keys}</Kbd>
      {children}
    </span>
  )
}

function KeyHints({
  size = "sm",
  className,
  ...props
}: React.ComponentProps<"span"> & { size?: KeySize }) {
  return (
    <span
      data-slot="key-hints"
      className={cn(
        "inline-flex items-center",
        size === "lg" ? "gap-4" : "gap-3",
        className
      )}
      {...props}
    />
  )
}

export { Kbd, KeyHint, KeyHints }
