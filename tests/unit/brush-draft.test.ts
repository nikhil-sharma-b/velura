import { describe, expect, test } from "bun:test"

import {
  type Brush,
  DEFAULT_BLOT,
  DEFAULT_BRUSH,
  DEFAULT_FLUID,
  validateBrushMedium,
} from "../../engine/brush/brush"
import { type Modulator, validateDynamics } from "../../engine/brush/dynamics"
import {
  brushCommand,
  type BrushEdit,
  type BrushSetting,
  changedMappings,
  changedSettings,
  convertLegacyScatter,
  editBrush,
  featherOf,
  hardnessOf,
  isBrushEdited,
  legacyScatterMappings,
  MAX_FEATHER,
  newModulator,
  type Paint,
  paintEdit,
  paintOf,
} from "../../features/studio/lib/brush-draft"
import { texturesOf } from "../../features/studio/lib/use-brush-in-hand"

function saved(): Brush {
  return structuredClone(DEFAULT_BRUSH)
}

describe("the working brush an editor holds", () => {
  test("an edit leaves the brush it came from untouched", () => {
    const original = saved()
    const edited = editBrush(original, { shape: { radius: 40 } })
    expect(edited.shape.radius).toBe(40)
    expect(original.shape.radius).toBe(DEFAULT_BRUSH.shape.radius)
    // Only the named field moves; the rest of the section comes with it.
    expect(edited.shape.spacing).toBe(original.shape.spacing)
    expect(edited.id).toBe(original.id)
  })

  test("grain arrives whole and can be taken away again", () => {
    const grained = editBrush(saved(), {
      grain: { textureId: "paper", scale: 2, depth: 0.5, movement: 0 },
    })
    expect(grained.grain).toEqual({
      textureId: "paper",
      scale: 2,
      depth: 0.5,
      movement: 0,
    })
    const smooth = editBrush(grained, { grain: null })
    // Absent rather than present-and-null: a brush is the JSON it round-trips
    // as, and a null grain is not a field the engine's model has.
    expect("grain" in smooth).toBe(false)
  })

  test("an edited brush is dirty against the one that was saved", () => {
    const original = saved()
    expect(isBrushEdited(original, structuredClone(original))).toBe(false)
    expect(
      isBrushEdited(original, editBrush(original, { shape: { angle: 0.25 } }))
    ).toBe(true)
    // A field set back to what it was is not an edit, however it got there.
    const returned = editBrush(
      editBrush(original, { shape: { angle: 0.25 } }),
      { shape: { angle: DEFAULT_BRUSH.shape.angle } }
    )
    expect(isBrushEdited(original, returned)).toBe(false)
  })

  test("dynamics are compared by what they say, not by identity", () => {
    const modulator: Modulator = {
      source: "pressure",
      target: "size",
      range: [0.1, 1],
      mix: "multiply",
    }
    const original = editBrush(saved(), { dynamics: [modulator] })
    const copy = editBrush(original, { dynamics: [{ ...modulator }] })
    expect(isBrushEdited(original, copy)).toBe(false)
    const moved = editBrush(original, {
      dynamics: [{ ...modulator, range: [0.5, 1] }],
    })
    expect(isBrushEdited(original, moved)).toBe(true)
  })

  test("the command carries every field, so the engine holds the whole brush", () => {
    const brush = editBrush(saved(), {
      shape: {
        radius: 12,
        feather: 3,
        roundness: 0.4,
        angle: 0.1,
        spacing: 0.5,
      },
      rendering: { opacity: 0.6, flow: 0.3, accumulation: "buildup" },
    })
    expect(brushCommand(brush)).toEqual({
      type: "setBrush",
      id: brush.id,
      name: brush.name,
      radius: 12,
      feather: 3,
      roundness: 0.4,
      angle: 0.1,
      spacing: 0.5,
      opacity: 0.6,
      flow: 0.3,
      accumulation: "buildup",
      tipTextureId: null,
      tipSelection: null,
      grain: null,
      color: null,
      scatter: null,
      wet: null,
      fluid: null,
      blot: null,
      dynamics: [],
    })
  })

  test("wet is turned on and off, and reaches the engine either way", () => {
    const wet = editBrush(saved(), { rendering: { wet: { pickup: 0.5 } } })
    expect(wet.rendering.wet).toEqual({ pickup: 0.5 })
    expect(brushCommand(wet).wet).toEqual({ pickup: 0.5 })
    // Another control's edit leaves it wet.
    expect(editBrush(wet, { rendering: { flow: 0.2 } }).rendering.wet).toEqual({
      pickup: 0.5,
    })

    const dry = editBrush(wet, { rendering: { wet: null } })
    expect("wet" in dry.rendering).toBe(false)
    expect(isBrushEdited(saved(), dry)).toBe(false)
    expect(brushCommand(dry).wet).toBe(null)
  })

  test("a fluid brush reaches the engine fluid, and a plain one says it is not", () => {
    const fluid = { ...DEFAULT_FLUID, water: 0.7 }
    const brush = saved()
    brush.rendering.fluid = fluid
    expect(brushCommand(brush).fluid).toEqual(fluid)
    // Another control's edit leaves it fluid.
    expect(
      editBrush(brush, { rendering: { flow: 0.2 } }).rendering.fluid
    ).toEqual(fluid)
    expect(brushCommand(saved()).fluid).toBe(null)
  })

  test("fluid is turned on and off, and off is the brush it was", () => {
    const original = editBrush(saved(), {
      rendering: { opacity: 0.6, accumulation: "buildup" },
    })
    const fluid = editBrush(original, {
      rendering: { fluid: { ...DEFAULT_FLUID } },
    })
    expect(fluid.rendering.fluid).toEqual(DEFAULT_FLUID)
    expect(fluid.rendering.fluid).not.toBe(DEFAULT_FLUID)
    // One setting moves and the other four stay.
    const wetter = editBrush(fluid, {
      rendering: { fluid: { ...fluid.rendering.fluid!, water: 0.9 } },
    })
    expect(wetter.rendering.fluid).toEqual({ ...DEFAULT_FLUID, water: 0.9 })
    expect(brushCommand(wetter).fluid).toEqual({ ...DEFAULT_FLUID, water: 0.9 })

    const plain = editBrush(wetter, { rendering: { fluid: null } })
    expect("fluid" in plain.rendering).toBe(false)
    expect(isBrushEdited(original, plain)).toBe(false)
    expect(brushCommand(plain).fluid).toBe(null)
  })

  test("a blot brush reaches the engine a blot, and a plain one says it is not", () => {
    const blot = editBrush(saved(), {
      rendering: { blot: { ...DEFAULT_BLOT } },
    })
    expect(brushCommand(blot).blot).toEqual(DEFAULT_BLOT)
    expect(brushCommand(saved()).blot).toBe(null)
    const plain = editBrush(blot, { rendering: { blot: null } })
    expect("blot" in plain.rendering).toBe(false)
    expect(isBrushEdited(saved(), plain)).toBe(false)
  })

  test("a brush made a blot is neither wet nor fluid, and either takes blot off", () => {
    const fluid = editBrush(saved(), {
      rendering: { fluid: { ...DEFAULT_FLUID } },
    })
    const blot = editBrush(fluid, { rendering: { blot: { ...DEFAULT_BLOT } } })
    expect("fluid" in blot.rendering).toBe(false)
    expect(blot.rendering.blot).toEqual(DEFAULT_BLOT)
    expect(() => validateBrushMedium(blot.rendering)).not.toThrow()
    const wet = editBrush(saved(), { rendering: { wet: { pickup: 0.5 } } })
    expect(
      "wet" in
        editBrush(wet, { rendering: { blot: { ...DEFAULT_BLOT } } }).rendering
    ).toBe(false)

    expect(
      "blot" in
        editBrush(blot, { rendering: { fluid: { ...DEFAULT_FLUID } } })
          .rendering
    ).toBe(false)
    expect(
      "blot" in
        editBrush(blot, { rendering: { wet: { pickup: 0.5 } } }).rendering
    ).toBe(false)
  })

  test("a brush made fluid is no longer wet, and one made wet no longer fluid", () => {
    const wet = editBrush(saved(), { rendering: { wet: { pickup: 0.5 } } })
    const fluid = editBrush(wet, { rendering: { fluid: { ...DEFAULT_FLUID } } })
    expect("wet" in fluid.rendering).toBe(false)
    expect(fluid.rendering.fluid).toEqual(DEFAULT_FLUID)
    expect(() => validateBrushMedium(fluid.rendering)).not.toThrow()

    const wetAgain = editBrush(fluid, { rendering: { wet: { pickup: 0.3 } } })
    expect("fluid" in wetAgain.rendering).toBe(false)
    expect(wetAgain.rendering.wet).toEqual({ pickup: 0.3 })
    expect(() => validateBrushMedium(wetAgain.rendering)).not.toThrow()

    // Fluid off and wet back in one edit, as the editor restores a wet brush.
    const restored = editBrush(fluid, {
      rendering: { fluid: null, wet: { pickup: 0.5 } },
    })
    expect(isBrushEdited(wet, restored)).toBe(false)
  })

  test("scatter travels with the brush, and a brush without it clears it", () => {
    const scattered = {
      ...saved(),
      scatter: { amount: 3, count: 4, axes: "both" as const },
    }
    expect(brushCommand(scattered).scatter).toEqual({
      amount: 3,
      count: 4,
      axes: "both",
    })
    expect(brushCommand(saved()).scatter).toBe(null)
  })

  test("a texture the brush no longer names is cleared, not left behind", () => {
    const textured = editBrush(saved(), {
      shape: { tipTextureId: "charcoal" },
      grain: { textureId: "paper", scale: 1, depth: 0.4, movement: 0.2 },
    })
    const command = brushCommand(textured)
    expect(command.tipTextureId).toBe("charcoal")
    expect(command.grain).toEqual({
      textureId: "paper",
      scale: 1,
      depth: 0.4,
      movement: 0.2,
    })
    expect(
      brushCommand(editBrush(textured, { shape: { tipTextureId: null } }))
        .tipTextureId
    ).toBe(null)
  })

  test("a new mapping is one the engine will accept", () => {
    // Offset targets take add, scaling targets take multiply: a mapping the
    // artist adds must never be one `validateDynamics` throws on.
    expect(newModulator("size")).toEqual({
      source: "pressure",
      target: "size",
      range: [0, 1],
      mix: "multiply",
    })
    expect(newModulator("scatter").mix).toBe("multiply")
    expect(newModulator("angle").mix).toBe("add")
    expect(newModulator("hue").mix).toBe("add")
    for (const target of ["size", "scatter", "angle", "hue", "flow"] as const)
      expect(() => validateDynamics([newModulator(target)])).not.toThrow()
  })

  test("a field a control had nothing to say about is left alone", () => {
    // A control that owns one property builds its patch from state that may
    // hold nothing yet; an explicit undefined must not erase what is there.
    const brush = editBrush(saved(), { shape: { radius: undefined } })
    expect(brush.shape.radius).toBe(DEFAULT_BRUSH.shape.radius)
  })

  test("a brush is unedited however its fields came to be in that order", () => {
    // A brush stored with its tip named before its spacing, against the same
    // brush after the editor took the tip off and put it back — which leaves
    // the key at the end. Identical brushes; different text.
    const stored: Brush = {
      ...saved(),
      shape: {
        radius: 6,
        feather: 1,
        tipTextureId: "charcoal",
        roundness: 1,
        angle: 0,
        spacing: 0.25,
      },
    }
    const rebuilt = editBrush(
      editBrush(stored, { shape: { tipTextureId: null } }),
      { shape: { tipTextureId: "charcoal" } }
    )
    expect(JSON.stringify(rebuilt)).not.toBe(JSON.stringify(stored))
    expect(isBrushEdited(stored, rebuilt)).toBe(false)
  })

  test("a key holding nothing is the same as no key at all", () => {
    // The engine builds its brush by spreading a patch, and a copy made
    // elsewhere can carry an optional field as an explicit undefined. Calling
    // that an edit would light Save on a brush nobody had touched.
    const brush = saved()
    const withEmptyKey: Brush = {
      ...brush,
      shape: { ...brush.shape, tipTextureId: undefined },
    }
    expect("tipTextureId" in withEmptyKey.shape).toBe(true)
    expect(isBrushEdited(brush, withEmptyKey)).toBe(false)
  })

  test("hardness and feather are two readings of one edge", () => {
    expect(hardnessOf(0)).toBe(1)
    expect(hardnessOf(MAX_FEATHER)).toBe(0)
    expect(featherOf(1)).toBe(0)
    expect(featherOf(0)).toBe(MAX_FEATHER)
    // The round trip is what the slider depends on: a hardness set and read
    // back must be the hardness that was set.
    for (const hardness of [0, 0.25, 0.5, 0.75, 1])
      expect(hardnessOf(featherOf(hardness))).toBeCloseTo(hardness, 6)
    // A brush from elsewhere may carry a softer edge than the slider spans.
    expect(hardnessOf(MAX_FEATHER * 4)).toBe(0)
  })
})

