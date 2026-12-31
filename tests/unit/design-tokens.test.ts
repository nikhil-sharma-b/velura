import { describe, expect, test } from "bun:test"
import { Glob } from "bun"
import { readFileSync } from "node:fs"

import { parseHex, workingToHex } from "../../engine/color/oklch"
import { WORKSPACE_BACKGROUND } from "../../engine/doc/scene"
import { TOAST_STAY_MS } from "../../lib/toast"
import { cn } from "../../lib/utils"

/**
 * DESIGN.md is the source of the tokens and app/globals.css is where the app
 * reads them, so the two are held to each other here, along with the contrast
 * the design promises.
 */
const design = readFileSync("DESIGN.md", "utf8")
const css = readFileSync("app/globals.css", "utf8")

/** The custom properties a block of globals.css declares. */
function declarations(...selectors: string[]): Map<string, string> {
  const start = css.indexOf(`\n${selectors.join(",\n")} {`)
  if (start < 0) throw new Error(`globals.css has no ${selectors} block`)
  const block = css
    .slice(css.indexOf("{", start) + 1, css.indexOf("\n}", start))
    .replace(/\/\*[\s\S]*?\*\//g, "")
  return new Map(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.replace(/\s+/g, " ").trim(),
    ])
  )
}

/** Each theme's own values, for the page, a painting's paper and a card. */
const light = declarations(":root", '[data-paper="light"]', ".raised")
const dark = declarations(".dark", '[data-paper="dark"]', ".dark .raised")
const page = declarations(":root")
const shared = declarations("@theme static")

/** Every colour in DESIGN.md's two token tables; no dark is "unchanged". */
const designTokens = [
  ...design.matchAll(
    /^\| `([a-z0-9/-]+)`\s*\| (#[0-9A-F]{6})\s*\| (#[0-9A-F]{6})?/gm
  ),
].map(([, name, hex, darkHex]) => ({
  name: name.replace("/", "-"),
  hex: hex.toLowerCase(),
  darkHex: darkHex?.toLowerCase(),
}))

type Theme = "light" | "dark"

/** What a token comes to in a theme, through the names it points at. */
function resolve(
  name: string,
  theme: Theme = "light"
): { name: string; hex: string } {
  const value =
    (theme === "dark" ? dark.get(name) : undefined) ??
    light.get(name) ??
    page.get(name)
  if (!value) throw new Error(`--${name} has no value`)
  const next = /^var\(--([\w-]+)\)$/.exec(value)
  return next ? resolve(next[1], theme) : { name, hex: value }
}

type Rgb = readonly [number, number, number]

function rgb(hex: string): Rgb {
  const parsed = parseHex(hex)
  if (!parsed) throw new Error(`Not a colour: ${hex}`)
  return parsed as Rgb
}

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: Rgb, b: Rgb): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

const over = (top: Rgb, under: Rgb, alpha: number) =>
  top.map(
    (value, i) => value * alpha + under[i] * (1 - alpha)
  ) as unknown as Rgb

const SURFACES = ["paper", "paper-raised"] as const

/** The colours only ever seen on a fill, checked against it instead. */
const LABELS_ON_FILLS = new Set(["paper", "paper-raised", "choice-on-selected"])

/** The names the components used before the design's own. */
const OLD_NAMES =
  "background|foreground|card|popover|primary|secondary|muted|accent|destructive|border|input|ring|chart-\\d|sidebar|topbar|surface-raised|studio-surface|studio-edge|brand-\\w+"

const sources = [
  ...new Glob("{app,components,features}/**/*.{ts,tsx}").scanSync("."),
]
  .sort()
  .map((path) => ({ path, text: readFileSync(path, "utf8") }))

