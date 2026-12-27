import { describe, expect, test } from "bun:test"

import { contrast, lostOn } from "../../features/color/lib/contrast"
import {
  canvasTheme,
  DOCUMENT_PAPER,
} from "../../features/studio/lib/canvas-theme"

describe("the rules for what lies on a painting", () => {
  test("are light on light paper and dark on dark", () => {
    for (const paper of ["#ffffff", "#f4f0e8", "#f6f1e6", "#b8ae9c"])
      expect({ paper, theme: canvasTheme(paper) }).toEqual({
        paper,
        theme: "light",
      })
    // The night painting of 17a, and the paper of its layers.
    for (const paper of ["#000000", "#1a1917", "#26252a", "#2c2b36"])
      expect({ paper, theme: canvasTheme(paper) }).toEqual({
        paper,
        theme: "dark",
      })
  })

  test("are light for every document, whose paper is white", () => {
    expect(DOCUMENT_PAPER).toBe("#ffffff")
    expect(canvasTheme(DOCUMENT_PAPER)).toBe("light")
  })
})

describe("a swatch that takes a ring", () => {
  test("contrast is WCAG's", () => {
    expect(contrast("#000", "#ffffff")).toBeCloseTo(21, 5)
    expect(contrast("#8c8a84", "#8c8a84")).toBe(1)
  })

  test("is one lost on that theme's card, as the frames draw them (5a)", () => {
    for (const hex of ["#1e1c19", "#3e3a34", "#2e2a3b", "#4a4740"])
      expect({ hex, lost: lostOn(hex) }).toEqual({ hex, lost: "dark" })
    for (const hex of ["#f2d5b8", "#ffffff"])
      expect({ hex, lost: lostOn(hex) }).toEqual({ hex, lost: "light" })
    for (const hex of [
      "#d9542b",
      "#8c8a84",
      "#9aa38e",
      "#b8ae9c",
      "#5e6b73",
      "#5b4e6e",
      "#a3687a",
      "#d98a6a",
      "#7d786e",
      "#f0c48c",
      "#c9c2b4",
    ])
      expect({ hex, lost: lostOn(hex) }).toEqual({ hex, lost: undefined })
  })
})
