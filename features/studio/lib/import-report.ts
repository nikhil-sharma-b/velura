import type { ImportOutcome, ImportedBrush } from "./brush-import"

/** What the library says once an import has ended. */
export type ImportReport = Readonly<{
  title: string
  /** Something did not come in, so there are other files to choose. */
  failed: boolean
  /** Why the one file there was did not come in, and what to do about it. */
  reason?: string
  advice?: string
  sections: readonly Readonly<{
    heading: string | null
    failed?: boolean
    items: readonly Readonly<{ name: string; lines: readonly string[] }>[]
  }>[]
}>

/** What a reason says of a preset that is not whole. */
const DAMAGED = [
  "A .kpp must be a PNG.",
  "This PNG holds no Krita preset.",
] as const

function advice({ file, reason }: ImportOutcome["failed"][number]) {
  if (/\.abr$/i.test(file))
    return "Photoshop brushes can’t be read. Save the brush tip as a PNG, or use the Krita preset if you have one."
  if (DAMAGED.some((each) => each === reason))
    return "The file may be damaged or only partly downloaded. Export the preset from Krita again and import the new file."
}

function carriedOver({ brush, dropped, notes = [] }: ImportedBrush) {
  const lost =
    dropped.length > 0 ? [`Not carried over: ${dropped.join(", ")}`] : []
  const lines = [...notes, ...lost]
  return {
    name: brush.name,
    lines: lines.length > 0 ? lines : ["Everything carried over."],
  }
}

/**
 * An import's outcome in words, or `null` for one that threw. A translated
 * preset is a draft, so what it lost is listed under it rather than left to be
 * discovered stroke by stroke; a file that was refused says why.
 */
export function importReport(outcome: ImportOutcome | null): ImportReport {
  if (!outcome)
    return {
      title: "Those files could not be imported.",
      failed: true,
      sections: [],
    }
  const { imported, failed } = outcome
  const cameIn = imported.map(carriedOver)
  if (failed.length === 0)
    return {
      title:
        imported.length === 1
          ? "Imported 1 brush"
          : `Imported ${imported.length} brushes`,
      failed: false,
      sections: [{ heading: null, items: cameIn }],
    }
  if (imported.length === 0 && failed.length === 1) {
    const what = advice(failed[0])
    return {
      title: `Couldn't import ${failed[0].file}`,
      failed: true,
      reason: failed[0].reason,
      ...(what && { advice: what }),
      sections: [],
    }
  }
  const refused = {
    heading: "Didn’t come in",
    failed: true,
    items: failed.map(({ file, reason }) => ({ name: file, lines: [reason] })),
  }
  return imported.length === 0
    ? {
        title: `Couldn't import ${failed.length} files`,
        failed: true,
        sections: [refused],
      }
    : {
        title: `${imported.length} imported, ${failed.length} failed`,
        failed: true,
        sections: [{ heading: "Came in", items: cameIn }, refused],
      }
}
