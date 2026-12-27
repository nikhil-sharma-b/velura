import { describe, expect, test } from "bun:test"

import { BUILTIN_BRUSHES } from "@/engine/brush/presets"
import type { ImportedBrush } from "@/features/studio/lib/brush-import"
import { importReport } from "@/features/studio/lib/import-report"

const came = (
  name: string,
  dropped: string[] = [],
  notes?: string[]
): ImportedBrush => ({
  brush: { ...BUILTIN_BRUSHES[0], id: name, name },
  dropped,
  notes,
})

const WRONG_TYPE = "Only .kpp, .gbr, .gih or .png files can be imported."
const DAMAGED =
  "The file may be damaged or only partly downloaded. Export the preset from Krita again and import the new file."

describe("what an import says of itself", () => {
  test("every brush that came in is named, with what it lost", () => {
    expect(
      importReport({
        imported: [
          came("Rough charcoal"),
          came("Sumi wet", ["blending mode multiply", "mirroring"]),
          came("Wash", [], ["Adapted to Velura watercolour."]),
          came(
            "Mixer",
            ["pickup dynamics"],
            ["Adapted to Velura watercolour."]
          ),
        ],
        failed: [],
      })
    ).toEqual({
      title: "Imported 4 brushes",
      failed: false,
      sections: [
        {
          heading: null,
          items: [
            { name: "Rough charcoal", lines: ["Everything carried over."] },
            {
              name: "Sumi wet",
              lines: ["Not carried over: blending mode multiply, mirroring"],
            },
            { name: "Wash", lines: ["Adapted to Velura watercolour."] },
            {
              name: "Mixer",
              lines: [
                "Adapted to Velura watercolour.",
                "Not carried over: pickup dynamics",
              ],
            },
          ],
        },
      ],
    })
    expect(importReport({ imported: [came("One")], failed: [] }).title).toBe(
      "Imported 1 brush"
    )
  })

  test("one file that would not read says why, and what to do about it", () => {
    for (const reason of [
      "A .kpp must be a PNG.",
      "This PNG holds no Krita preset.",
    ])
      expect(
        importReport({
          imported: [],
          failed: [{ file: "wet ink.kpp", reason }],
        })
      ).toEqual({
        title: "Couldn't import wet ink.kpp",
        failed: true,
        reason,
        advice: DAMAGED,
        sections: [],
      })
  })

  test("a Photoshop brush is told another way in; another wrong file is not", () => {
    const only = (file: string) =>
      importReport({ imported: [], failed: [{ file, reason: WRONG_TYPE }] })
    expect(only("Sketch.ABR").advice).toBe(
      "Photoshop brushes can’t be read. Save the brush tip as a PNG, or use the Krita preset if you have one."
    )
    expect(only("notes.txt")).toMatchObject({ reason: WRONG_TYPE })
    expect(only("notes.txt").advice).toBeUndefined()
  })

  test("when every file fails, each is listed with its reason", () => {
    expect(
      importReport({
        imported: [],
        failed: [
          { file: "wet ink.kpp", reason: "A .kpp must be a PNG." },
          { file: "notes.txt", reason: WRONG_TYPE },
        ],
      })
    ).toEqual({
      title: "Couldn't import 2 files",
      failed: true,
      sections: [
        {
          heading: "Didn’t come in",
          failed: true,
          items: [
            { name: "wet ink.kpp", lines: ["A .kpp must be a PNG."] },
            { name: "notes.txt", lines: [WRONG_TYPE] },
          ],
        },
      ],
    })
  })

  test("a mixed import keeps what came in apart from what did not", () => {
    const report = importReport({
      imported: [came("Rough charcoal"), came("Sumi wet")],
      failed: [{ file: "notes.txt", reason: WRONG_TYPE }],
    })
    expect(report.title).toBe("2 imported, 1 failed")
    expect(report.failed).toBe(true)
    expect(
      report.sections.map(({ heading, items }) => [
        heading,
        items.map(({ name }) => name),
      ])
    ).toEqual([
      ["Came in", ["Rough charcoal", "Sumi wet"]],
      ["Didn’t come in", ["notes.txt"]],
    ])
  })

  test("an import that threw says so, whatever was thrown", () => {
    expect(importReport(null)).toEqual({
      title: "Those files could not be imported.",
      failed: true,
      sections: [],
    })
  })
})
