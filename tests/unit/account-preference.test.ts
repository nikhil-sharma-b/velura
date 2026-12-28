import { afterAll, beforeEach, describe, expect, test } from "bun:test"

import { createAccountPreference } from "../../features/commands/lib/account-preference"
import { settingsSync } from "../../features/commands/lib/settings-sync"

const entries = new Map<string, string>()
const original = globalThis.localStorage
afterAll(() => {
  globalThis.localStorage = original
})

beforeEach(() => {
  entries.clear()
  globalThis.localStorage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
    removeItem: (key: string) => void entries.delete(key),
  } as Storage
})

/** As the page makes it when it loads: what outlives a reload is in storage. */
const load = () =>
  createAccountPreference<string>({
    key: "test",
    parse: (stored) => stored ?? "",
    format: (value) => value || null,
  })

/** An account whose every answer is given by hand. */
function account() {
  const sent: string[] = []
  const answers: { yes(): Promise<void>; no(): Promise<void> }[] = []
  const send = (value: string) => {
    sent.push(value)
    return new Promise<void>((resolve, reject) => {
      answers.push({
        yes: async () => (resolve(), await Bun.sleep(0)),
        no: async () => (reject(new Error("no")), await Bun.sleep(0)),
      })
    })
  }
  return { sent, answers, send }
}

describe("a preference kept with the account", () => {
  test("a choice the account never confirmed is sent after a reload", async () => {
    const before = account()
    const first = load()
    first.connect(before.send)
    first.write("a")
    expect(before.sent).toEqual(["a"])

    const after = account()
    const second = load()
    second.connect(after.send)
    expect(after.sent).toEqual(["a"])
    // What the account still has gives way to it meanwhile.
    second.settle("old")
    expect(second.read()).toBe("a")
    await after.answers[0].yes()
    second.settle("a")

    const third = account()
    load().connect(third.send)
    expect(third.sent).toEqual([])
  })

  test("turned away, it stays here and goes again when asked", async () => {
    const { sent, answers, send } = account()
    const preference = load()
    preference.connect(send)
    preference.write("a")
    await answers[0].no()
    preference.settle("old")
    expect(preference.read()).toBe("a")
    preference.retry()
    expect(sent).toEqual(["a", "a"])
    await answers[1].yes()
    preference.retry()
    expect(sent).toHaveLength(2)
    preference.settle("from elsewhere")
    expect(preference.read()).toBe("from elsewhere")
  })

  test("the last of several choices is the one that is kept", async () => {
    const { sent, answers, send } = account()
    const preference = load()
    preference.connect(send)
    preference.write("a")
    preference.write("b")
    await answers[0].no()
    preference.settle("a")
    expect(preference.read()).toBe("b")
    await answers[1].yes()
    expect(sent).toEqual(["a", "b"])
    preference.settle("c")
    expect(preference.read()).toBe("c")
  })

  test("a claim turned away is made again, not replaced by a plain send", async () => {
    const { sent, send } = account()
    const preference = load()
    preference.write("mine")
    preference.connect(send)
    let tries = 0
    const claim = async (local: string) => {
      if (tries++ === 0) throw new Error("no")
      return `${local} and theirs`
    }
    preference.settle("theirs", claim)
    await Bun.sleep(0)
    expect(preference.read()).toBe("mine")
    preference.retry()
    await Bun.sleep(0)
    expect(preference.read()).toBe("mine and theirs")
    expect(sent).toEqual([])
  })

  test("an answer that comes after sign-out brings nothing back", async () => {
    const { answers, send } = account()
    const preference = load()
    preference.connect(send)
    preference.write("a")
    preference.connect(null)
    preference.forget()
    expect(preference.read()).toBe("")
    await answers[0].yes()
    expect(preference.read()).toBe("")
    expect([...entries]).toEqual([])
  })
})

describe("how the settings stand with the account", () => {
  const settled = ["settled", "settled", "settled"] as const

  test("is loading until they arrive, then synced", () => {
    const at = { phases: settled, stalled: false }
    expect(settingsSync({ ...at, arrived: false })).toBe("loading")
    expect(settingsSync({ ...at, arrived: true })).toBe("synced")
  })

  test("is saving while any is on its way", () => {
    const phases = ["settled", "sending", "settled"] as const
    expect(settingsSync({ arrived: true, phases, stalled: false })).toBe(
      "saving"
    )
  })

  test("has failed once one is turned away or has waited too long", () => {
    const refused = ["sending", "refused", "settled"] as const
    for (const arrived of [true, false]) {
      expect(settingsSync({ arrived, phases: refused, stalled: false })).toBe(
        "failed"
      )
      expect(settingsSync({ arrived, phases: settled, stalled: true })).toBe(
        "failed"
      )
    }
  })
})
