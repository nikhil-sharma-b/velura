/**
 * A chord is a key combination spelled one way: modifiers in a fixed order
 * (`mod`, `alt`, `shift`), then the key, lowercase, joined with `+`. `mod` is
 * Cmd on a Mac and Ctrl elsewhere, so one default serves both keyboards.
 * A modifier pressed on its own is a chord of just that modifier (`alt`),
 * which is what a hold-to-use binding waits for.
 */
export type Chord = string

export type Platform = "mac" | "other"

/** The parts of a key event a chord is read from. */
export interface KeyLike {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
  /** Which key it is, whatever it types: "KeyP". */
  code?: string
}

export const MODIFIERS = ["mod", "alt", "shift"] as const

const ALIASES: Record<string, string> = {
  cmd: "mod",
  command: "mod",
  meta: "mod",
  ctrl: "mod",
  control: "mod",
  option: "alt",
  " ": "space",
  esc: "escape",
}

/** One key's name, as a chord spells it. */
export function normaliseKey(key: string): string {
  const lower = key.toLowerCase()
  return ALIASES[lower] ?? lower
}

export function normaliseChord(chord: string): Chord {
  // A bare "+" is a key, not an empty pair of parts.
  const parts = chord === "+" ? ["+"] : chord.split("+").filter(Boolean)
  const names = parts.map(normaliseKey)
  const modifiers = MODIFIERS.filter((modifier) => names.includes(modifier))
  const rest = names.filter(
    (name) => !(MODIFIERS as readonly string[]).includes(name)
  )
  return [...modifiers, ...rest].join("+")
}

/**
 * What a key event typed, as a chord spells it. Chrome's autofill dispatches a
 * keydown with no `key` at all when a saved entry is picked, whatever the type
 * says.
 */
function typedKey(event: KeyLike): string {
  return typeof event.key === "string" ? normaliseKey(event.key) : ""
}

/**
 * The key of an event. A Mac's ⌥ has a letter or digit type something else (⌥P
 * is π, ⌥E half of an accent), which nobody knows the key by, so there the key
 * itself is read.
 */
export function keyFromEvent(
  event: KeyLike,
  platform: Platform = detectPlatform()
): string {
  const key = typedKey(event)
  if (platform !== "mac" || !event.altKey) return key
  if (key !== "dead" && /^[ -~]*$/.test(key)) return key
  const plain = /^(?:Key|Digit)([A-Z0-9])$/.exec(event.code ?? "")?.[1]
  return plain?.toLowerCase() ?? key
}

function spell(event: KeyLike, key: string): Chord {
  const parts: string[] = []
  if (event.metaKey || event.ctrlKey || key === "mod") parts.push("mod")
  if (event.altKey || key === "alt") parts.push("alt")
  if (event.shiftKey || key === "shift") parts.push("shift")
  if (key && !(MODIFIERS as readonly string[]).includes(key)) parts.push(key)
  return parts.join("+")
}

export function chordFromEvent(event: KeyLike, platform?: Platform): Chord {
  return spell(event, keyFromEvent(event, platform))
}

/**
 * The chord by what was typed ("alt+π"), as one chosen on a Mac used to be
 * stored.
 */
export function typedChordFromEvent(event: KeyLike): Chord {
  return spell(event, typedKey(event))
}

/** A chord's parts, modifiers then key; a bare "+" is a key, not a pair. */
function chordParts(chord: Chord): string[] {
  return chord === "+" ? ["+"] : chord.split("+")
}

/** The last part of a chord: the key that is pressed, or held, to fire it. */
export function chordKey(chord: Chord): string {
  const parts = chordParts(chord)
  return parts[parts.length - 1] || "+"
}

/** Keys a text field edits or moves with, though they type nothing. */
const FIELD_KEYS = new Set([
  "space",
  "backspace",
  "delete",
  "arrowleft",
  "arrowright",
  "arrowup",
  "arrowdown",
  "home",
  "end",
  "enter",
  // A dead key is the first half of an accented character.
  "dead",
])

/**
 * Whether a focused text field needs this chord for itself: a character,
 * capital or not, or a key that edits or moves through the text. Shift is
 * how a capital is typed, so on its own or with a key it is still typing;
 * Cmd, Ctrl or Alt make a chord a command, as does a key that a field has
 * no use for (F1).
 */
export function isFieldKey(chord: Chord): boolean {
  const parts = chordParts(chord)
  if (parts.includes("mod") || parts.includes("alt")) return false
  const key = chordKey(chord)
  return key === "shift" || Array.from(key).length === 1 || FIELD_KEYS.has(key)
}

const MAC_NAMES: Record<string, string> = {
  mod: "⌘",
  alt: "⌥",
  shift: "⇧",
}
const OTHER_NAMES: Record<string, string> = {
  mod: "Ctrl",
  alt: "Alt",
  shift: "Shift",
}
const KEY_NAMES: Record<string, string> = {
  arrowleft: "←",
  arrowright: "→",
  arrowup: "↑",
  arrowdown: "↓",
  space: "Space",
  escape: "Esc",
  enter: "Enter",
  tab: "Tab",
  backspace: "Backspace",
  delete: "Delete",
}

/**
 * A chord as a person reads it: Mac symbols in Apple's order (⇧ before ⌘),
 * and words joined with `+` everywhere else.
 */
export function formatChord(chord: Chord, platform: Platform): string {
  const parts = chordParts(chord)
  const names = platform === "mac" ? MAC_NAMES : OTHER_NAMES
  const modifiers = parts.filter((part) => part in names)
  const keys = parts
    .filter((part) => !(part in names))
    .map((part) => KEY_NAMES[part] ?? part.toUpperCase())
  if (platform === "mac") {
    const order = ["alt", "shift", "mod"]
    modifiers.sort((a, b) => order.indexOf(a) - order.indexOf(b))
    return [...modifiers.map((part) => names[part]), ...keys].join("")
  }
  return [...modifiers.map((part) => names[part]), ...keys].join("+")
}

export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other"
  return /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)
    ? "mac"
    : "other"
}