describe("scatter and colour sections", () => {
  test("a scatter that throws nothing is no scatter section at all", () => {
    const scattered = editBrush(saved(), {
      scatter: { amount: 2, count: 3, axes: "both" },
    })
    expect(scattered.scatter).toEqual({ amount: 2, count: 3, axes: "both" })
    const undone = editBrush(scattered, {
      scatter: { amount: 0, count: 1, axes: "across" },
    })
    expect("scatter" in undone).toBe(false)
    expect(isBrushEdited(saved(), undone)).toBe(false)
  })

  test("unit colour scales are no colour section at all", () => {
    const tinted = editBrush(saved(), {
      color: { hue: 0.2, saturation: 1, lightness: 1 },
    })
    expect(tinted.color).toEqual({ hue: 0.2, saturation: 1, lightness: 1 })
    const undone = editBrush(tinted, {
      color: { hue: 1, saturation: 1, lightness: 1 },
    })
    expect("color" in undone).toBe(false)
  })

  test("both reach the engine", () => {
    const brush = editBrush(saved(), {
      scatter: { amount: 1, count: 2, axes: "across" },
      color: { hue: 0.5, saturation: 0, lightness: 1 },
    })
    expect(brushCommand(brush)).toMatchObject({
      scatter: { amount: 1, count: 2, axes: "across" },
      color: { hue: 0.5, saturation: 0, lightness: 1 },
    })
  })
})

