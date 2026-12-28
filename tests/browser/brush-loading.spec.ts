import type { Locator, Page } from "@playwright/test"

import { BUILTIN_BRUSHES } from "../../engine/brush/presets"
import {
  brushPicker,
  brushSet,
  expect,
  openBrushLibrary,
  openBrushPicker,
  test,
} from "./studio-test"

/**
 * The brush lists while their strokes are being drawn and the artist's brushes
 * are on their way from the account (app redesign 19a–19c). On the studio
 * harness, whose brushes land when a test says so.
 */

test.use({ viewport: { width: 1440, height: 900 } })

const library = (page: Page) => page.getByTestId("brush-library")
const card = (page: Page, name: string) =>
  library(page).getByRole("button", { name: `Paint with ${name}`, exact: true })
const row = (page: Page, name: string) =>
  brushPicker(page).getByRole("button", { name, exact: true })
const placeholder = (at: Locator) => at.getByTestId("brush-placeholder")
const stroke = (at: Locator) => at.getByTestId("brush-preview")
/** The places of sets not read yet. */
const places = (page: Page) => library(page).getByTestId("brush-set-place")
/** A set whose count is not known yet. */
const uncounted = (page: Page, name: string) =>
  library(page).getByRole("button", {
    name: `${name}, still loading`,
    exact: true,
  })
const newSet = (page: Page) =>
  library(page).getByRole("button", { name: "New set…" })

const PREVIEW = "rgb(222, 215, 201)"
const PREVIEW_ACTIVE = "rgb(140, 133, 122)"

declare global {
  interface Window {
    /** Lets the strokes held by `holdStrokes` be drawn. */
    drawStrokes(): void
  }
}

/** Keeps every stroke in a list from being drawn until the page is told to. */
const holdStrokes = (page: Page) =>
  page.addInitScript(() => {
    const Native = window.IntersectionObserver
    const waiting: (() => void)[] = []
    let holding = true
    window.drawStrokes = () => {
      holding = false
      for (const draw of waiting.splice(0)) draw()
    }
    window.IntersectionObserver = class extends Native {
      constructor(
        seen: IntersectionObserverCallback,
        options?: IntersectionObserverInit
      ) {
        super((entries, self) => {
          const { testid } = (entries[0].target as HTMLElement).dataset
          if (holding && testid === "brush-preview")
            waiting.push(() => seen(entries, self))
          else seen(entries, self)
        }, options)
      }
    }
  })

/** The studio, with a brush of the artist's in each of these sets. */
async function openStudio(page: Page, sets: readonly string[] = []) {
  await page.addInitScript(
    ([sets, brush]) => {
      if (localStorage.getItem("velura.brushes")) return
      const brushes = sets.map((set, order) => {
        const id = `own-${order}`
        return { id, name: `${set} brush`, set, order, brush }
      })
      localStorage.setItem(
        "velura.brushes",
        JSON.stringify({ brushes, textures: [], favourites: ["own-0"] })
      )
    },
    [sets, BUILTIN_BRUSHES[0]] as const
  )
  await page.goto("http://127.0.0.1:3101/tests/harness/studio.html")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

const setLoaded = (page: Page, loaded: boolean) =>
  page.evaluate((loaded) => window.fakeBrushes.setLoaded(loaded), loaded)

/** Where something ends up, once the sheet has risen into place. */
async function boxOf(page: Page, locator: Locator) {
  await library(page).evaluate((element) =>
    Promise.all(element.getAnimations().map((each) => each.finished))
  )
  return (await locator.boundingBox())!
}

/** How a placeholder is drawn: its colour, and its line in CSS pixels. */
const drawnAs = (at: Locator) =>
  placeholder(at).evaluate((svg) => {
    const box = svg.getBoundingClientRect()
    const line = getComputedStyle(svg.querySelector("path")!)
    return [line.stroke, line.strokeWidth, `${box.height} high`].join(", ")
  })

test("a card holds a still stroke until its own is drawn, in the same box", async ({
  page,
}) => {
  await holdStrokes(page)
  await openStudio(page)
  await openBrushLibrary(page)
  const [current, other] = [card(page, "Pencil"), card(page, "Airbrush")]
  for (const each of [current, other]) {
    await expect(placeholder(each)).toHaveCSS("opacity", "1")
    await expect(stroke(each)).toHaveCSS("opacity", "0")
  }
  expect(await drawnAs(current)).toBe(`${PREVIEW_ACTIVE}, 6px, 36 high`)
  expect(await drawnAs(other)).toBe(`${PREVIEW}, 6px, 36 high`)
  await other.hover()
  await expect(placeholder(other)).toHaveCSS("stroke", PREVIEW_ACTIVE)

  const before = await boxOf(page, other)
  const place = await placeholder(other).boundingBox()
  await expect(stroke(other)).toHaveCSS("transition-duration", "0.12s")
  await page.evaluate(() => window.drawStrokes())
  for (const each of [current, other]) {
    await expect(stroke(each)).toHaveCSS("opacity", "1")
    await expect(placeholder(each)).toHaveCSS("opacity", "0")
  }
  expect(await stroke(other).boundingBox()).toEqual(place)
  expect(await boxOf(page, other)).toEqual(before)
})

test("so does a row of the quick picker, with a finer one", async ({
  page,
}) => {
  await holdStrokes(page)
  await openStudio(page)
  await openBrushPicker(page)
  const [current, other] = [row(page, "Pencil"), row(page, "Airbrush")]
  await expect(placeholder(other)).toHaveCSS("opacity", "1")
  expect(await drawnAs(current)).toBe(`${PREVIEW_ACTIVE}, 4px, 24 high`)
  expect(await drawnAs(other)).toBe(`${PREVIEW}, 4px, 24 high`)
  await other.hover()
  await expect(placeholder(other)).toHaveCSS("stroke", PREVIEW_ACTIVE)
  await page.evaluate(() => window.drawStrokes())
  await expect(stroke(other)).toHaveCSS("opacity", "1")
  await expect(placeholder(other)).toHaveCSS("opacity", "0")
})

test("a stroke drawn before is there at once the next time", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushPicker(page)
  await expect(stroke(row(page, "Airbrush"))).toHaveCSS("opacity", "1")
  await page.keyboard.press("Escape")
  await expect(brushPicker(page)).toHaveCount(0)
  // Told as the row appears, before any stroke could be drawn again.
  const appeared = page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        new MutationObserver((_, self) => {
          const svg = document.querySelector("[data-testid=brush-placeholder]")
          if (!svg) return
          self.disconnect()
          resolve(getComputedStyle(svg).opacity)
        }).observe(document.body, { childList: true, subtree: true })
      })
  )
  await openBrushPicker(page)
  expect(await appeared).toBe("0")
})

