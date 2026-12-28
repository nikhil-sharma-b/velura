import { describe, expect, test } from "bun:test"

import { sharedLabel } from "../../features/studio/lib/share-link"

const NOW = new Date(2026, 0, 29, 15, 30)
const label = (at: Date) => sharedLabel(at.getTime(), NOW.getTime())

describe("when a painting was shared", () => {
  test("is by day and clock time in the last week", () => {
    expect(label(new Date(2026, 0, 29, 14, 32))).toBe("Shared today 14:32")
    expect(label(new Date(2026, 0, 28, 9, 5))).toBe("Shared yesterday 09:05")
    // Sunday 25 January 2026.
    expect(label(new Date(2026, 0, 25, 11, 0))).toBe("Shared Sunday 11:00")
  })

  test("is by date before that, with the year when it is another", () => {
    expect(label(new Date(2026, 0, 4, 11, 0))).toMatch(/^Shared .*4.* 11:00$/)
    expect(label(new Date(2024, 0, 29, 11, 0))).toMatch(/^Shared .*2024$/)
    // New Year's Eve a few days on is still last week.
    expect(
      sharedLabel(
        new Date(2025, 11, 31, 18, 0).getTime(),
        new Date(2026, 0, 2, 9, 0).getTime()
      )
    ).toBe("Shared Wednesday 18:00")
  })
})