describe("the tokens", () => {
  test("every colour in DESIGN.md exists by its design name", () => {
    expect(designTokens.length).toBe(25)
    for (const { name, hex } of designTokens) {
      expect({ name, hex: light.get(name) }).toEqual({ name, hex })
      expect(css).toContain(`--color-${name}: var(--${name});`)
    }
  })

  test("nothing uses a name from before the design's", () => {
    // As a custom property, or as a class that paints with it.
    const old = new RegExp(
      `(?:--(?:color-)?|(?<![\\w-])(?:bg|text|border|ring|fill|stroke|outline|from|via|to)-)(?:${OLD_NAMES})(?:-foreground)?(?![\\w-])`,
      "g"
    )
    expect(
      [...sources, { path: "app/globals.css", text: css }].flatMap(
        ({ path, text }) =>
          [...text.matchAll(old)].map(([match]) => `${path}: ${match}`)
      )
    ).toEqual([])
  })

  test("dark swaps each for its twin", () => {
    for (const { name, hex, darkHex } of designTokens)
      expect({ name, hex: dark.get(name) ?? hex }).toEqual({
        name,
        hex: darkHex ?? hex,
      })
    expect(dark.get("mist-ink")).toBe("#8e9ba3")
  })

  test("dark declares nothing light does not, and only its own values", () => {
    for (const [name, value] of dark) {
      expect({ name, light: light.has(name) }).toEqual({ name, light: true })
      expect(value).not.toBe(light.get(name)!)
    }
  })

  test("shadows in dark are black at 2.5 times the light opacity, to 60%", () => {
    const opacities = (value: string) =>
      [...value.matchAll(/\/ ([\d.]+)\)/g)].map(([, alpha]) => Number(alpha))
    for (const name of ["dialog-shadow", "choice-shadow", "swatch-shadow"]) {
      const shadow = dark.get(name)!
      expect(shadow.replace(/rgb\(0 0 0 /g, "")).not.toContain("rgb(")
      expect(opacities(shadow)).toEqual(
        opacities(light.get(name)!).map((alpha) => Math.min(0.6, alpha * 2.5))
      )
    }
  })

  test("the engine's own surround is paper", () => {
    expect(workingToHex(WORKSPACE_BACKGROUND)).toBe(light.get("paper")!)
    expect(resolve("canvas-matting").name).toBe("paper")
  })
})

