import type { Locator, Page } from "@playwright/test"

import type { FakePalettes } from "../harness/fake-palettes"
import { expect, test } from "./studio-test"

/**
 * The colour picker's quieter states (app redesign 21): the keyboard through
 * it, palettes still on their way from the account, and a change that fails.
 * On the studio harness, whose palettes answer as a test has them.
 */

test.use({ viewport: { width: 1440, height: 900 } })

const picker = (page: Page) => page.getByTestId("colour-panel")
const report = (page: Page) => page.getByTestId("palette-report")
const tooltip = (page: Page) => page.getByRole("tooltip")
const swatch = (page: Page) =>
  page.getByRole("button", { name: "Colour", exact: true })
const palette = (page: Page, name: string) =>
  page.getByTestId(`palette-${name}`)
const coloursOf = (page: Page, name: string) =>
  palette(page, name).getByRole("button", {
    name: new RegExp(`^${name} colour \\d`),
  })
const add = (page: Page, name: string) =>
  page.getByRole("button", { name: `Add current colour to ${name}` })

const DUSK = ["#2e2a3b", "#5b4e6e", "#a3677a", "#d88b6a", "#f0c48c"]
const SUMI = ["#1e1c19", "#4a4740", "#7d796c", "#b5ad9e", "#e3dccf"]
const RECENT = [
  "#d9542b",
  "#1e1c19",
  "#8c8a84",
  "#e8a47c",
  "#c9c0b3",
  "#5e6b73",
  "#f0d2b6",
  "#3f3a33",
]
const PALETTES = [
  { id: "dusk", name: "Dusk", colors: DUSK },
  { id: "sumi", name: "Sumi", colors: SUMI },
]

type Kept = { recent?: string[]; palettes?: typeof PALETTES }

async function openStudio(
  page: Page,
  kept: Kept = { recent: RECENT, palettes: PALETTES }
) {
  await page.addInitScript(
    (state) => {
      if (!localStorage.getItem("velura.palettes"))
        localStorage.setItem("velura.palettes", JSON.stringify(state))
    },
    { recent: [], palettes: [], ...kept }
  )
  await page.goto("http://127.0.0.1:3101/tests/harness/studio.html")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

/** Opened by key, as the focus rings and tooltips are for the keyboard. */
async function openPicker(page: Page, kept?: Kept) {
  await openStudio(page, kept)
  await showPicker(page)
}

async function showPicker(page: Page) {
  await swatch(page).focus()
  await page.keyboard.press("Enter")
  await expect(picker(page)).toBeFocused()
}

/** Where the picker ends up, once it has risen into place. */
async function boxOf(locator: Locator) {
  await locator.evaluate((element) =>
    Promise.all(
      [element, element.parentElement!]
        .flatMap((each) => each.getAnimations())
        .map((each) => each.finished)
    )
  )
  return (await locator.boundingBox())!
}

const fake = <Name extends Exclude<keyof FakePalettes, "store">>(
  page: Page,
  name: Name,
  ...args: Parameters<FakePalettes[Name]>
) =>
  page.evaluate(
    ([name, args]) =>
      (window.fakePalettes[name] as (...all: unknown[]) => void)(...args),
    [name, args] as const
  )

const focused = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("aria-label"))

/** The shape of the focus ring round whatever has the focus. */
const ring = (locator: Locator) =>
  locator.evaluate((element) => {
    const { outlineWidth, outlineStyle, outlineOffset, outlineColor } =
      getComputedStyle(element)
    return [outlineWidth, outlineStyle, outlineOffset, outlineColor].join(" ")
  })
const RING = "2px solid 2px rgb(217, 84, 43)"

