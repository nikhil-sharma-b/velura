import { describe, expect, test } from "bun:test"

import { readNumber, writeNumber } from "../../features/studio/lib/number-text"

describe("a number in its field", () => {
  test("a signed one says which way it goes, and nothing goes neither", () => {
    expect(writeNumber(12, 0, true)).toBe("+12")
    expect(writeNumber(-12, 0, true)).toBe("\u221212")
    expect(writeNumber(0, 0, true)).toBe("0")
    expect(writeNumber(0.2, 0, true)).toBe("0")
    expect(writeNumber(-0.2, 0, true)).toBe("0")
  })

  test("any other is only the number, to the decimals it is given", () => {
    expect(writeNumber(12, 1)).toBe("12")
    expect(writeNumber(12.34, 1)).toBe("12.3")
    expect(writeNumber(-3, 0)).toBe("-3")
  })

  test("reads back what it wrote, and what a keyboard types", () => {
    for (const value of [-180, -1, 0, 20])
      expect(readNumber(writeNumber(value, 0, true))).toBe(value)
    expect(readNumber(" -45 ")).toBe(-45)
    expect(readNumber("+7.5")).toBe(7.5)
    expect(readNumber("")).toBeNaN()
    expect(readNumber("soft")).toBeNaN()
  })
})
