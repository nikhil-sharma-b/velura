import { expect, test, type Locator, type Page } from "@playwright/test"

/**
 * What the top edge says in words (app redesign code 48): signed out, that the
 * painting is on this device only and how to sign in (40k, 40l); and that
 * drying is paused (40m–40o). No edge is pinned, as what hides is part of it.
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

const HARNESS = "http://127.0.0.1:3101/tests/harness/studio.html?size=1440x900"
const MIDDLE = [720, 450] as const
const TOP_STRIP = [720, 8] as const

const topEdge = (page: Page) => page.getByTestId("edge-top")
/** The left of the top edge, which hides; the pill stands outside it. */
const tools = (page: Page) => topEdge(page).locator("[data-fades]").first()
const words = (page: Page) => page.getByText("On this device only")
const signIn = (page: Page) =>
  page.getByRole("link", { name: "Sign in", exact: true })
const name = (page: Page) =>
  topEdge(page).locator("button[aria-haspopup=dialog]").first()
const pin = (page: Page) =>
  page.getByRole("button", { name: "Pin tools on the top edge" })
const pill = (page: Page) => page.getByRole("button", { name: "Drying paused" })
const bar = (page: Page) => page.getByRole("toolbar")

async function openStudio(page: Page, url = "/") {
  await page.goto(url)
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.mouse.move(...MIDDLE)
}

async function reveal(page: Page) {
  await page.mouse.move(...TOP_STRIP)
  await expect(tools(page)).toHaveCSS("opacity", "1")
  // It settles into place for a little longer than it fades.
  await expect(tools(page)).toHaveCSS("translate", "0px")
}

/** Pauses drying, or lets it go on, leaving the focus nowhere. */
async function toggleDrying(page: Page) {
  await page.keyboard.press("ControlOrMeta+k")
  const search = page.getByRole("combobox", { name: "Search commands" })
  await search.fill("Pause or resume drying")
  await page.getByRole("option", { name: "Pause or resume drying" }).click()
  await expect(search).toBeHidden()
  await page.evaluate(() => (document.activeElement as HTMLElement).blur())
}

/** Where something is, to the pixel. */
async function box(locator: Locator) {
  const { x, y, width, height } = (await locator.boundingBox())!
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  }
}
const end = async (locator: Locator) => {
  const { x, width } = await box(locator)
  return x + width
}

/** The gaps of 40k: name, words, Sign in, pin. */
async function expectSignedOutRow(page: Page) {
  // The name's text ends 8 inside its chip, and the words are 20 from it.
  expect((await box(words(page))).x - (await end(name(page)))).toBe(12)
  expect((await box(signIn(page))).x - (await end(words(page)))).toBeCloseTo(
    8,
    -0.5
  )
  expect((await box(signIn(page))).height).toBe(28)
  expect((await box(pin(page))).x - (await end(signIn(page)))).toBe(8)
}

test("signed out, the top edge says where the painting is, with a way to sign in", async ({
  page,
}) => {
  await openStudio(page)
  await expect(tools(page)).toHaveCSS("opacity", "0")

  await reveal(page)
  await expect(words(page)).toBeVisible()
  await expect(signIn(page)).toHaveAttribute("href", "/signin")
  await expectSignedOutRow(page)

  await signIn(page).click()
  await expect(page).toHaveURL(/\/signin$/)
})

test("the painting on its way open says it too, in the same places", async ({
  page,
  context,
}) => {
  // Against the studio once open, as text is as wide as the platform draws it.
  const places = async (of: Page) => [
    await box(words(of)),
    await box(signIn(of)),
    await box(pin(of)),
  ]
  await openStudio(page)
  await reveal(page)
  const open = await places(page)

  const held = await context.newPage()
  // The graphics card never answers, so the painting stays on its way.
  await held.addInitScript(() => {
    navigator.gpu.requestAdapter = () => new Promise(() => {})
  })
  await held.goto("/")
  await expect(held.getByTestId("opening-screen")).toContainText(
    "On this device only"
  )
  await expect(signIn(held)).toHaveAttribute("href", "/signin")
  expect(await places(held)).toEqual(open)
})

test("signed in, there is nothing to say", async ({ page }) => {
  await openStudio(page, HARNESS)
  await reveal(page)
  await expect(words(page)).toHaveCount(0)
  await expect(signIn(page)).toHaveCount(0)
})

for (const [who, url] of [
  ["signed out", "/"],
  ["signed in", HARNESS],
]) {
  test(`${who}, the Drying paused pill stays after the pin and a press resumes`, async ({
    page,
  }) => {
    await openStudio(page, url)
    await reveal(page)
    const before = [await box(name(page)), await box(pin(page))]
    await expect(pill(page)).toHaveCount(0)

    await toggleDrying(page)
    await reveal(page)
    const shown = await box(pill(page))
    expect(shown).toMatchObject({ y: 26, height: 28 })
    expect(shown.x - (await end(pin(page)))).toBe(12)
    // Nothing moved to make room.
    expect([await box(name(page)), await box(pin(page))]).toEqual(before)

    await page.mouse.move(...MIDDLE)
    await expect(tools(page)).toHaveCSS("opacity", "0")
    await expect(topEdge(page)).toHaveCSS("opacity", "1")
    await expect(pill(page)).toBeVisible()
    expect(await box(pill(page))).toEqual(shown)

    await pill(page).hover()
    await expect(page.getByRole("tooltip")).toHaveText("Resume drying")
    await expect(tools(page)).toHaveCSS("opacity", "0")
    await pill(page).click()
    await expect(pill(page)).toHaveCount(0)
    await reveal(page)
    await name(page).click()
    await expect(
      page.getByRole("switch", { name: "Pause drying" })
    ).not.toBeChecked()
  })
}

test("the keyboard reaches the pill after the pin, and zen puts it away", async ({
  page,
}) => {
  await openStudio(page)
  await toggleDrying(page)
  await pin(page).focus()
  await page.keyboard.press("Tab")
  await expect(pill(page)).toBeFocused()
  await expect(tools(page)).toHaveCSS("opacity", "1")

  await page.evaluate(() => (document.activeElement as HTMLElement).blur())
  await page.keyboard.press("f")
  await expect(pill(page)).toBeHidden()
  await page.keyboard.press("Escape")
  await expect(pill(page)).toBeVisible()

  await pill(page).focus()
  await page.keyboard.press("Enter")
  await expect(pill(page)).toHaveCount(0)
})

test("a tool's bar stands under the top edge where the pill would run into it", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("m")
  await expect.poll(async () => (await box(bar(page))).y).toBe(28)
  await toggleDrying(page)
  await expect.poll(async () => (await box(bar(page))).y).toBe(76)
  await pill(page).click()
  await expect.poll(async () => (await box(bar(page))).y).toBe(28)

  // Signed out, a 1280 window has no room beside what the top edge says.
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect.poll(async () => (await box(bar(page))).y).toBe(76)
})

test("where the pill has room, a tool's bar keeps its place", async ({
  page,
}) => {
  await openStudio(page, HARNESS)
  await page.keyboard.press("m")
  await toggleDrying(page)
  await expect(pill(page)).toBeVisible()
  expect((await box(bar(page))).y).toBe(28)
})

test("signed in, a tool's bar is in line with the top edge at 1280 too", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await openStudio(page, HARNESS)
  await page.keyboard.press("m")
  await expect.poll(async () => (await box(bar(page))).y).toBe(28)
})