test.describe("the keyboard", () => {
  test("Tab goes through the picker, a row of swatches at a time", async ({
    page,
  }) => {
    await openPicker(page)
    const stops: (string | null | undefined)[] = []
    for (let press = 0; press < 13; press++) {
      await page.keyboard.press("Tab")
      stops.push(await focused(page))
    }
    expect(stops).toEqual([
      // First, though it stands to the right of the hex.
      "Eyedropper",
      "Hex colour",
      "Hue",
      // The lightness thumb is named by the words over it.
      null,
      "Recent colour #d9542b",
      "New palette",
      "Rename Dusk",
      "Palette options for Dusk",
      "Dusk colour 1, #2e2a3b",
      "Add current colour to Dusk",
      "Rename Sumi",
      "Palette options for Sumi",
      "Sumi colour 1, #1e1c19",
    ])
    const eyedropper = picker(page).getByRole("button", { name: "Eyedropper" })
    const hex = picker(page).getByRole("textbox", { name: "Hex colour" })
    expect((await boxOf(eyedropper)).x).toBeGreaterThan((await boxOf(hex)).x)
  })

  test("every stop has the ring, and on colour it has paper round it", async ({
    page,
  }) => {
    await openPicker(page)
    const hue = page.getByRole("slider", { name: "Hue" })
    const lightness = page.getByRole("slider", { name: "Lightness" })
    for (const stop of [
      hue,
      lightness,
      page.getByRole("button", { name: "Recent colour #d9542b" }),
      page.getByRole("button", { name: "New palette" }),
      page.getByRole("button", { name: "Rename Dusk" }),
      page.getByRole("button", { name: "Palette options for Dusk" }),
      coloursOf(page, "Dusk").first(),
      add(page, "Dusk"),
    ]) {
      await stop.focus()
      expect(await ring(stop)).toBe(RING)
    }
    for (const thumb of [hue, lightness]) {
      await thumb.focus()
      await expect(thumb).toHaveCSS(
        "box-shadow",
        /rgb\(251, 249, 244\) 0px 0px 0px 5px$/
      )
    }
    const field = page.getByRole("textbox", { name: "Hex colour" })
    await field.focus()
    expect(await ring(field.locator("xpath=.."))).toBe(RING)
  })

  test("the wheel's thumb names its keys beside the picker, for the keyboard only", async ({
    page,
  }) => {
    await openPicker(page)
    const box = await boxOf(picker(page))
    const thumb = page.getByRole("slider", { name: "Hue" })
    await thumb.hover()
    await page.waitForTimeout(600)
    await expect(tooltip(page)).toHaveCount(0)

    await thumb.focus()
    const shown = page.locator('[data-slot="tooltip-content"]')
    await expect(shown).toContainText(/Hue ?← →/)
    await expect(shown).toContainText(/Saturation ?↑ ↓/)
    const beside = async () => {
      const tip = (await shown.boundingBox())!
      const at = (await thumb.boundingBox())!
      expect(tip.x).toBeCloseTo(box.x + box.width + 8, 0)
      expect(
        Math.abs(tip.y + tip.height / 2 - (at.y + at.height / 2))
      ).toBeLessThanOrEqual(1)
    }
    await beside()
    // It keeps level with the thumb as that goes round.
    for (let press = 0; press < 6; press++)
      await page.keyboard.press("Shift+ArrowRight")
    await expect(beside).toPass()
  })

  test("icon buttons say what they are on focus", async ({ page }) => {
    await openPicker(page)
    for (const [name, says] of [
      ["New palette", "New palette"],
      ["Palette options for Dusk", "Palette options"],
      ["Add current colour to Dusk", "Add current colour"],
    ]) {
      await page.getByRole("button", { name }).focus()
      await expect(
        page.getByRole("tooltip", { name: says, exact: true })
      ).toBeVisible()
    }
  })

  test("arrows go between swatches, and Tab comes back to the one left", async ({
    page,
  }) => {
    const many = Array.from(
      { length: 11 },
      (_, index) => `#${(index + 1).toString(16).repeat(6)}`
    )
    await openPicker(page, {
      palettes: [{ id: "many", name: "Many", colors: many }],
    })
    const colours = coloursOf(page, "Many")
    await colours.first().focus()
    await page.keyboard.press("ArrowLeft")
    await expect(colours.first()).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("ArrowRight")
    await expect(colours.nth(2)).toBeFocused()
    // Eight to a row.
    await page.keyboard.press("ArrowDown")
    await expect(colours.nth(10)).toBeFocused()
    await page.keyboard.press("ArrowUp")
    await expect(colours.nth(2)).toBeFocused()
    // Nothing above it to go to, nor below the last row.
    await page.keyboard.press("ArrowUp")
    await expect(colours.nth(2)).toBeFocused()
    await colours.nth(8).focus()
    await page.keyboard.press("ArrowDown")
    await expect(colours.nth(8)).toBeFocused()
    // The row below is shorter, so its end is as near as it gets.
    await colours.nth(6).focus()
    await page.keyboard.press("ArrowDown")
    await expect(colours.nth(10)).toBeFocused()

    await colours.nth(2).focus()
    await page.keyboard.press("Tab")
    await expect(add(page, "Many")).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(colours.nth(2)).toBeFocused()
  })

  test("a focused palette colour shows its badge, and ⌫ takes it out", async ({
    page,
  }) => {
    await openPicker(page)
    const colours = coloursOf(page, "Dusk")
    const badge = palette(page, "Dusk").getByRole("button", {
      name: "Remove #a3677a",
    })
    await expect(badge).toHaveCSS("opacity", "0")
    await colours.nth(2).focus()
    await expect(badge).toHaveCSS("opacity", "1")
    await expect(tooltip(page)).toHaveText("Remove from Dusk ⌫")

    // The next colour takes its place, and the focus with it.
    await page.keyboard.press("Backspace")
    await expect(colours).toHaveCount(4)
    await expect(colours.nth(2)).toBeFocused()
    await expect(colours.nth(2)).toHaveAttribute("title", "#d88b6a")

    // At the end there is only the one before.
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Delete")
    await expect(colours).toHaveCount(3)
    await expect(colours.nth(2)).toBeFocused()

    for (let left = 2; left >= 0; left--) {
      await page.keyboard.press("Backspace")
      await expect(colours).toHaveCount(left)
    }
    await expect(add(page, "Dusk")).toBeFocused()
    // Nothing on the canvas heard any of it.
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled()
  })

  test("⌫ held down, or pressed again too soon, takes out one colour", async ({
    page,
  }) => {
    await openPicker(page)
    const colours = coloursOf(page, "Dusk")
    await colours.first().focus()
    await fake(page, "setHolding", true)
    await page.keyboard.down("Backspace")
    await page.keyboard.down("Backspace")
    await page.keyboard.up("Backspace")
    await page.keyboard.press("Backspace")
    await fake(page, "setHolding", false)
    await expect(colours).toHaveCount(4)
    await page.waitForTimeout(200)
    await expect(colours).toHaveCount(4)
  })

  test("two taken out before either is saved are the two that were pressed", async ({
    page,
  }) => {
    await openPicker(page)
    const colours = coloursOf(page, "Dusk")
    await colours.nth(3).focus()
    await fake(page, "setHolding", true)
    await page.keyboard.press("Backspace")
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Backspace")
    await fake(page, "setHolding", false)
    await expect(colours).toHaveCount(3)
    for (const [index, hex] of DUSK.slice(0, 3).entries())
      await expect(colours.nth(index)).toHaveAttribute("title", hex)
    await expect(colours.nth(2)).toBeFocused()
  })
})

