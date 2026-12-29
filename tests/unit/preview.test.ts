import { describe, expect, test } from "bun:test"

import { previewSize, sharedPictureSize } from "../../engine/store/preview"

describe("preview sizing", () => {
  test("fits landscape and portrait documents inside the preview edge", () => {
    expect(previewSize(2000, 1000)).toEqual({ width: 512, height: 256 })
    expect(previewSize(1000, 2000)).toEqual({ width: 256, height: 512 })
  })

  test("does not enlarge a small document", () => {
    expect(previewSize(120, 80)).toEqual({ width: 120, height: 80 })
  })
})

describe("a shared painting's picture", () => {
  // 14a's stage, 880 × 692, on a screen of twice the density.
  const paintings: [string, [number, number], [number, number]][] = [
    ["landscape", [4000, 3000], [1760, 1320]],
    ["portrait", [2480, 3508], [978, 1384]],
    ["square", [2048, 2048], [1384, 1384]],
    ["smaller than the stage", [1000, 800], [1000, 800]],
    ["just past the preview", [600, 600], [600, 600]],
  ]
  test.each(paintings)(
    "covers what a %s painting hangs at",
    (_, [width, height], [across, down]) => {
      expect(sharedPictureSize(width, height)).toEqual({
        width: across,
        height: down,
      })
    }
  )

  test("is not made where the preview has every pixel already", () => {
    expect(sharedPictureSize(512, 384)).toBeNull()
    expect(sharedPictureSize(300, 300)).toBeNull()
  })
})
