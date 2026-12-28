import { describe, expect, test } from "bun:test"

import { editedLabel } from "@/features/library/lib/edited-label"

const at = (when: string) => new Date(when).getTime()
const NOW = at("2026-12-05T15:00:00")
const label = (when: string) => editedLabel(at(when), NOW)
/** As this machine's language writes a date. */
const date = (when: string, year?: "numeric") =>
  new Date(when).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year,
  })

describe("when a document was edited", () => {
  test("counts minutes, then hours, on the same day", () => {
    expect(label("2026-12-05T14:59:30")).toBe("Edited just now")
    expect(label("2026-12-05T14:59:00")).toBe("Edited 1 minute ago")
    expect(label("2026-12-05T14:01:00")).toBe("Edited 59 minutes ago")
    expect(label("2026-12-05T14:00:00")).toBe("Edited 1 hour ago")
    expect(label("2026-12-05T13:00:00")).toBe("Edited 2 hours ago")
  })

  test("goes by the calendar from there", () => {
    expect(label("2026-12-04T23:00:00")).toBe("Edited yesterday")
    expect(label("2026-12-04T00:00:00")).toBe("Edited yesterday")
    expect(label("2026-12-03T23:59:00")).toBe("Edited 2 days ago")
    expect(label("2026-11-29T01:00:00")).toBe("Edited 6 days ago")
  })

  test("still counts minutes just after midnight", () => {
    const now = at("2026-12-05T00:10:00")
    expect(editedLabel(at("2026-12-04T23:50:00"), now)).toBe(
      "Edited 20 minutes ago"
    )
  })

  test("is a date after a week, with its year when that is another", () => {
    expect(label("2026-11-28T13:00:00")).toBe(
      `Edited ${date("2026-11-28T13:00")}`
    )
    expect(label("2025-12-05T13:00:00")).toBe(
      `Edited ${date("2025-12-05T13:00", "numeric")}`
    )
  })

  test("is just now for an account whose clock is ahead", () => {
    expect(label("2026-12-05T15:02:00")).toBe("Edited just now")
  })
})
