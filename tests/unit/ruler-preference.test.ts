import { afterAll, beforeEach, describe, expect, test } from "bun:test"

import {
  readRulersVisible,
  rulerPreference,
  writeRulersVisible,
} from "../../features/studio/lib/ruler-preference"

const { connect, forget, settle, unclaimed } = rulerPreference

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
  writeRulersVisible(false)
  entries.clear()
})

describe("ruler preference", () => {
  test("is off until chosen", () => {
    expect(readRulersVisible()).toBe(false)
  })

  test("a choice is kept on this device, as a reload would read it", () => {
    writeRulersVisible(true)
    expect(readRulersVisible()).toBe(true)
    writeRulersVisible(false)
    expect(readRulersVisible()).toBe(false)
  })

  test("signed in, a choice also goes to the account", () => {
    const sent: boolean[] = []
    connect((visible) => sent.push(visible))
    writeRulersVisible(true)
    expect(sent).toEqual([true])
  })

  test("the account's choice is mirrored here without being sent back", () => {
    const sent: boolean[] = []
    connect((visible) => sent.push(visible))
    settle(true)
    expect(readRulersVisible()).toBe(true)
    expect(sent).toEqual([])
  })

  test("a choice made signed out is claimable; a mirrored or sent one is not", () => {
    writeRulersVisible(true)
    expect(unclaimed()).toBe(true)
    settle(false)
    expect(readRulersVisible()).toBe(false)
    expect(unclaimed()).toBeNull()
    connect(() => {})
    writeRulersVisible(false)
    expect(unclaimed()).toBeNull()
  })

  test("signing out forgets the account's choice, not this device's own", () => {
    settle(true)
    forget()
    expect(readRulersVisible()).toBe(false)
    expect(unclaimed()).toBeNull()
    writeRulersVisible(true)
    forget()
    expect(readRulersVisible()).toBe(true)
  })

  test("unreadable storage is no rulers, and nothing breaks", () => {
    entries.set("velura.rulers", "not json")
    expect(readRulersVisible()).toBe(false)
  })
})
