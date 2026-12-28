import { describe, expect, test } from "bun:test"
import {
  keepingPaints,
  paintsOf,
  selectionStyle,
  selectObjects,
  transformObjects,
} from "../../engine/doc/vector-objects"
import { applySceneEdit, type VectorScene } from "../../engine/doc/vector-scene"

const scene: VectorScene = {
  objects: [
    {
      id: "ellipse",
      geometry: { kind: "ellipse", cx: 20, cy: 20, rx: 10, ry: 10 },
      transform: [1, 0, 0, 1, 0, 0],
      style: {
        fill: { color: "#ff0000", opacity: 1, rule: "nonzero" },
        stroke: null,
      },
    },
  ],
}

test("click selects painted geometry, not the empty corner of its box", () => {
  expect(selectObjects(scene, { x: 20, y: 20 })).toEqual(["ellipse"])
  expect(selectObjects(scene, { x: 10, y: 10 })).toEqual([])
  expect(selectObjects(scene, { x: 0, y: 0, width: 40, height: 40 })).toEqual([
    "ellipse",
  ])
})

test("document transforms compose with the existing object matrix and undo exactly", () => {
  const placed: VectorScene = {
    objects: [{ ...scene.objects[0], transform: [2, 0, 0, 2, 5, 7] }],
  }
  const edit = applySceneEdit(
    placed,
    transformObjects(placed, ["ellipse"], [0, 1, -1, 0, 100, 0])
  )
  expect(edit.scene.objects[0].transform).toEqual([0, 2, -2, 0, 93, 5])
  expect(applySceneEdit(edit.scene, edit.inverse).scene).toEqual(placed)
})

describe("selectionStyle", () => {
  const fallback = {
    fill: true,
    stroke: false,
    strokeWidth: 4,
    strokeCap: "butt" as const,
    strokeJoin: "miter" as const,
    fillColor: null,
    strokeColor: null,
    opacity: 1,
  }
  const outlined: VectorScene = {
    objects: [
      scene.objects[0],
      {
        id: "outlined",
        geometry: { kind: "rect", x: 0, y: 0, width: 10, height: 10 },
        transform: [1, 0, 0, 1, 0, 0],
        style: {
          fill: null,
          stroke: {
            color: "#00ff00",
            opacity: 1,
            width: 9,
            cap: "round",
            join: "bevel",
          },
        },
      },
    ],
  }

  test("is null with nothing selected", () => {
    expect(selectionStyle(outlined, [], fallback)).toBeNull()
    expect(selectionStyle(outlined, ["gone"], fallback)).toBeNull()
  })

  test("is the selected object's own fill and outline", () => {
    expect(selectionStyle(outlined, ["ellipse"], fallback)).toEqual({
      ...fallback,
      fill: true,
      stroke: false,
      fillColor: "#ff0000",
      mixed: [],
    })
    expect(selectionStyle(outlined, ["outlined"], fallback)).toEqual({
      fill: false,
      stroke: true,
      strokeWidth: 9,
      strokeCap: "round",
      strokeJoin: "bevel",
      fillColor: null,
      strokeColor: "#00ff00",
      opacity: 1,
      mixed: [],
    })
  })

  test("reads the opacity off whichever paint the object has", () => {
    const [ellipse, rect] = outlined.objects
    const faded: VectorScene = {
      objects: [
        {
          ...ellipse,
          style: {
            fill: { ...ellipse.style.fill!, opacity: 0.4 },
            stroke: null,
          },
        },
        {
          ...rect,
          style: {
            fill: null,
            stroke: { ...rect.style.stroke!, opacity: 0.25 },
          },
        },
      ],
    }
    expect(selectionStyle(faded, ["ellipse"], fallback)?.opacity).toBe(0.4)
    expect(selectionStyle(faded, ["outlined"], fallback)?.opacity).toBe(0.25)
    // Of several, the lowest one's, as the rest of the style is.
    expect(
      selectionStyle(faded, ["outlined", "ellipse"], fallback)?.opacity
    ).toBe(0.4)
  })

  test("of several, is the lowest selected object's", () => {
    expect(
      selectionStyle(outlined, ["outlined", "ellipse"], fallback)?.fillColor
    ).toBe("#ff0000")
  })

  test("of several, says what they differ in, and only that", () => {
    const [, rect] = outlined.objects
    const stroke = rect.style.stroke!
    const several = (...styles: VectorScene["objects"][number]["style"][]) =>
      selectionStyle(
        {
          objects: styles.map((style, i) => ({ ...rect, id: `${i}`, style })),
        },
        styles.map((_, i) => `${i}`),
        fallback
      )
    expect(several(rect.style, rect.style)?.mixed).toEqual([])
    // The same colour, however it is written.
    expect(
      several(rect.style, {
        fill: null,
        stroke: { ...stroke, color: "#00FF00" },
      })?.mixed
    ).toEqual([])
    expect(
      several(rect.style, {
        fill: null,
        stroke: {
          color: "#0000ff",
          opacity: 0.5,
          width: 2,
          cap: "butt",
          join: "miter",
        },
      })?.mixed.toSorted()
    ).toEqual([
      "opacity",
      "strokeCap",
      "strokeColor",
      "strokeJoin",
      "strokeWidth",
    ])
  })

  test("a paint some objects lack is on, and read off those that have it", () => {
    const style = selectionStyle(outlined, ["ellipse", "outlined"], fallback)
    expect(style).toEqual({
      fill: true,
      stroke: true,
      strokeWidth: 9,
      strokeCap: "round",
      strokeJoin: "bevel",
      fillColor: "#ff0000",
      strokeColor: "#00ff00",
      opacity: 1,
      mixed: ["fill", "stroke"],
    })
  })
})

describe("a paint that is turned off", () => {
  const painted = scene.objects[0].style
  const off = keepingPaints(painted, { ...painted, fill: null })

  test("is remembered with the style, not written in it", () => {
    expect(off).toEqual({ fill: null, stroke: null })
    expect(paintsOf(off).fill).toEqual(painted.fill)
    expect(paintsOf({ fill: null, stroke: null }).fill).toBeNull()
  })

  test("is still remembered after the other is changed", () => {
    const stroke = {
      color: "#0000ff",
      opacity: 1,
      width: 3,
      cap: "round" as const,
      join: "round" as const,
      miterLimit: 4,
    }
    const outlined = keepingPaints(off, { fill: null, stroke })
    const neither = keepingPaints(outlined, { fill: null, stroke: null })
    expect(paintsOf(neither)).toEqual({ fill: painted.fill, stroke })
  })

  test("is what the style panel shows, as off", () => {
    const style = selectionStyle(
      { objects: [{ ...scene.objects[0], style: off }] },
      ["ellipse"],
      {
        fill: true,
        stroke: true,
        strokeWidth: 4,
        strokeCap: "butt",
        strokeJoin: "miter",
        fillColor: "#00ff00",
        strokeColor: null,
        opacity: 1,
      }
    )
    expect(style?.fill).toBe(false)
    expect(style?.fillColor).toBe("#ff0000")
  })
})
