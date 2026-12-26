import { describe, expect, test } from "bun:test"
import { Glob } from "bun"
import { readFileSync } from "node:fs"

import { parseHex, workingToHex } from "../../engine/color/oklch"
import { WORKSPACE_BACKGROUND } from "../../engine/doc/scene"
import { cn } from "../../lib/utils"

/**
 * DESIGN.md is the source of the tokens and app/globals.css is where the app
 * reads them, so the two are held to each other here, along with the contrast
 * the design promises.
 */
const design = readFileSync("DESIGN.md", "utf8")
const css = readFileSync("app/globals.css", "utf8")

/** The custom properties a block of globals.css declares. */
function declarations(selector: string): Map<string, string> {
  const start = css.indexOf(`\n${selector} {`)
  if (start < 0) throw new Error(`globals.css has no ${selector} block`)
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

const light = declarations(":root")
const dark = declarations(".dark")
const shared = declarations("@theme static")

/** Name and light value of every colour in DESIGN.md's two token tables. */
const designTokens = [
  ...design.matchAll(/^\| `([a-z0-9/-]+)`\s*\| (#[0-9A-F]{6}) /gm),
].map(([, name, hex]) => ({
  name: name.replace("/", "-"),
  hex: hex.toLowerCase(),
}))

/** What a light token comes to, through the names it points at. */
function resolve(name: string): { name: string; hex: string } {
  const value = light.get(name)
  if (!value) throw new Error(`--${name} has no light value`)
  const next = /^var\(--([\w-]+)\)$/.exec(value)
  return next ? resolve(next[1]) : { name, hex: value }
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

const sources = [
  ...new Glob("{app,components,features}/**/*.tsx").scanSync("."),
]
  .sort()
  .map((path) => ({ path, text: readFileSync(path, "utf8") }))

describe("the light tokens", () => {
  test("every colour in DESIGN.md exists by its design name", () => {
    expect(designTokens.length).toBe(25)
    for (const { name, hex } of designTokens) {
      expect({ name, hex: light.get(name) }).toEqual({ name, hex })
      expect(css).toContain(`--color-${name}: var(--${name});`)
    }
  })

  test("the names the components use point at a design token", () => {
    const names = new Set(designTokens.map((token) => token.name))
    for (const name of dark.keys())
      if (!name.startsWith("brand-"))
        expect({ name, known: names.has(resolve(name).name) }).toEqual({
          name,
          known: true,
        })
  })

  test("the engine's own surround is paper", () => {
    expect(workingToHex(WORKSPACE_BACKGROUND)).toBe(light.get("paper")!)
    expect(resolve("canvas-matting").name).toBe("paper")
  })
})

describe("contrast in light", () => {
  test("text is at least 4.5:1 and icons 3:1 on both papers", () => {
    for (const surface of SURFACES) {
      const under = rgb(resolve(surface).hex)
      for (const text of ["ink", "ink-2", "vermilion-ink"])
        expect(contrast(rgb(resolve(text).hex), under)).toBeGreaterThan(4.5)
      expect(contrast(rgb(resolve("vermilion").hex), under)).toBeGreaterThan(3)
    }
  })

  test("no component fades or colours its text below that", () => {
    const weak: string[] = []
    for (const { path, text } of sources)
      for (const [match, variants, name, faded] of text.matchAll(
        /((?:[^\s"'`]+:)?)text-([a-z][a-z0-9-]*)(?:\/(\d+))?(?=[\s"'`])/g
      )) {
        // Dark has its own values, and a label on a fill is not on paper.
        if (variants.includes("dark:") || !light.has(name)) continue
        if (/^(primary|tooltip)-foreground$/.test(name)) continue
        const ink = rgb(resolve(name).hex)
        for (const surface of SURFACES) {
          const under = rgb(resolve(surface).hex)
          const seen = over(ink, under, Number(faded ?? 100) / 100)
          if (contrast(seen, under) < 4.5) weak.push(`${path}: ${match}`)
        }
      }
    expect([...new Set(weak)]).toEqual([])
  })

  test("a tool dimmed for the layer in hand is still at least 3:1", () => {
    const rail = sources.find(({ path }) => path.endsWith("/tool-rail.tsx"))!
    const [, dimmed] = /DIMMED_TOOL =\s*"opacity-(\d+) /.exec(rail.text)!
    const ink = rgb(resolve("ink").hex)
    for (const surface of SURFACES) {
      const under = rgb(resolve(surface).hex)
      const seen = over(ink, under, Number(dimmed) / 100)
      expect(contrast(seen, under)).toBeGreaterThan(3)
    }
  })

  test("a label on a fill is at least 4.5:1", () => {
    for (const [label, fill] of [
      ["primary-foreground", "primary"],
      ["primary-foreground", "destructive"],
      ["tooltip-foreground", "tooltip"],
      ["muted-foreground", "muted"],
    ])
      expect(
        contrast(rgb(resolve(label).hex), rgb(resolve(fill).hex))
      ).toBeGreaterThan(4.5)
  })
})

describe("type, radii and motion", () => {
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
    expect(shared.get("ease-appear")).toBe("cubic-bezier(0.16, 1, 0.3, 1)")
    const timings = Object.fromEntries(
      [...shared].filter(([name]) => /^transition-|-stay$/.test(name))
    )
    expect(timings).toEqual({
      "transition-delay-edge": "400ms",
      "transition-duration-edge-in": "180ms",
      "transition-duration-edge-out": "120ms",
      "transition-delay-tooltip": "400ms",
      "transition-duration-tooltip": "120ms",
      "transition-duration-popover-in": "200ms",
      "transition-duration-popover-out": "140ms",
      "transition-duration-toast": "200ms",
      "toast-stay": "4s",
    })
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
