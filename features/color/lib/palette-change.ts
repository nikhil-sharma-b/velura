import { ConvexError } from "convex/values"

import {
  DEFAULT_PALETTE_NAME,
  PALETTE_FULL,
  PALETTE_GONE,
  PALETTES_SIGNED_OUT,
} from "@/convex/lib/palette"

import type { PaletteRecord, PaletteWrites } from "./palette-store"

type OnPalette = Readonly<{
  /** As it was when the change was made. */
  palette: PaletteRecord
}>

/** One thing done to the palettes, kept whole so that it can be done again. */
export type PaletteChange =
  | Readonly<{ kind: "create"; hex: string }>
  | (OnPalette & Readonly<{ kind: "rename"; name: string }>)
  | (OnPalette & Readonly<{ kind: "delete" }>)
  | (OnPalette & Readonly<{ kind: "add"; hex: string }>)
  | (OnPalette & Readonly<{ kind: "remove"; index: number }>)
  | (OnPalette & Readonly<{ kind: "reorder"; from: number; to: number }>)

/**
 * Does it, and resolves with the id of a palette it made. A colour goes by what
 * it is as well as where it was: done again after a failure, or with another
 * change still on its way, it is not the one that has taken its place since.
 */
export async function carryOut(
  change: PaletteChange,
  store: PaletteWrites
): Promise<string | undefined> {
  if (change.kind === "create")
    return store.create(DEFAULT_PALETTE_NAME, [change.hex])

  const { id, colors } = change.palette
  switch (change.kind) {
    case "rename":
      await store.rename(id, change.name)
      return
    case "delete":
      await store.remove(id)
      return
    case "add":
      await store.addColor(id, change.hex)
      return
    case "remove":
      await store.removeColorAt(id, change.index, colors[change.index])
      return
    case "reorder":
      await store.reorder(id, change.from, change.to, colors[change.from])
  }
}

/** Whether what `failed` says is out of date now that `done` went through. */
export function supersedes(done: PaletteChange, failed: PaletteChange) {
  if (done.kind === "create" || failed.kind === "create")
    return done.kind === failed.kind
  return (
    done.palette.id === failed.palette.id &&
    (done.kind === failed.kind || done.kind === "delete")
  )
}

/** A line of the card, with the palettes' names set apart from the rest. */
export type Words = readonly (string | Readonly<{ name: string }>)[]

export const wordsOf = (line: Words) =>
  line.map((part) => (typeof part === "string" ? part : part.name)).join("")

/** What the card beside the picker says of a change that failed. */
export type PaletteFailure = Readonly<{
  title: Words
  happened: Words
  /** What to do about it. */
  advice: string
  /** The one thing to press for that, besides dismissing the card. */
  offer: "retry" | "start" | "sign-in" | null
}>

export function paletteFailure(
  change: PaletteChange,
  error: unknown
): PaletteFailure {
  switch (refusalIn(error)) {
    case PALETTE_FULL:
      return {
        title: titleOf(change),
        happened: [PALETTE_FULL],
        advice:
          "Remove one you no longer use, or start a new palette for this colour.",
        offer: "start",
      }
    case PALETTE_GONE:
      return {
        title: titleOf(change),
        happened: [PALETTE_GONE],
        advice: "It was deleted in another tab or on another device.",
        offer: null,
      }
    // The server's words are for someone who has never signed in.
    case PALETTES_SIGNED_OUT:
      return {
        title:
          change.kind === "create"
            ? titleOf(change)
            : ["Couldn't save the change to ", { name: change.palette.name }],
        happened: ["You've been signed out, so palette changes can't be kept."],
        advice: "Sign in again, then make the change once more.",
        offer: "sign-in",
      }
    default:
      return {
        title: titleOf(change),
        happened: unsaved(change),
        advice: "Check your connection, then try again.",
        offer: "retry",
      }
  }
}

/**
 * The words a rule was given in. The account's come as a ConvexError, whose
 * message is a line of the server's log with the words somewhere in it.
 */
function refusalIn(error: unknown): unknown {
  if (error instanceof ConvexError) return error.data
  return error instanceof Error ? error.message : null
}

function titleOf(change: PaletteChange): Words {
  if (change.kind === "create") return ["Couldn't make a new palette"]
  const palette = { name: change.palette.name }
  switch (change.kind) {
    case "rename":
      return ["Couldn't rename ", palette]
    case "delete":
      return ["Couldn't delete ", palette]
    case "add":
      return [`Couldn't add ${change.hex.toUpperCase()} to `, palette]
    case "remove": {
      const hex = change.palette.colors[change.index].toUpperCase()
      return [`Couldn't remove ${hex} from `, palette]
    }
    case "reorder":
      return ["Couldn't move the colour"]
  }
}

/** What a change that never got there leaves as it was. */
function unsaved(change: PaletteChange): Words {
  if (change.kind === "create")
    return ["Your palettes couldn't be reached, so no palette was made."]
  const palette = { name: change.palette.name }
  switch (change.kind) {
    case "rename":
      return [
        "The new name, ",
        { name: change.name },
        ", wasn't saved, so it's still ",
        palette,
        ".",
      ]
    case "delete":
      return ["The change wasn't saved, so ", palette, " is still here."]
    case "add":
      return ["The colour wasn't saved, so ", palette, " is as it was."]
    case "remove":
      return [
        "The change wasn't saved, so the colour is still in ",
        palette,
        ".",
      ]
    case "reorder":
      return ["The change wasn't saved, so ", palette, " is as it was."]
  }
}