test.describe("the palette menu", () => {
  const menuOf = async (page: Page, name: string) => {
    await page
      .getByRole("button", { name: `Palette options for ${name}` })
      .click()
    const menu = page.getByRole("menu")
    await expect(menu).toBeVisible()
    return menu
  }

  test("opens beside the picker, and renames", async ({ page }) => {
    await openPicker(page)
    const box = await boxOf(picker(page))
    const menu = await menuOf(page, "Sumi")
    expect((await boxOf(menu)).x).toBeCloseTo(box.x + box.width + 8, 0)
    await expect(menu.getByRole("menuitem")).toHaveText([
      "Rename",
      "Delete palette…",
    ])
    await menu.getByRole("menuitem", { name: "Rename" }).click()
    const name = page.getByRole("textbox", { name: "Palette name" })
    await expect(name).toBeFocused()
    await page.keyboard.type("Ink")
    await page.keyboard.press("Enter")
    await expect(palette(page, "Ink")).toBeVisible()
    await expect(page.getByRole("button", { name: "Rename Ink" })).toBeFocused()
  })

  test("a name opened again while it is being saved is left as it was saved", async ({
    page,
  }) => {
    await openPicker(page)
    await page.getByRole("button", { name: "Rename Dusk" }).focus()
    await page.keyboard.press("Enter")
    await page.keyboard.type("Evening")
    await fake(page, "setHolding", true)
    await page.keyboard.press("Enter")
    await page.keyboard.press("Enter")
    const name = page.getByRole("textbox", { name: "Palette name" })
    await expect(name).toHaveValue("Dusk")
    await fake(page, "setHolding", false)
    await expect(palette(page, "Evening")).toBeVisible()
    await page.keyboard.press("Tab")
    await expect(name).toHaveCount(0)
    await page.waitForTimeout(200)
    await expect(palette(page, "Evening")).toBeVisible()
  })

  test("asks before it deletes, and Escape closes only what is in front", async ({
    page,
  }) => {
    await openPicker(page)
    await menuOf(page, "Sumi")
    await page.keyboard.press("Escape")
    await expect(page.getByRole("menu")).toHaveCount(0)
    await expect(picker(page)).toBeVisible()

    const ask = async () => {
      const menu = await menuOf(page, "Sumi")
      await menu.getByRole("menuitem", { name: "Delete palette…" }).click()
      const dialog = page.getByRole("alertdialog", { name: "Delete Sumi?" })
      await expect(dialog).toBeVisible()
      return dialog
    }
    const dialog = await ask()
    await expect(dialog).toContainText(
      "Its 5 colours go with it. This cannot be undone."
    )
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(picker(page)).toBeVisible()
    await expect(palette(page, "Sumi")).toBeVisible()

    await (await ask()).getByRole("button", { name: "Delete palette" }).click()
    await expect(palette(page, "Sumi")).toHaveCount(0)
    await expect(palette(page, "Dusk")).toBeVisible()
    await expect(picker(page)).toBeFocused()
  })
})

