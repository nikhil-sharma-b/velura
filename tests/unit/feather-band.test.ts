import { describe, expect, test } from "bun:test"

import { featherSoftening } from "../../engine/gpu/feather-band"

describe("softening a selection for the feather's band", () => {
  test("a narrow feather is softened at the document's own size", () => {
    expect(featherSoftening(1)).toEqual({ shrink: 1, sigma: 0.5, reach: 2 })
    expect(featherSoftening(8)).toEqual({ shrink: 1, sigma: 4, reach: 16 })
  })

  test("no feather takes more than the narrow one's reach of texels", () => {
    for (let radius = 1; radius <= 200; radius++) {
      const { shrink, sigma, reach } = featherSoftening(radius)
      expect(reach).toBeLessThanOrEqual(16)
      // The same deviation as the feather itself has, in document pixels.
      expect(shrink * sigma).toBeCloseTo(radius / 2, 10)
    }
  })
})