test("built-in sets are named at once, over bars for what is still being read", async ({
  page,
}) => {
  await openStudio(page, ["Imported", "My inks"])
  await page.evaluate(() => localStorage.removeItem("velura.set-shape.paint"))
  await setLoaded(page, false)
  await openBrushLibrary(page)

  await expect(card(page, "Pencil")).toBeVisible()
  const boxes: Awaited<ReturnType<typeof boxOf>>[] = []
  for (const name of ["Favourites", "Built-in", "Imported"]) {
    const set = uncounted(page, name)
    const bar = set.locator("[data-slot=skeleton]")
    await expect(set).toBeVisible()
    await expect(bar).toHaveCSS("border-radius", "5px")
    await expect(bar).toHaveCSS("background-color", PREVIEW)
    expect(await boxOf(page, bar)).toMatchObject({ width: 16, height: 10 })
    boxes.push(await boxOf(page, set))
  }
  await expect(places(page)).toHaveCount(1)
  const own = await boxOf(page, places(page))
  expect(
    await boxOf(page, places(page).locator("[data-slot=skeleton]"))
  ).toMatchObject({ width: 72, height: 10 })
  const below = await boxOf(page, newSet(page))

  await setLoaded(page, true)
  await expect(places(page)).toHaveCount(0)
  await expect(library(page).locator("[data-slot=skeleton]")).toHaveCount(0)
  for (const [at, name] of ["Favourites", "Built-in", "Imported"].entries())
    expect(await boxOf(page, brushSet(page, name))).toEqual(boxes[at])
  expect(await boxOf(page, brushSet(page, "My inks"))).toEqual(own)
  expect(await boxOf(page, newSet(page))).toEqual(below)
})

test("as many places are held as there were sets the last time", async ({
  page,
}) => {
  await openStudio(page, ["Dry", "My inks", "Studies"])
  await setLoaded(page, false)
  await openBrushLibrary(page)
  await expect(places(page)).toHaveCount(3)
  await expect(uncounted(page, "Imported")).toHaveCount(0)
  const below = await boxOf(page, newSet(page))
  await setLoaded(page, true)
  await expect(brushSet(page, "Studies")).toBeVisible()
  expect(await boxOf(page, newSet(page))).toEqual(below)
})

test("the vector library waits for its own sets, and for no imports", async ({
  page,
}) => {
  await openStudio(page, ["Imported"])
  await page.evaluate(() => localStorage.removeItem("velura.set-shape.vector"))
  await setLoaded(page, false)
  await openBrushLibrary(page)
  await library(page).getByRole("radio", { name: "Vector" }).click()
  await expect(uncounted(page, "Built-in")).toBeVisible()
  await expect(uncounted(page, "Imported")).toHaveCount(0)
  await expect(places(page)).toHaveCount(1)
})

test("nothing is called empty or missing before it has been read", async ({
  page,
}) => {
  await openStudio(page, ["My inks"])
  await setLoaded(page, false)
  await openBrushLibrary(page)
  const nothing = library(page).getByText(/^(No favourites|No brushes match)/)
  const search = library(page).getByLabel("Search brushes")
  await uncounted(page, "Favourites").click()
  await expect(uncounted(page, "Favourites")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(nothing).toHaveCount(0)
  await search.fill("inks brush")
  await expect(card(page, "Pencil")).toHaveCount(0)
  await expect(nothing).toHaveCount(0)

  await setLoaded(page, true)
  await expect(card(page, "My inks brush")).toBeVisible()
  await search.fill("no such brush")
  await expect(nothing).toBeVisible()
  await search.fill("")
  await expect(card(page, "My inks brush")).toBeVisible()
})