describe("scatter mappings from before scatter had an amount", () => {
  const legacy = (mix: Modulator["mix"], range: [number, number]) =>
    ({ source: "random", target: "scatter", mix, range }) as Modulator

  test("are the offsets on a brush with nothing to scale", () => {
    const brush = { ...saved(), dynamics: [legacy("add", [0, 2])] }
    expect(legacyScatterMappings(brush)).toEqual([0])
    // A multiply is the model as it is now, and an amount makes any mix live.
    const scaled = { ...saved(), dynamics: [legacy("multiply", [0, 1])] }
    expect(legacyScatterMappings(scaled)).toEqual([])
    const live = {
      ...brush,
      scatter: { amount: 1, count: 1, axes: "across" as const },
    }
    expect(legacyScatterMappings(live)).toEqual([])
  })

  test("convert to an amount and scales that throw the dabs as far", () => {
    const brush = {
      ...saved(),
      dynamics: [
        {
          ...legacy("add", [0, 2]),
          curve: [
            { x: 0, y: 0.5 },
            { x: 1, y: 1 },
          ],
        },
        legacy("replace", [1, 0.5]),
        newModulator("size"),
      ],
    } as Brush
    const converted = convertLegacyScatter(brush)
    expect(converted.scatter).toEqual({ amount: 2, count: 1, axes: "across" })
    expect(converted.dynamics[0]).toMatchObject({
      mix: "multiply",
      range: [0, 1],
      curve: [
        { x: 0, y: 0.5 },
        { x: 1, y: 1 },
      ],
    })
    expect(converted.dynamics[1]).toMatchObject({
      mix: "replace",
      range: [0.5, 0.25],
    })
    expect(converted.dynamics[2]).toEqual(newModulator("size"))
    validateDynamics(converted.dynamics)
    expect(legacyScatterMappings(converted)).toEqual([])
  })

  test("a brush with nothing to convert is returned as it was", () => {
    expect(convertLegacyScatter(saved())).toEqual(saved())
  })
})