test.describe("palettes on their way", () => {
  const places = (page: Page) =>
    picker(page).locator('[data-slot="skeleton"].rounded-full')

  test("hold their places in the shape of the last read, and move nothing", async ({
    page,
  }) => {
    await openPicker(page)
    const before = await boxOf(picker(page))
    const at = await add(page, "Sumi").boundingBox()
    await page.reload()
    await expect(page.getByRole("main")).toHaveAttribute(
      "data-engine-status",
      "ready"
    )
    await fake(page, "setLoaded", false)
    await showPicker(page)
    await expect(places(page)).toHaveCount(18)
    await expect(picker(page)).toHaveAttribute("aria-busy", "true")
    expect(await boxOf(picker(page))).toEqual(before)
    const start = page.getByRole("button", { name: "New palette" })
    await expect(start).toHaveAttribute("aria-disabled", "true")
    // The rest of the picker works already.
    await page.getByRole("textbox", { name: "Hex colour" }).fill("#3d7ac2")
    await expect(page.getByTestId("current-colour")).toHaveAttribute(
      "data-colour",
      "#3d7ac2"
    )

    await fake(page, "setLoaded", true)
    await expect(places(page)).toHaveCount(0)
    expect(await boxOf(picker(page))).toEqual(before)
    expect(await add(page, "Sumi").boundingBox()).toEqual(at)
    await expect(start).not.toHaveAttribute("aria-disabled", "true")
  })

  test("a first visit holds a row of 8 and a palette of 5", async ({
    page,
  }) => {
    await openStudio(page, {})
    await page.evaluate(() => localStorage.removeItem("velura.palette-shape"))
    await fake(page, "setLoaded", false)
    await showPicker(page)
    await expect(places(page)).toHaveCount(13)
    await expect(picker(page).getByText(/collect here/)).toHaveCount(0)
  })

  test("with none the last time, the lines keep their height", async ({
    page,
  }) => {
    await openPicker(page, {})
    const before = await boxOf(picker(page))
    await page.keyboard.press("Escape")
    await fake(page, "setLoaded", false)
    await showPicker(page)
    await expect(places(page)).toHaveCount(0)
    await expect(picker(page).getByText(/collect here/)).toBeHidden()
    await expect(picker(page).getByText(/^No palettes yet/)).toBeHidden()
    expect(await boxOf(picker(page))).toEqual(before)
    await fake(page, "setLoaded", true)
    await expect(picker(page).getByText(/collect here/)).toBeVisible()
    expect(await boxOf(picker(page))).toEqual(before)
  })
})

