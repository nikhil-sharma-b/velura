import { describe, expect, mock, test } from "bun:test"

import {
  type ExportChoice,
  fileSize,
  fileStem,
  FIRST_CHOICE,
  fitsCanvas,
  makeExport,
  sizeAt,
} from "../../features/studio/lib/export-file"

describe("a file's name", () => {
  test("is the painting's", () => {
    expect(fileStem("Winter branch")).toBe("Winter branch")
    expect(fileStem("  冬の枝 № 2.1  ")).toBe("冬の枝 № 2.1")
  })

  test("has a dash for each character a file's can't have", () => {
    expect(fileStem('a/b\\c:d*e?f"g<h>i|j')).toBe("a-b-c-d-e-f-g-h-i-j")
    expect(fileStem("one\ntwo\u0000")).toBe("one-two-")
    expect(fileStem(".hidden.png")).toBe("-hidden.png")
  })

  test("is Untitled for a painting without one", () => {
    expect(fileStem("")).toBe("Untitled")
    expect(fileStem("   ")).toBe("Untitled")
  })
})

describe("a file's size", () => {
  test("is in KB up to a megabyte, and then in MB", () => {
    expect(fileSize(12)).toBe("1 KB")
    expect(fileSize(84_400)).toBe("84 KB")
    expect(fileSize(999_400)).toBe("999 KB")
    expect(fileSize(999_600)).toBe("1.0 MB")
    expect(fileSize(4_120_000)).toBe("4.1 MB")
  })
})

describe("a picture's size", () => {
  test("is in whole pixels at every scale", () => {
    const size = { width: 301, height: 1 }
    expect(sizeAt(size, "½×")).toEqual({ width: 151, height: 1 })
    expect(sizeAt(size, "1×")).toEqual(size)
    expect(sizeAt(size, "2×")).toEqual({ width: 602, height: 2 })
  })

  test("is held to a canvas's own limit, on either side", () => {
    expect(fitsCanvas({ width: 8192, height: 8192 })).toBe(true)
    expect(fitsCanvas({ width: 8193, height: 10 })).toBe(false)
    expect(fitsCanvas({ width: 10, height: 8193 })).toBe(false)
  })
})

describe("making a file", () => {
  type Maker = Parameters<typeof makeExport>[0]
  function engine() {
    const calls = {
      dispatch: mock(async () => {}),
      exportDocument: mock(async () => new Uint8Array([80, 75])),
      exportSvg: mock(async () => ({ svg: "<svg/>", warnings: ["Flattened"] })),
      readPixels: mock(async () => {
        throw new Error("The graphics device is not ready.")
      }),
    }
    return { calls, engine: calls as unknown as Maker }
  }
  const choice = (change: Partial<ExportChoice>) => ({
    ...FIRST_CHOICE,
    ...change,
  })

  test("an SVG is asked for as chosen, and says what it could not keep", async () => {
    const { calls, engine: maker } = engine()
    const watch = {}
    const made = await makeExport(
      maker,
      choice({ format: "svg", raster: "omit", brushData: true }),
      watch
    )
    expect(calls.exportSvg).toHaveBeenCalledWith(
      { raster: "omit", brushData: true },
      watch
    )
    expect(await made.blob.text()).toBe("<svg/>")
    expect(made.blob.type).toStartWith("image/svg+xml")
    expect(made.warnings).toEqual(["Flattened"])
  })

  test("a backup is the engine's own bytes, followed as they are made", async () => {
    const { calls, engine: maker } = engine()
    const watch = {}
    const made = await makeExport(maker, choice({ format: "velura" }), watch)
    expect(calls.exportDocument).toHaveBeenCalledWith(watch)
    expect(made.blob.size).toBe(2)
  })

  test("a picture is of the dried painting", async () => {
    const { calls, engine: maker } = engine()
    await expect(makeExport(maker, choice({}), {})).rejects.toThrow(
      "The graphics device is not ready."
    )
    expect(calls.dispatch).toHaveBeenCalledWith({ type: "dryNow" })
  })
})
