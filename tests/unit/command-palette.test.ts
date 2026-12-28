import { describe, expect, test } from "bun:test"
import {
  closesPalette,
  fuzzyScore,
  paletteEntries,
  refusedCount,
  rememberRecent,
} from "../../features/commands/lib/palette"
import {
  createRegistry,
  type Command,
} from "../../features/commands/lib/registry"

const command = (
  id: string,
  label: string,
  extra: Partial<Command<{ on: boolean }>> = {}
): Command<{ on: boolean }> => ({
  id,
  label,
  category: "Test",
  run: () => {},
  ...extra,
})

describe("fuzzyScore", () => {
  test("matches each word as an abbreviation of a word in the label", () => {
    expect(fuzzyScore("clr lay", "Clear layer")).toBeDefined()
    expect(fuzzyScore("add lyr", "Add layer")).toBeDefined()
    expect(fuzzyScore("ZOOM", "Zoom in")).toBeDefined()
  })

  test("rejects a query whose letters are not in the label in order", () => {
    expect(fuzzyScore("xyz", "Clear layer")).toBeUndefined()
    expect(fuzzyScore("rl", "Clear")).toBeUndefined()
  })

  test("an empty query matches everything", () => {
    expect(fuzzyScore("  ", "Undo")).toBe(0)
  })

  test("a prefix scores above a scattered match", () => {
    expect(fuzzyScore("red", "Redo")!).toBeGreaterThan(
      fuzzyScore("red", "Reset view dial")!
    )
  })
})

describe("paletteEntries", () => {
  const registry = createRegistry([
    command("a", "Undo", { keybinds: ["mod+z"] }),
    command("b", "Redo"),
    command("c", "Zoom in", {
      unavailable: ({ on }) => (on ? undefined : "Needs it on"),
    }),
  ])

  test("with nothing typed, lists only what ran last, the latest first", () => {
    const ids = (recent: string[]) =>
      paletteEntries(registry, { on: true }, " ", recent).map(
        (entry) => entry.command.id
      )
    expect(ids(["c", "a"])).toEqual(["c", "a"])
    expect(ids([])).toEqual([])
    // One remembered from before that is no longer a command.
    expect(ids(["gone", "b"])).toEqual(["b"])
  })

  test("carries the keybinds, and the reason a command can't run", () => {
    const [undo] = paletteEntries(registry, { on: false }, "undo", [])
    expect(undo.keybinds).toEqual(["mod+z"])
    expect(undo.unavailable).toBeUndefined()
    const [zoom] = paletteEntries(registry, { on: false }, "zoom", [])
    expect(zoom.unavailable).toBe("Needs it on")
  })

  test("what can't run comes after everything that can", () => {
    const entries = paletteEntries(registry, { on: false }, "", ["c", "b"])
    expect(entries.map((entry) => entry.command.id)).toEqual(["b", "c"])
  })

  test("filters by the query, best match first, recent breaking ties", () => {
    const ids = (query: string, recent: string[] = []) =>
      paletteEntries(registry, { on: true }, query, recent).map(
        (entry) => entry.command.id
      )
    expect(ids("zm")).toEqual(["c"])
    expect(ids("do")).toEqual(["a", "b"])
    expect(ids("do", ["b"])).toEqual(["b", "a"])
  })

  test("leaves out commands the palette is told to hide", () => {
    const entries = paletteEntries(registry, { on: true }, "do", [], ["a"])
    expect(entries.map((entry) => entry.command.id)).toEqual(["b"])
  })
})

describe("ranking", () => {
  const tools = { category: "Tools" }
  const registry = createRegistry([
    command("select", "Rectangle selection tool", tools),
    command("rect", "Rectangle tool", tools),
    command("size", "Increase brush size", { category: "Brush" }),
    command("dry", "Dry now", { category: "Brush" }),
    command("clean", "Clean brush", tools),
    command("brush", "Brush tool", tools),
    command("bright", "Brightness/contrast…", { category: "Filters" }),
    command("undo", "Undo", { unavailable: () => "Nothing to undo" }),
    command("nudge", "Nudge nodes down"),
  ])
  const ids = (query: string) =>
    paletteEntries(registry, { on: true }, query, []).map(
      (entry) => entry.command.id
    )

  test("labels the query starts lead, the shorter first, as 10b and 10c", () => {
    expect(ids("br")).toEqual(["brush", "bright", "clean", "size", "dry"])
    expect(ids("re")).toEqual(["rect", "select"])
  })

  test("then what the category matches", () => {
    expect(ids("tools")).toEqual(["select", "rect", "clean", "brush"])
    expect(ids("bright filters")).toEqual(["bright"])
  })

  test("an abbreviation counts only when nothing is matched outright", () => {
    // "Nudge nodes down" has u, n, d, o in order too, and Enter would run it.
    expect(fuzzyScore("undo", "Nudge nodes down")).toBeDefined()
    expect(ids("undo")).toEqual(["undo"])
    expect(ids("cln br")).toEqual(["clean"])
  })
})

describe("refusedCount", () => {
  const rows = (...reasons: (string | undefined)[]) =>
    refusedCount(reasons.map((unavailable) => ({ unavailable })))

  test("says what is needed when it is one thing (23h)", () => {
    const need = "Needs a selection"
    expect(rows(undefined, need, need, need, need)).toBe("4 need a selection")
    expect(rows(need)).toBe("1 needs a selection")
  })

  test("only counts them when they differ, or nothing would help (10c)", () => {
    expect(rows("Nothing to redo", "Needs a selection")).toBe(
      "2 not available right now"
    )
    expect(rows(undefined, "Nothing to redo")).toBe("1 not available right now")
  })

  test("says nothing when all of them can run", () => {
    expect(rows(undefined, undefined)).toBeUndefined()
    expect(rows()).toBeUndefined()
  })
})

describe("rememberRecent", () => {
  test("moves the run command to the front and keeps a short list", () => {
    expect(rememberRecent(["a", "b"], "b")).toEqual(["b", "a"])
    const long = rememberRecent(["1", "2", "3", "4", "5"], "6")
    expect(long).toEqual(["6", "1", "2", "3", "4"])
  })
})

describe("closesPalette", () => {
  const registry = (keybinds: string[]) =>
    createRegistry([command("palette.toggle", "Command palette", { keybinds })])

  test("a modifier chord bound to the toggle closes it from the search", () => {
    expect(closesPalette(registry(["mod+k"]), "mod+k", "palette.toggle")).toBe(
      true
    )
    expect(closesPalette(registry(["alt+p"]), "alt+p", "palette.toggle")).toBe(
      true
    )
  })

  test("a plain letter bound to the toggle is typed, not a close", () => {
    expect(closesPalette(registry(["l"]), "l", "palette.toggle")).toBe(false)
    // Shift only makes it a capital: still typing.
    expect(
      closesPalette(registry(["shift+l"]), "shift+l", "palette.toggle")
    ).toBe(false)
    expect(closesPalette(registry(["space"]), "space", "palette.toggle")).toBe(
      false
    )
  })

  test("a key that types nothing still closes", () => {
    expect(closesPalette(registry(["f1"]), "f1", "palette.toggle")).toBe(true)
  })

  test("a chord bound to something else does not close it", () => {
    expect(closesPalette(registry(["mod+k"]), "mod+j", "palette.toggle")).toBe(
      false
    )
  })
})