describe.each(["light", "dark"] as const)("contrast in %s", (theme) => {
  const colour = (name: string) => rgb(resolve(name, theme).hex)

  test("text is at least 4.5:1 and icons 3:1 on both papers", () => {
    for (const surface of SURFACES) {
      for (const text of ["ink", "ink-2", "vermilion-ink", "mist-ink"])
        expect(contrast(colour(text), colour(surface))).toBeGreaterThan(4.5)
      expect(contrast(colour("vermilion"), colour(surface))).toBeGreaterThan(3)
    }
  })

  test("no component fades or colours its text below that", () => {
    const weak: string[] = []
    for (const { path, text } of sources)
      for (const [match, variants, name, faded] of text.matchAll(
        /((?:[^\s"'`]+:)?)text-([a-z][a-z0-9-]*)(?:\/(\d+))?(?=[\s"'`])/g
      )) {
        // A label on a fill is not on paper.
        if (!light.has(name)) continue
        if (LABELS_ON_FILLS.has(name)) continue
        // The design's own exceptions: what is disabled or busy may be faint,
        // and so may a hidden layer's row. In a tooltip, the pill that says how
        // to leave zen, or the key hint pill, the same colour lies on ink.
        if (
          name === "ink-3" &&
          (/disabled|data-busy|data-hidden|tooltip-content/.test(variants) ||
            path.endsWith("/studio-chrome.tsx") ||
            path.endsWith("/key-hint-pill.tsx"))
        )
          continue
        // Sign-in draws an empty field's hint in ink-3 on light paper (13a),
        // and in ink-2 on dark.
        if (
          name === "ink-3" &&
          variants === "placeholder:" &&
          path.endsWith("/sign-in-form.tsx") &&
          (theme === "light" || text.includes("dark:placeholder:text-ink-2"))
        )
          continue
        const ink = colour(name)
        for (const surface of SURFACES) {
          const under = colour(surface)
          const seen = over(ink, under, Number(faded ?? 100) / 100)
          if (contrast(seen, under) < 4.5) weak.push(`${path}: ${match}`)
        }
      }
    expect([...new Set(weak)]).toEqual([])
  })

  test("a tool dimmed for the layer in hand is still at least 3:1", () => {
    const edge = sources.find(({ path }) => path.endsWith("/left-edge.tsx"))!
    const [, dimmed] = /DIMMED_TOOL =\s*"opacity-(\d+) /.exec(edge.text)!
    const ink = colour("ink")
    for (const surface of SURFACES) {
      const under = colour(surface)
      const seen = over(ink, under, Number(dimmed) / 100)
      expect(contrast(seen, under)).toBeGreaterThan(3)
    }
  })

  test("a label on a fill is at least 4.5:1", () => {
    for (const [label, fill] of [
      ["paper-raised", "ink"],
      ["paper-raised", "primary-hover"],
      ["paper-raised", "primary-pressed"],
      ["paper-raised", "vermilion-ink"],
      ["choice-on-selected", "choice-selected"],
      ["choice-idle", "choice-track"],
      ["ink-2", "choice-track"],
    ])
      expect(contrast(colour(label), colour(fill))).toBeGreaterThan(4.5)
    // A tooltip is ink at 90% over whatever it covers, paper at the worst.
    const pill = over(colour("ink"), colour("paper"), 0.9)
    for (const label of ["paper", "ink-3"])
      expect(contrast(colour(label), pill)).toBeGreaterThan(4.5)
  })
})

describe("type, radii and motion", () => {
  test("Inter is the only family", () => {
    const families = sources.flatMap(({ path, text }) =>
      [...text.matchAll(/\bfont-(?:mono|serif|annotate|heading)\b/g)].map(
        ([match]) => `${path}: ${match}`
      )
    )
    expect(families).toEqual([])
    expect(css).not.toMatch(/(?:--|\.)font-(?:mono|annotate|heading)/)
  })

  test("only Regular and Medium are asked for", () => {
    const heavy = sources.flatMap(({ path, text }) =>
      [
        ...text.matchAll(/\bfont-(?:semibold|bold|extrabold|black|light)\b/g),
      ].map(([match]) => `${path}: ${match}`)
    )
    expect(heavy).toEqual([])
  })

  test("no label is set in capitals", () => {
    const capitals = sources
      .filter(({ text }) => /\buppercase\b/.test(text))
      .map(({ path }) => path)
    expect(capitals).toEqual([])
  })

  test("the five type roles are tokens", () => {
    for (const [role, px] of [
      ["page-title", 32],
      ["dialog-title", 20],
      ["body", 15],
      ["label", 13],
      ["meta", 12],
    ] as const)
      expect(shared.get(`text-${role}`)).toBe(`${px / 16}rem`)
  })

  test("the radii, the ease and the durations are tokens", () => {
    const radii = ["xs", "sm", "md", "lg", "xl"].map((size) =>
      shared.get(`radius-${size}`)
    )
    expect(radii).toEqual(["2px", "6px", "8px", "10px", "12px"])
    expect(shared.get("ease-appear")).toBe("cubic-bezier(0.3, 0.2, 0.2, 1)")
    const timings = Object.fromEntries(
      [...shared].filter(([name]) => /^transition-|-stay$/.test(name))
    )
    expect(timings).toEqual({
      "transition-delay-edge": "400ms",
      "transition-duration-edge-in": "280ms",
      "transition-duration-edge-settle": "420ms",
      "transition-duration-edge-out": "220ms",
      "transition-duration-edge-cut": "100ms",
      "transition-delay-tooltip": "400ms",
      "transition-duration-tooltip": "120ms",
      "transition-duration-popover-in": "200ms",
      "transition-duration-popover-out": "140ms",
      "transition-duration-glide": "220ms",
      "transition-duration-press": "80ms",
      "transition-duration-release": "200ms",
      "transition-duration-toast": "200ms",
      "toast-stay": "4s",
    })
    // The three that a script times keep a copy in milliseconds.
    const edges = readFileSync(
      "features/studio/lib/use-studio-edges.ts",
      "utf8"
    )
    const [, dwell] = /DWELL_MS = (\d+)/.exec(edges)!
    expect(shared.get("transition-delay-edge")).toBe(`${dwell}ms`)
    expect(shared.get("toast-stay")).toBe(`${TOAST_STAY_MS / 1000}s`)
    const tooltip = readFileSync("components/ui/tooltip.tsx", "utf8")
    const [, delay] = /DELAY_MS = (\d+)/.exec(tooltip)!
    expect(shared.get("transition-delay-tooltip")).toBe(`${delay}ms`)
  })

  test("cn knows a type role from a text colour, and the other tokens", () => {
    expect(cn("text-label", "text-ink-2")).toBe("text-label text-ink-2")
    expect(cn("text-xs", "text-label")).toBe("text-label")
    expect(cn("shadow-lg", "shadow-dialog")).toBe("shadow-dialog")
    expect(cn("ease-out", "ease-appear")).toBe("ease-appear")
    for (const token of shared.keys()) {
      const role = /^text-((?:(?!--).)+)$/.exec(token)
      if (role)
        expect(cn("text-xs", token, "text-ink")).toBe(`${token} text-ink`)
      const timing = /^transition-(duration|delay)-(.+)$/.exec(token)
      if (timing)
        expect(cn(`${timing[1]}-100`, `${timing[1]}-${timing[2]}`)).toBe(
          `${timing[1]}-${timing[2]}`
        )
    }
  })
})