describe("how a tip with several frames is read", () => {
  const tipped = (tipSelection?: "random" | "sequential") =>
    editBrush(saved(), { shape: { tipTextureId: "splat", tipSelection } })

  test("left unsaid is at random, so saying so is no edit", () => {
    expect(isBrushEdited(tipped(), tipped("random"))).toBe(false)
    expect(isBrushEdited(tipped(), tipped("sequential"))).toBe(true)
  })

  test("is nothing to a round tip, which has none", () => {
    const round = editBrush(tipped("sequential"), {
      shape: { tipTextureId: null },
    })
    expect(isBrushEdited(saved(), round)).toBe(false)
  })
})

describe("the settings that differ from the saved brush", () => {
  const grain = { textureId: "paper", scale: 1, depth: 0.6, movement: 0 }
  const moved = (from: Brush, edit: BrushEdit) => [
    ...changedSettings(from, editBrush(from, edit)),
  ]

  test("are none on a brush that is as it was saved", () => {
    expect(moved(saved(), {})).toEqual([])
  })

  test("are the one that was moved, and only it", () => {
    const grained = editBrush(saved(), { grain })
    const fluid = editBrush(saved(), {
      rendering: { fluid: { ...DEFAULT_FLUID } },
    })
    const cases: [Brush, BrushEdit, BrushSetting][] = [
      [saved(), { shape: { tipTextureId: "charcoal" } }, "tip"],
      [saved(), { shape: { radius: 40 } }, "size"],
      [saved(), { shape: { feather: 5 } }, "hardness"],
      [saved(), { shape: { roundness: 0.4 } }, "roundness"],
      [saved(), { shape: { angle: 0.25 } }, "angle"],
      [saved(), { shape: { spacing: 0.9 } }, "spacing"],
      [
        saved(),
        { scatter: { amount: 2, count: 1, axes: "across" } },
        "scatter.amount",
      ],
      [
        saved(),
        { color: { hue: 0.1, saturation: 1, lightness: 1 } },
        "color.hue",
      ],
      [saved(), { grain }, "paper"],
      [grained, { grain: { ...grain, scale: 3 } }, "grain.scale"],
      [grained, { grain: { ...grain, movement: 1 } }, "grain.movement"],
      [saved(), { rendering: { flow: 0.3 } }, "flow"],
      [saved(), { rendering: { opacity: 0.3 } }, "opacity"],
      [saved(), { rendering: { wet: { pickup: 0.5 } } }, "paint"],
      [
        fluid,
        { rendering: { fluid: { ...DEFAULT_FLUID, bleed: 0.9 } } },
        "fluid.bleed",
      ],
    ]
    for (const [from, edit, setting] of cases)
      expect(moved(from, edit)).toEqual([setting])
  })
})

