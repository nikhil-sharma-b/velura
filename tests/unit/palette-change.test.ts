import { describe, expect, test } from "bun:test"
import { ConvexError } from "convex/values"

import {
  MAX_PALETTE_COLORS,
  PALETTE_FULL,
  PALETTE_GONE,
  PALETTES_SIGNED_OUT,
} from "@/convex/lib/palette"
import { createLocalPalettes } from "@/features/color/lib/local-palette-store"
import {
  carryOut,
  paletteFailure,
  supersedes,
  wordsOf,
  type PaletteChange,
} from "@/features/color/lib/palette-change"

const dusk = { id: "dusk", name: "Dusk", colors: ["#2e2a3b", "#5b4e6e"] }
const sumi = { id: "sumi", name: "Sumi", colors: ["#1e1c19", "#4a4740"] }

/** What the card says, as one reads it. */
function said(change: PaletteChange, error: unknown) {
  const { title, happened, advice, offer } = paletteFailure(change, error)
  return [wordsOf(title), wordsOf(happened), advice, offer]
}

const unreachable = new Error("The account could not be reached.")
const TRY_AGAIN = ["Check your connection, then try again.", "retry"]

describe("what a failed palette change says", () => {
  test("a connection failure names the change and what is still so", () => {
    expect(said({ kind: "create", hex: "#d9542b" }, unreachable)).toEqual([
      "Couldn't make a new palette",
      "Your palettes couldn't be reached, so no palette was made.",
      ...TRY_AGAIN,
    ])
    expect(
      said({ kind: "rename", palette: dusk, name: "Dusk evening" }, unreachable)
    ).toEqual([
      "Couldn't rename Dusk",
      "The new name, Dusk evening, wasn't saved, so it's still Dusk.",
      ...TRY_AGAIN,
    ])
    expect(
      said({ kind: "add", palette: dusk, hex: "#d9542b" }, unreachable)
    ).toEqual([
      "Couldn't add #D9542B to Dusk",
      "The colour wasn't saved, so Dusk is as it was.",
      ...TRY_AGAIN,
    ])
    expect(
      said({ kind: "remove", palette: sumi, index: 1 }, unreachable)
    ).toEqual([
      "Couldn't remove #4A4740 from Sumi",
      "The change wasn't saved, so the colour is still in Sumi.",
      ...TRY_AGAIN,
    ])
    expect(said({ kind: "delete", palette: sumi }, unreachable)).toEqual([
      "Couldn't delete Sumi",
      "The change wasn't saved, so Sumi is still here.",
      ...TRY_AGAIN,
    ])
    expect(
      said({ kind: "reorder", palette: dusk, from: 0, to: 1 }, unreachable)
    ).toEqual([
      "Couldn't move the colour",
      "The change wasn't saved, so Dusk is as it was.",
      ...TRY_AGAIN,
    ])
  })

  test("a palette's name is set apart from the words round it", () => {
    const { title } = paletteFailure(
      { kind: "rename", palette: dusk, name: "Dawn" },
      unreachable
    )
    expect(title).toEqual(["Couldn't rename ", { name: "Dusk" }])
  })

  test("a full palette keeps the rule's words, from the account or this browser", async () => {
    const add = { kind: "add", palette: dusk, hex: "#d9542b" } as const
    const full = [
      "Couldn't add #D9542B to Dusk",
      "A palette holds at most 256 colours.",
      "Remove one you no longer use, or start a new palette for this colour.",
      "start",
    ]
    // Off the wire, the words are in the error's data and its message is the
    // server's log line.
    const refused = new ConvexError(PALETTE_FULL)
    refused.message = `[CONVEX M(palettes:addColor)] ${PALETTE_FULL}`
    expect(said(add, refused)).toEqual(full)

    const local = createLocalPalettes({ getItem: () => null, setItem() {} })
    const id = await local.create(
      "Dusk",
      Array.from({ length: MAX_PALETTE_COLORS }, () => "#111111")
    )
    const error = await local.addColor(id, "#d9542b").catch((thrown) => thrown)
    expect(said(add, error)).toEqual(full)
  })

  test("signed out, it says so rather than asking for a first sign-in", () => {
    const signedOut = new ConvexError(PALETTES_SIGNED_OUT)
    expect(
      said({ kind: "add", palette: dusk, hex: "#d9542b" }, signedOut)
    ).toEqual([
      "Couldn't save the change to Dusk",
      "You've been signed out, so palette changes can't be kept.",
      "Sign in again, then make the change once more.",
      "sign-in",
    ])
    expect(said({ kind: "create", hex: "#d9542b" }, signedOut)[0]).toBe(
      "Couldn't make a new palette"
    )
  })

  test("a palette deleted elsewhere offers nothing to do again", () => {
    expect(
      said(
        { kind: "rename", palette: dusk, name: "Dawn" },
        new ConvexError(PALETTE_GONE)
      )
    ).toEqual([
      "Couldn't rename Dusk",
      "That palette does not exist.",
      "It was deleted in another tab or on another device.",
      null,
    ])
  })
})

describe("doing a change again", () => {
  function kept(colors: string[]) {
    const storage = new Map<string, string>()
    const store = createLocalPalettes({
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, value),
    })
    return store.create("Dusk", colors).then((id) => ({ store, id }))
  }

  test("takes out the colour it was about, wherever that is by now", async () => {
    const { store, id } = await kept(["#111111", "#222222", "#333333"])
    const change = {
      kind: "remove",
      palette: store.read().palettes[0],
      index: 1,
    } as const
    // The one before it goes first, so the third now stands second.
    await store.removeColorAt(id, 0, "#111111")
    await carryOut(change, store)
    expect(store.read().palettes[0].colors).toEqual(["#333333"])
    // Gone already, it takes nothing else with it.
    await carryOut(change, store)
    expect(store.read().palettes[0].colors).toEqual(["#333333"])
  })

  test("moves the colour it was about", async () => {
    const { store, id } = await kept(["#111111", "#222222", "#333333"])
    const change = {
      kind: "reorder",
      palette: store.read().palettes[0],
      from: 2,
      to: 0,
    } as const
    await store.removeColorAt(id, 0, "#111111")
    await carryOut(change, store)
    expect(store.read().palettes[0].colors).toEqual(["#333333", "#222222"])
  })

  test("a new palette comes back with its id, holding the colour", async () => {
    const { store } = await kept([])
    const id = await carryOut({ kind: "create", hex: "#d9542b" }, store)
    expect(store.read().palettes[1]).toEqual({
      id: id!,
      name: "Untitled palette",
      colors: ["#d9542b"],
    })
  })
})

describe("what takes a failure's place", () => {
  const rename = (palette: typeof dusk, name: string) =>
    ({ kind: "rename", palette, name }) as const

  test("the same thing done to the same palette, or the palette going", () => {
    expect(supersedes(rename(dusk, "Dawn"), rename(dusk, "Noon"))).toBe(true)
    expect(supersedes(rename(sumi, "Dawn"), rename(dusk, "Noon"))).toBe(false)
    expect(
      supersedes(
        { kind: "add", palette: dusk, hex: "#111111" },
        rename(dusk, "Noon")
      )
    ).toBe(false)
    expect(
      supersedes({ kind: "delete", palette: dusk }, rename(dusk, "Noon"))
    ).toBe(true)
    expect(
      supersedes(
        { kind: "create", hex: "#111111" },
        { kind: "create", hex: "#222222" }
      )
    ).toBe(true)
  })
})