test.describe("a change that fails", () => {
  test("says so beside the picker, where nothing moves", async ({ page }) => {
    await openPicker(page)
    const before = await boxOf(picker(page))
    await fake(page, "fail", "unreachable")
    await page.getByRole("button", { name: "Rename Dusk" }).click()
    await page.keyboard.type("Dusk evening")
    await page.keyboard.press("Enter")

    await expect(report(page)).toHaveRole("alert")
    await expect(report(page)).toContainText("Couldn't rename Dusk")
    await expect(report(page)).toContainText(
      "The new name, Dusk evening, wasn't saved, so it's still Dusk."
    )
    await expect(report(page)).toContainText(
      "Check your connection, then try again."
    )
    const box = await boxOf(report(page))
    expect(box.width).toBe(300)
    expect(box.x).toBeCloseTo(before.x + before.width + 8, 0)
    expect(box.y).toBeCloseTo(before.y, 0)
    expect(await boxOf(picker(page))).toEqual(before)

    // The old name is back, in the field too.
    await page.getByRole("button", { name: "Rename Dusk" }).click()
    await expect(
      page.getByRole("textbox", { name: "Palette name" })
    ).toHaveValue("Dusk")
    await page.keyboard.press("Escape")

    // Something else going through does not take it down.
    await fake(page, "fail", null)
    await add(page, "Sumi").click()
    await expect(coloursOf(page, "Sumi")).toHaveCount(6)
    await expect(report(page)).toBeVisible()
    await report(page).getByRole("button", { name: "Dismiss" }).click()
    await expect(report(page)).toHaveCount(0)
    await expect(picker(page)).toBeFocused()
  })

  test("Try again repeats it, and takes the card down once it is through", async ({
    page,
  }) => {
    await openPicker(page)
    await fake(page, "fail", "unreachable")
    await page.getByRole("textbox", { name: "Hex colour" }).fill("#d9542b")
    await add(page, "Dusk").click()
    await expect(report(page)).toContainText("Couldn't add #D9542B to Dusk")
    await expect(coloursOf(page, "Dusk")).toHaveCount(5)

    const again = report(page).getByRole("button", { name: "Try again" })
    const width = (await again.boundingBox())!.width
    const title = await report(page).getByRole("heading").elementHandle()
    await fake(page, "setHolding", true)
    await again.focus()
    await page.keyboard.press("Enter")
    await expect(again).toHaveAttribute("aria-busy", "true")
    expect((await again.boundingBox())!.width).toBe(width)
    await page.keyboard.press("Enter")
    await fake(page, "setHolding", false)
    // Still no connection.
    await expect(again).not.toHaveAttribute("aria-busy", "true")
    await expect(again).toBeFocused()
    // Put there anew, which is what has it read out a second time.
    expect(await title!.evaluate((element) => element.isConnected)).toBe(false)

    await fake(page, "fail", null)
    await page.keyboard.press("Enter")
    await expect(report(page)).toHaveCount(0)
    await expect(coloursOf(page, "Dusk")).toHaveCount(6)
    await expect(picker(page)).toBeFocused()
  })

  test("a full palette offers a new one for the colour", async ({ page }) => {
    await openPicker(page, {
      palettes: [
        {
          id: "full",
          name: "Full",
          colors: Array.from({ length: 256 }, () => "#1e1c19"),
        },
      ],
    })
    await page.getByRole("textbox", { name: "Hex colour" }).fill("#d9542b")
    await add(page, "Full").click()
    await expect(report(page)).toContainText(
      "A palette holds at most 256 colours."
    )
    await report(page)
      .getByRole("button", { name: "Start a new palette" })
      .click()
    await expect(report(page)).toHaveCount(0)
    await expect(
      page.getByRole("textbox", { name: "Palette name" })
    ).toBeFocused()
    await expect(coloursOf(page, "Untitled palette")).toHaveAttribute(
      "title",
      "#d9542b"
    )
  })

  test("signed out, it offers to sign in; deleted elsewhere, nothing", async ({
    page,
  }) => {
    await openPicker(page)
    await fake(page, "fail", { rule: "Sign in to keep your palettes." })
    await add(page, "Dusk").click()
    await expect(report(page)).toContainText("Couldn't save the change to Dusk")
    await expect(
      report(page).getByRole("link", { name: "Sign in" })
    ).toHaveAttribute("href", "/signin")

    await fake(page, "fail", { rule: "That palette does not exist." })
    await add(page, "Sumi").click()
    await expect(report(page)).toContainText("That palette does not exist.")
    await expect(report(page).getByRole("button")).toHaveCount(1)
  })

  test("goes with the picker, and one that fails after that is a toast", async ({
    page,
  }) => {
    // By the keyboard throughout: under a mouse the tooltip can be on its way
    // in at the very moment of the Escape, and Radix has it keep the key.
    await openPicker(page)
    await fake(page, "fail", "unreachable")
    await add(page, "Dusk").press("Enter")
    await expect(report(page)).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(report(page)).toHaveCount(0)
    await showPicker(page)
    await expect(report(page)).toHaveCount(0)

    await fake(page, "setHolding", true)
    await add(page, "Dusk").press("Enter")
    await page.keyboard.press("Escape")
    await expect(picker(page)).toHaveCount(0)
    await fake(page, "setHolding", false)
    await expect(
      page.getByText(/^Couldn't add #.{6} to Dusk\. The colour wasn't saved/)
    ).toBeVisible()
  })

  test("in a narrow window the card lies over the picker's side", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1180 })
    await openPicker(page)
    await fake(page, "fail", "unreachable")
    await add(page, "Dusk").click()
    const narrow = await boxOf(report(page))
    expect(narrow.x + narrow.width).toBeCloseTo(820 - 8, 0)
    expect(narrow.y).toBeCloseTo((await boxOf(picker(page))).y, 0)
    // With room again, it goes back beside it.
    await page.setViewportSize({ width: 1440, height: 1180 })
    const box = await boxOf(picker(page))
    await expect
      .poll(async () => (await report(page).boundingBox())!.x)
      .toBeCloseTo(box.x + box.width + 8, 0)
  })
})