describe("the mappings that differ from the saved brush", () => {
  const none = { curve: false, range: false, mix: false }
  const size = newModulator("size")
  const flow = newModulator("flow")

  test("say which part of them was changed", () => {
    expect(changedMappings([size, flow], [size, flow])).toEqual([none, none])
    expect(
      changedMappings(
        [size, flow],
        [
          { ...size, range: [0.2, 1] },
          {
            ...flow,
            mix: "replace",
            curve: [
              { x: 0, y: 0.5 },
              { x: 1, y: 1 },
            ],
          },
        ]
      )
    ).toEqual([
      { ...none, range: true },
      { curve: true, range: false, mix: true },
    ])
  })

  test("are the same ones when another before them is taken away", () => {
    expect(changedMappings([size, flow], [flow])).toEqual([none])
  })

  test("are new throughout when nothing like them was saved", () => {
    const whole = { curve: true, range: true, mix: true }
    expect(changedMappings([size], [size, flow])).toEqual([none, whole])
    // A second pressure onto size is a second mapping, not the first again.
    expect(changedMappings([size], [size, size])).toEqual([none, whole])
  })

  test("a straight curve written out is the one left out", () => {
    const written = {
      ...size,
      curve: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ],
    }
    expect(changedMappings([size], [written])).toEqual([none])
    // Nor is the brush edited: a point added and taken off again leaves it.
    expect(
      isBrushEdited(
        { ...saved(), dynamics: [size] },
        { ...saved(), dynamics: [written] }
      )
    ).toBe(false)
  })
})

describe("what a brush paints with", () => {
  const PAINTS: Paint[] = ["dry", "wet", "fluid", "blot"]

  test("each choice makes it that and nothing else, whatever it was", () => {
    for (const from of PAINTS)
      for (const to of PAINTS) {
        const before = editBrush(saved(), paintEdit(from))
        const after = editBrush(before, paintEdit(to))
        expect(paintOf(after)).toBe(to)
        const { wet, fluid, blot } = after.rendering
        const on = [wet, fluid, blot].filter(Boolean)
        expect(on).toHaveLength(to === "dry" ? 0 : 1)
        expect(() => validateBrushMedium(after.rendering)).not.toThrow()
      }
  })

  test("wet takes the pickup it is given, and half without one", () => {
    const wet = (edit: BrushEdit) => editBrush(saved(), edit).rendering.wet
    expect(wet(paintEdit("wet", { pickup: 0.8 }))).toEqual({ pickup: 0.8 })
    expect(wet(paintEdit("wet"))).toEqual({ pickup: 0.5 })
  })

  test("a brush dried again is the brush that was saved", () => {
    const wet = editBrush(saved(), paintEdit("wet"))
    expect(isBrushEdited(editBrush(wet, paintEdit("dry")), saved())).toBe(false)
  })
})

test("a brush names its tip and its paper, and neither where it has none", () => {
  const plain = editBrush(saved(), {
    shape: { tipTextureId: null },
    grain: null,
  })
  expect(texturesOf(plain)).toEqual([])
  const grain = { textureId: "paper", scale: 1, depth: 0.5, movement: 0 }
  expect(
    texturesOf(editBrush(plain, { shape: { tipTextureId: "bristle" }, grain }))
  ).toEqual(["bristle", "paper"])
})
