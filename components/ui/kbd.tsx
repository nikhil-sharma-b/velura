import {
  ArrowDownIcon,
  ArrowElbowDownLeftIcon,
  ArrowFatUpIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  BackspaceIcon,
  CommandIcon,
  OptionIcon,
} from "@phosphor-icons/react/ssr"
import type { Icon, IconWeight } from "@phosphor-icons/react"

import { cn } from "@/lib/utils"

/** `lg` is for the palette's footer, `sm` for everywhere else. */
type KeySize = "sm" | "lg"

// A keycap. The Latin subset of Inter has no ⌘ ⇧ ⌥ or arrows, so a borrowed
// glyph would sit at its own size beside the letters; the system face draws
// them all as one set, the way the OS shows shortcuts in its own menus. In a
// tooltip the key is bare: the pill is its cap.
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
        "pointer-events-none inline-flex w-fit shrink-0 items-center justify-center rounded-[4px] border border-hairline bg-ink/6 font-[system-ui,-apple-system,sans-serif] leading-none text-ink-2 tabular-nums select-none in-data-[slot=tooltip-content]:h-auto in-data-[slot=tooltip-content]:min-w-0 in-data-[slot=tooltip-content]:border-0 in-data-[slot=tooltip-content]:bg-transparent in-data-[slot=tooltip-content]:p-0 in-data-[slot=tooltip-content]:text-[length:inherit] in-data-[slot=tooltip-content]:text-ink-3",
        size === "lg"
          ? "h-5 min-w-5 gap-px px-1.5 text-[12px]"
          : "h-4 min-w-4 gap-0.5 px-[3px] text-[10px]",
        className
      )}
      {...props}
    >
      {typeof children === "string" ? glyphs(children) : children}
    </kbd>
  )
}

// Fonts draw ⇧ and the arrows as hairline outlines and ⌘ a size down, so
// beside a capital they look thin and out of step. Each is drawn as an icon at
// one bold stroke instead; the character stays, hidden, as the key's text.
// Each icon fills its 256-unit box by a different amount, so one size drew
// ⇧ big and ⌥ small. Each box is sized from the icon's measured extent (its
// height; an arrow's long side) so the drawn mark is a capital's height,
// 0.7em of the key's face. ⌥ is wide and short, so it stops a little under.
const ICONS: Record<
  string,
  { Glyph: Icon; extent: number; weight?: IconWeight }
> = {
  "⌘": { Glyph: CommandIcon, extent: 184 },
  // Outlined, ⇧ is a hollow arrow whose stroke falls under a pixel at this
  // size and smears; filled, it has no thin stroke to lose.
  "⇧": { Glyph: ArrowFatUpIcon, extent: 208, weight: "fill" },
  "⌥": { Glyph: OptionIcon, extent: 160 },
  "←": { Glyph: ArrowLeftIcon, extent: 200 },
  "→": { Glyph: ArrowRightIcon, extent: 200 },
  "↑": { Glyph: ArrowUpIcon, extent: 200 },
  "↓": { Glyph: ArrowDownIcon, extent: 200 },
  // Wide too, and with a cross to make out inside it, so it is let stand a
  // little over.
  "⌫": { Glyph: BackspaceIcon, extent: 160 },
  "↵": { Glyph: ArrowElbowDownLeftIcon, extent: 176 },
}
const SYMBOLS = /([⌘⇧⌥←→↑↓⌫↵])/

function glyphs(text: string) {
  return text
    .split(SYMBOLS)
    .filter(Boolean)
    .map((part, i) => {
      const icon = ICONS[part]
      if (!icon) return part
      const { Glyph, extent, weight = "bold" } = icon
      const size = `${(0.7 * 256) / extent}em`
      return (
        <span key={i} className="inline-flex">
          <Glyph
            aria-hidden
            weight={weight}
            style={{ width: size, height: size }}
          />
          <span className="sr-only">{part}</span>
        </span>
      )
    })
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
