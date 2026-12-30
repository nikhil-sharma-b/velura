import { describe, expect, test } from "bun:test"

import {
  BUILTIN_VECTOR_BRUSHES,
  type ProfileParams,
  type VectorBrush,
} from "../../engine/brush/vector-brush"
import { editorRefusal } from "../../features/studio/lib/tool-settings"
import {
  assignRole,
  byRatio,
  bySquare,
  changedVectorSettings,
  freeName,
  keepsATile,
  reachesBrush,
  roleOf,
  valueAt,
  type VectorSetting,
} from "../../features/studio/lib/vector-brush-draft"

const builtin = (name: string) =>
  BUILTIN_VECTOR_BRUSHES.find((brush) => brush.id === `vector:${name}`)!

const withParams = (
  brush: VectorBrush,
  params: Partial<ProfileParams>
): VectorBrush => ({ ...brush, params: { ...brush.params, ...params } })

const PROFILE: VectorSetting[] = [
  "pressure",
  "pressureCurve",
  "thinning",
  "minWidth",
  "startTaper",
  "endTaper",
  "caps",
  "smoothing",
  "tremor",
  "wiggle",
  "grain",
  "grainPressure",
  "pressureTone",
]

const off = (brush: VectorBrush) =>
  PROFILE.filter((setting) => !reachesBrush(brush, setting))

describe("what reaches a vector brush", () => {
  test("a brush drawn from shapes keeps its own shapes", () => {
    for (const name of ["vine", "leaves"]) {
      const brush = withParams(builtin(name), { pressure: true })
      expect(PROFILE.filter((setting) => reachesBrush(brush, setting))).toEqual(
        ["pressure", "thinning", "smoothing", "grain"]
      )
    }
  })

  test("with pressure off, what it drives is off", () => {
    expect(off(withParams(builtin("fineliner"), { pressure: false }))).toEqual([
      "pressureCurve",
      "thinning",
      "minWidth",
    ])
  })

  test("a nib's edge is its minimum width", () => {
    expect(off(withParams(builtin("broad-nib"), { pressure: true }))).toEqual([
      "minWidth",
    ])
  })
})

describe("what differs from the saved brush", () => {
  const pen = builtin("dip-pen")

  test("a name is not a setting", () => {
    expect(changedVectorSettings(pen, { ...pen, name: "Mine" }).size).toBe(0)
  })

  test("each end's taper, and the nib, are told apart", () => {
    const edited = {
      ...withParams(pen, { taper: { ...pen.params.taper, end: 0.4 } }),
      kind: "calligraphy",
    } as VectorBrush
    expect([...changedVectorSettings(pen, edited)]).toEqual(["endTaper", "nib"])
  })

  test("a shape given its role back has not changed", () => {
    const vine = builtin("vine")
    const shapes = ["a", "b"].map((id) => ({ id, paths: [], line: null }))
    const made = (source: object) =>
      ({
        ...vine,
        pattern: { ...vine.pattern, source: { shapes, made: source } },
      }) as VectorBrush
    const capped = assignRole({}, "b", "end")
    expect([...changedVectorSettings(made({}), made(capped))]).toEqual([
      "shape:b",
    ])
    expect(
      changedVectorSettings(made({}), made(assignRole(capped, "b", "tile")))
        .size
    ).toBe(0)
  })
})

describe("a pattern's shapes", () => {
  const path = { kind: "path" as const, closed: true, nodes: [] }
  const shapes = ["a", "b"].map((id) => ({ id, paths: [path], line: null }))
  const art = { shapes, made: {} }

  test("a shape has one role", () => {
    const made = assignRole(assignRole({}, "a", "start"), "a", "end")
    expect(made).toEqual({ start: [], end: ["a"] })
    expect(roleOf(made, "a")).toBe("end")
    expect(roleOf(made, "b")).toBe("tile")
  })

  test("one has to stay the tile, and the axis is not one", () => {
    expect(keepsATile(art, { start: ["a"] })).toBe(true)
    expect(keepsATile(art, { start: ["a"], end: ["b"] })).toBe(false)
    expect(keepsATile(art, { start: ["a"], axis: { drawn: "b" } })).toBe(false)
  })
})

test("a new brush takes the first free name", () => {
  expect(freeName("Pattern brush", [])).toBe("Pattern brush")
  expect(freeName("Pattern brush", ["Pattern brush", "Pattern brush 2"])).toBe(
    "Pattern brush 3"
  )
})

describe("sliders with a wide range", () => {
  test("by ratio, one is in the middle of the pressure curve", () => {
    const curve = byRatio(0.25, 4)
    expect(curve.toPosition(1)).toBeCloseTo(0.5)
    expect(curve.fromPosition(0)).toBeCloseTo(0.25)
    expect(curve.fromPosition(1)).toBeCloseTo(4)
  })

  test("by the square, nothing is at the start and small values are fine", () => {
    const curve = bySquare(10)
    expect(curve.toPosition(0)).toBe(0)
    expect(curve.fromPosition(0.1)).toBeCloseTo(0.1)
  })

  test("the smallest move takes a whole step, either way, within range", () => {
    const curve = byRatio(0.05, 10)
    const at = (value: number) => ({ value, min: 0.05, max: 10, step: 0.01 })
    const here = curve.toPosition(0.05)
    expect(valueAt(curve, here + 0.001, at(0.05))).toBe(0.06)
    expect(valueAt(curve, curve.toPosition(0.5) - 0.0001, at(0.5))).toBe(0.49)
    expect(valueAt(curve, 0, at(0.05))).toBe(0.05)
  })
})

test("the editor opens for the vector brush, not for the other vector tools", () => {
  expect(editorRefusal("pressure")).toBeNull()
  expect(editorRefusal("brush")).toBeNull()
  expect(editorRefusal("rectangle")).toBe("Vector tool")
  expect(editorRefusal("eraser")).toBe("Eraser")
})
