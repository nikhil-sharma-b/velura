import { describe, expect, test } from "bun:test"

import {
  BUILTIN_VECTOR_BRUSHES,
  type VectorBrush,
} from "../../engine/brush/vector-brush"
import {
  homeSet,
  vectorBrushShelf,
} from "../../features/studio/lib/vector-brush-shelf"

const own = (name: string, from = "Solid"): VectorBrush => ({
  ...BUILTIN_VECTOR_BRUSHES.find((brush) => brush.name === from)!,
  id: `own:${name}`,
  name,
})
const stored = (brush: VectorBrush, set = "My brushes") => ({
  id: brush.id,
  name: brush.name,
  set,
  order: 0,
  brush,
})

const names = (shelf: ReturnType<typeof vectorBrushShelf>) =>
  shelf.map((set) => set.name)

describe("the vector brush shelf", () => {
  test("has the shipped brushes in sets by the mark they make", () => {
    const shelf = vectorBrushShelf([])
    expect(names(shelf)).toEqual(["Pens", "Calligraphy", "Pattern", "Scatter"])
    expect(shelf.flatMap((set) => set.brushes)).toHaveLength(
      BUILTIN_VECTOR_BRUSHES.length
    )
  })

  test("puts the artist's own first, once there are any", () => {
    const shelf = vectorBrushShelf([
      stored(own("My ink")),
      stored(own("My nib"), "Lettering"),
    ])
    expect(names(shelf).slice(0, 3)).toEqual([
      "Lettering",
      "My brushes",
      "Pens",
    ])
    expect(shelf[1].brushes.map((brush) => brush.name)).toEqual(["My ink"])
  })

  test("finds the set a brush is in", () => {
    const mine = own("My ink")
    const shelf = vectorBrushShelf([stored(mine)])
    expect(homeSet(shelf, mine).name).toBe("My brushes")
    const rope = BUILTIN_VECTOR_BRUSHES.find((brush) => brush.name === "Rope")!
    expect(homeSet(shelf, rope).name).toBe("Pattern")
  })

  test("falls back to the shipped brushes of its kind for one since deleted", () => {
    const gone = own("Deleted", "Broad nib")
    expect(homeSet(vectorBrushShelf([]), gone).name).toBe("Calligraphy")
  })
})
