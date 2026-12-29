import { describe, expect, it } from "bun:test"

import { createHeldPresses } from "../../engine/input/held-presses"

describe("held presses", () => {
  it("gives samples to the press the pen is down on, and to no other", () => {
    const presses = createHeldPresses<string>()
    expect(presses.record([0])).toBe(false)

    presses.hold("first")
    expect(presses.record([1])).toBe(true)
    expect(presses.lift()).toBe(true)
    expect(presses.record([2])).toBe(false)
    expect(presses.lift()).toBe(false)

    expect(presses.shift()).toEqual({
      down: "first",
      samples: [1],
      lifted: true,
    })
    expect(presses.first()).toBeUndefined()
  })

  it("takes back only the press the pen is down on", () => {
    const presses = createHeldPresses<string>()
    presses.hold("first")
    presses.lift()
    expect(presses.cancel()).toBe(false)

    presses.hold("second")
    expect(presses.cancel()).toBe(true)
    expect(presses.shift()).toMatchObject({ down: "first" })
    expect(presses.first()).toBeUndefined()
  })

  it("keeps a command its place, with the pen still down before it", () => {
    const presses = createHeldPresses<string>()
    const command = () => {}
    presses.hold("first")
    presses.after(command)
    expect(presses.record([1])).toBe(true)
    expect(presses.cancel()).toBe(true)
    expect(presses.first()).toBe(command)
    expect(presses.lift()).toBe(false)
  })
})
