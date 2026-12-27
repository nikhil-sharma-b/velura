import { describe, expect, test } from "bun:test"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"

/**
 * D30 forbids pixel readback in the interactive path. Five calls are
 * sanctioned exceptions, all asynchronous and none while a mark is made:
 * `readPixels` for export and previews, `readPresented` for the pixel under an
 * eyedropper (one to pick it up, and for the loupe that shows it first one at a
 * time as the pointer moves),
 * the renderer's `readTiles`, which is how an undo entry learns what a
 * finished mark left behind (D21), its `readSelection`, which reads the
 * selection mask (07) on request, and its `readFluidWater`, which sums the
 * wet paint's water for tests that none is made or lost (fluid brushes 38). The magic wand (10) reaches the same
 * pixels through `readTiles` and `readPixels`' capture, once per click. The rule is
 * checkable as a fact about the source: nothing else in the engine may name
 * the calls that move pixels back across the bus, and neither exception may
 * leak the calls into the module around it.
 *
 * The benchmark checks the same claim at runtime by counting those calls while
 * painting; this catches the introduction rather than the consequence.
 * Fluid brushes 40 additionally permits the fixed 256-byte run-edge report,
 * subject to the measured frame budget. Its helper alone is sanctioned;
 * pixel readback and readback elsewhere in the fluid driver remain forbidden.
 */
const READBACK = ["mapAsync", "copyTextureToBuffer", "getMappedRange"]

function sources(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry)
    if (statSync(path).isDirectory()) return sources(path)
    return path.endsWith(".ts") ? [path] : []
  })
}

/**
 * The one function in each module allowed to name them, and the line that
 * closes it. Bounded at both ends: a slice that ran to the end of the file
 * would wave through any readback introduced below the exception.
 */
const SANCTIONED = {
  "index.ts": [
    {
      from: "async function readPresented(",
      to: "\n  const engine: Engine = {",
    },
    { from: "async readPixels()", to: "    sampleColor," },
  ],
  "gpu/renderer.ts": [
    {
      from: "async readTiles(",
      to: "    writeTiles(id, tiles) {",
    },
    { from: "async readSelection(", to: "    render(view, overlay) {" },
    { from: "async readFluidWater(", to: "    async readSelection() {" },
  ],
  "gpu/fluid-stroke.ts": [
    { from: "async function readRunEdges()", to: "  function needsEdges()" },
  ],
} as const

describe("the interactive path never reads pixels back", () => {
  const engine = join(import.meta.dir, "..", "..", "engine")
  const sanctioned = Object.keys(SANCTIONED).map((path) =>
    join(engine, ...path.split("/"))
  )

  test("no engine module but the sanctioned ones names a readback call", () => {
    const offenders = sources(engine)
      .filter((path) => !sanctioned.includes(path))
      .filter((path) => {
        const source = readFileSync(path, "utf8")
        return READBACK.some((call) => source.includes(call))
      })
    expect(offenders).toEqual([])
  })

  test.each(Object.entries(SANCTIONED))(
    "%s reads back only inside its sanctioned functions",
    (path, bounds) => {
      const source = readFileSync(join(engine, ...path.split("/")), "utf8")
      const exceptions = bounds.map((bound) => {
        const start = source.indexOf(bound.from)
        const end = source.indexOf(bound.to, start)
        // A renamed or reordered function must fail here rather than quietly
        // widen the exception to the whole file.
        expect({ path, start: start > -1, end: end > start }).toEqual({
          path,
          start: true,
          end: true,
        })
        return source.slice(start, end)
      })
      for (const call of READBACK) {
        const total = source.split(call).length - 1
        const inside = exceptions.reduce(
          (count, exception) => count + exception.split(call).length - 1,
          0
        )
        expect({ call, outside: total - inside }).toEqual({ call, outside: 0 })
      }
    }
  )
})
