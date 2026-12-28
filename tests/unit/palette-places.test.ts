import { expect, test } from "bun:test"
import { whereItLives } from "../../features/studio/lib/palette-places"

test("anything not known is taken for a brush, as 10d has it", () => {
  expect(whereItLives("watercolour", "B")).toBe(
    "Brushes live in the brush library: press B, then pick one."
  )
})

test("the brush's key is the one it is bound to, if it has one", () => {
  expect(whereItLives("ink", "⇧P")).toContain("press ⇧P,")
  expect(whereItLives("ink")).toBe(
    "Brushes live in the brush library: take the brush tool, then pick one."
  )
})

test("what lives elsewhere is pointed to there", () => {
  expect(whereItLives("Colour")).toContain("colour picker")
  expect(whereItLives("my palettes")).toContain("colour picker")
  for (const asked of ["save as png", "download", "a link"])
    expect(whereItLives(asked)).toContain("Share & export, at the top right")
  for (const asked of ["paper", "rename", "import a backup"])
    expect(whereItLives(asked)).toContain("the document's card")
  // Two letters could be the start of anything.
  expect(whereItLives("co")).toContain("brush library")
})
