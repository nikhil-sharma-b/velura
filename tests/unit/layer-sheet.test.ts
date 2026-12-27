import { describe, expect, test } from "bun:test"

import { blendModes, type LayerSummary } from "../../engine"
import { BLEND_GROUPS } from "../../features/studio/lib/blend-groups"
import { filterRefusal } from "../../features/studio/lib/filter-refusal"
import { dropAt, ROW_HEIGHT } from "../../features/studio/lib/layer-drop"
import { layerRows } from "../../features/studio/lib/layer-tree"

const layer = (id: string, extra: object = {}) =>
  ({
    id,
    kind: "raster",
    name: id,
    visible: true,
    locked: false,
    ...extra,
  }) as unknown as LayerSummary
const group = (id: string, children: LayerSummary[], extra: object = {}) =>
  layer(id, { kind: "group", children, ...extra })

/** Bottom to top, as the engine has them: Paper, then Sky over it, then Top. */
const TREE = [
  layer("Paper"),
  group("Sky", [layer("Glow"), layer("Sun")]),
  layer("Top"),
]
const NONE: ReadonlySet<string> = new Set()
const ROWS = layerRows(TREE, NONE)

describe("the rows of the layer sheet", () => {
  test("run top first, with a group's under it", () => {
    expect(
      ROWS.map((row) => [row.layer.id, row.depth, row.parentId, row.index])
    ).toEqual([
      ["Top", 0, null, 2],
      ["Sky", 0, null, 1],
      ["Sun", 1, "Sky", 1],
      ["Glow", 1, "Sky", 0],
      ["Paper", 0, null, 0],
    ])
  })

  test("leave out what a closed group holds", () => {
    const rows = layerRows(TREE, new Set(["Sky"]))
    expect(rows.map((row) => row.layer.id)).toEqual(["Top", "Sky", "Paper"])
  })

  test("say what hides a layer: its own eye before its group's", () => {
    const rows = layerRows(
      [
        group("out", [layer("in"), layer("off", { visible: false })], {
          visible: false,
        }),
        layer("on"),
      ],
      NONE
    )
    expect(rows.map((row) => [row.layer.id, row.hiddenBy])).toEqual([
      ["on", false],
      ["out", "self"],
      ["off", "self"],
      ["in", "group"],
    ])
  })
})

describe("where a dragged layer lands", () => {
  /** So far down a row, counted from the top of the list. */
  const over = (id: string, row: number, fraction: number, rows = ROWS) =>
    dropAt(rows, id, (row + fraction) * ROW_HEIGHT)

  test("over or under a row, beside it", () => {
    expect(over("Top", 4, 0.8)).toEqual({
      parentId: null,
      index: 0,
      into: null,
      line: 5,
      depth: 0,
    })
    expect(over("Paper", 0, 0.2)).toMatchObject({ index: 2, line: 0 })
    expect(over("Paper", 3, 0.2)).toMatchObject({
      parentId: "Sky",
      index: 1,
      line: 3,
      depth: 1,
    })
  })

  test("over the middle of a group, in it and on top", () => {
    expect(over("Top", 1, 0.5)).toMatchObject({
      parentId: "Sky",
      index: 2,
      into: "Sky",
    })
    expect(over("Top", 1, 0.3)).toMatchObject({ into: "Sky" })
  })

  test("under an open group's row, over the first layer in it", () => {
    expect(over("Top", 1, 0.9)).toMatchObject({
      parentId: "Sky",
      index: 2,
      into: null,
      line: 2,
      depth: 1,
    })
    const closed = layerRows(TREE, new Set(["Sky"]))
    expect(over("Top", 1, 0.9, closed)).toMatchObject({
      parentId: null,
      index: 1,
      line: 2,
      depth: 0,
    })
  })

  test("past the last row, under everything and out of any group", () => {
    const rows = layerRows([group("g", [layer("a"), layer("b")])], NONE)
    expect(dropAt(rows, "b", 400)).toEqual({
      parentId: null,
      index: 0,
      into: null,
      line: 3,
      depth: 0,
    })
  })

  test("nowhere, where nothing would change", () => {
    // On itself, on either side of itself, and at the end it is already at.
    for (const [row, fraction] of [
      [0, 0.5],
      [1, 0.1],
    ])
      expect(over("Top", row, fraction)).toBeNull()
    expect(over("Glow", 2, 0.9)).toBeNull()
    expect(over("Paper", 9, 0)).toBeNull()
    // The top layer in a group is already where dropping it in puts it.
    expect(over("Sun", 1, 0.5)).toBeNull()
  })

  test("never in itself", () => {
    for (const row of [1, 2, 3]) expect(over("Sky", row, 0.4)).toBeNull()
    expect(over("Sky", 0, 0.2)).toMatchObject({ index: 2, line: 0 })
  })
})

describe("why a layer can't take a filter", () => {
  const reason = (of: LayerSummary, empty = false) =>
    filterRefusal(of, empty)?.reason

  test("in a word, or nothing where it can", () => {
    expect(reason(layer("Sun"))).toBeUndefined()
    expect(reason(group("Sky", []))).toBe("Group")
    expect(reason(layer("Shapes", { kind: "vector" }))).toBe("Vector")
    expect(reason(layer("Photo", { image: {} }))).toBe("Image")
    expect(reason(layer("Branches", { locked: true }))).toBe("Locked")
    expect(reason(layer("Wash", { visible: false }))).toBe("Hidden")
    expect(reason(layer("Glow"), true)).toBe("Empty")
  })

  test("and what to do about it, by the layer's name", () => {
    expect(filterRefusal(layer("Glow"), true)).toEqual({
      reason: "Empty",
      wrong: "Nothing on Glow yet",
      todo: "paint first",
    })
  })
})

test("the blend list has every mode, once", () => {
  expect(BLEND_GROUPS.flat().toSorted()).toEqual(
    (Object.keys(blendModes) as (keyof typeof blendModes)[]).toSorted()
  )
})
