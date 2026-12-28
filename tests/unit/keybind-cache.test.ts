import { afterAll, beforeEach, describe, expect, test } from "bun:test"

import {
  keybindPreference,
  writeKeybindOverrides,
} from "../../features/commands/hooks/use-keybind-overrides"
import type { KeybindOverrides } from "../../features/commands/lib/overrides"

const { connect, forget, read, settle, unclaimed } = keybindPreference

const entries = new Map<string, string>()
const original = globalThis.localStorage
afterAll(() => {
  globalThis.localStorage = original
})
globalThis.localStorage = {
  getItem: (key: string) => entries.get(key) ?? null,
  setItem: (key: string, value: string) => void entries.set(key, value),
  removeItem: (key: string) => void entries.delete(key),
} as Storage

beforeEach(() => {
  connect(null)
  forget()
  // The files share one process, and a choice made in another with no storage
  // is still held in memory: writing one over it and clearing that forgets it.
  writeKeybindOverrides({})
  entries.clear()
})

describe("keybind cache", () => {
  test("overrides made signed out are claimable", () => {
    writeKeybindOverrides({ "tool.brush": ["q"] })
    expect(unclaimed()).toEqual({ "tool.brush": ["q"] })
  })

  test("signed in, edits go to the account and are never claimed again", () => {
    const sent: unknown[] = []
    connect((overrides) => sent.push(overrides))
    writeKeybindOverrides({ "tool.brush": ["q"] })
    expect(sent).toEqual([{ "tool.brush": ["q"] }])
    expect(unclaimed()).toBeNull()
  })

  test("a mirrored account is not claimed back, until edited signed out", () => {
    settle({ "tool.brush": ["q"] })
    expect(read()).toEqual({ "tool.brush": ["q"] })
    expect(unclaimed()).toBeNull()
    writeKeybindOverrides({ "tool.brush": ["w"] })
    expect(unclaimed()).toEqual({ "tool.brush": ["w"] })
  })

  test("mirroring the account does not echo it back", () => {
    const sent: unknown[] = []
    connect((overrides) => sent.push(overrides))
    settle({ "tool.brush": ["q"] })
    expect(sent).toEqual([])
  })

  test("signing in joins what was made signed out to the account's", async () => {
    writeKeybindOverrides({ "tool.brush": ["q"] })
    const joined = { "tool.brush": ["q"], "history.undo": ["mod+u"] }
    const claimed: KeybindOverrides[] = []
    connect(() => {
      throw new Error("claimed, not replaced")
    })
    settle({ "history.undo": ["mod+u"] }, async (local) => {
      claimed.push(local)
      return joined
    })
    await Bun.sleep(0)
    expect(claimed).toEqual([{ "tool.brush": ["q"] }])
    expect(read()).toEqual(joined)
    expect(unclaimed()).toBeNull()
  })

  test("signing out forgets the account's mirror but keeps local overrides", () => {
    settle({ "tool.brush": ["q"] })
    forget()
    expect(entries.has("velura.keybinds")).toBe(false)
    writeKeybindOverrides({ "tool.brush": ["w"] })
    forget()
    expect(unclaimed()).toEqual({ "tool.brush": ["w"] })
  })
})
