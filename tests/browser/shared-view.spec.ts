import {
  expect,
  type Locator,
  type Page,
  type Route,
  test,
} from "@playwright/test"

/**
 * The shared view (app redesign code 03), on the harness's page for it, with
 * the test answering for the picture. The measures are those of frames 14a to
 * 14p on "Share — view".
 */

/** One dot, for a picture: the frame it hangs in takes the painting's size. */
const PICTURE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
)

const DESK = { width: 1440, height: 900 }
const PHONE = { width: 390, height: 844 }

/** Opens the page and keeps each request for the picture until it is answered. */
async function open(
  page: Page,
  { name = "Winter branch", width = 2048, height = 1536, viewport = DESK } = {}
) {
  const asked: Route[] = []
  await page.route(/\/shared-painting/, (route) => {
    asked.push(route)
  })
  await page.setViewportSize(viewport)
  const label = new URLSearchParams({
    name,
    width: String(width),
    height: String(height),
  })
  // The load event would wait for the picture.
  await page.goto(`http://127.0.0.1:3101/tests/harness/share.html?${label}`, {
    waitUntil: "domcontentloaded",
  })
  const next = async () => {
    await expect.poll(() => asked.length).toBeGreaterThan(0)
    return asked.shift()!
  }
  return {
    arrives: async () =>
      (await next()).fulfill({ body: PICTURE, contentType: "image/png" }),
    fails: async () => (await next()).abort(),
  }
}

const painting = (page: Page) => page.getByTestId("shared-painting")
const onwards = (page: Page) => page.getByRole("link", { name: "Open Velura" })
const tryAgain = (page: Page) => page.getByRole("button", { name: /Try(ing)?/ })

async function box(locator: Locator) {
  const found = (await locator.boundingBox())!
  return {
    x: Math.round(found.x),
    y: Math.round(found.y),
    width: Math.round(found.width),
    height: Math.round(found.height),
  }
}

test("the painting hangs beside its label, their bottoms level", async ({
  page,
}) => {
  const picture = await open(page)
  await picture.arrives()

  await expect(page.getByRole("img", { name: "Winter branch" })).toBeVisible()
  expect(await box(painting(page))).toEqual({
    x: 80,
    y: 160,
    width: 880,
    height: 660,
  })
  const title = page.getByRole("heading", { name: "Winter branch" })
  expect(await box(title)).toEqual({ x: 1008, y: 665, width: 352, height: 39 })
  await expect(title).toHaveCSS("font-size", "32px")
  await expect(page.getByText("Shared from Velura")).toBeVisible()
  await expect(page.getByText("2048 × 1536 · view only")).toBeVisible()
  await expect(onwards(page)).toHaveAttribute("href", "/")
  expect(await box(onwards(page))).toMatchObject({
    x: 996,
    y: 788,
    height: 32,
  })
  // The logo is no way anywhere: the label's link is the one there is.
  await expect(page.getByRole("img", { name: "Velura" })).toBeVisible()
  await expect(page.getByRole("link")).toHaveCount(1)

  // At 1280 only the stage gives way.
  await page.setViewportSize({ width: 1280, height: 900 })
  expect(await box(painting(page))).toEqual({
    x: 80,
    y: 280,
    width: 720,
    height: 540,
  })
  expect(await box(title)).toMatchObject({ x: 848, y: 665 })
})

test("a tall painting fills the stage's height, and a long name takes two lines", async ({
  page,
}) => {
  const name = "Pagoda at dusk, second study for the autumn set of screens"
  const picture = await open(page, { name, width: 2480, height: 3508 })
  await picture.arrives()

  expect(await box(painting(page))).toEqual({
    x: 80,
    y: 128,
    width: 489,
    height: 692,
  })
  expect(await box(page.getByRole("heading", { name }))).toEqual({
    x: 1008,
    y: 626,
    width: 352,
    height: 78,
  })
  expect(await box(onwards(page))).toMatchObject({ y: 788 })
})

test("a small painting is not blown up past its own pixels", async ({
  page,
}) => {
  const picture = await open(page, { width: 400, height: 300 })
  await picture.arrives()

  expect(await box(painting(page))).toEqual({
    x: 80,
    y: 520,
    width: 400,
    height: 300,
  })
})

test("until the picture arrives its place is held, with bars in the label", async ({
  page,
}) => {
  const picture = await open(page)

  const place = { x: 80, y: 160, width: 880, height: 660 }
  await expect(painting(page)).toHaveCSS(
    "background-color",
    "rgb(222, 215, 201)"
  )
  expect(await box(painting(page))).toEqual(place)
  await expect(page.getByText("Shared from Velura")).toHaveCount(0)
  await expect(page.locator("[data-slot=skeleton]")).toHaveCount(3)
  // The name is there to be read out, if not yet to be seen.
  await expect(page.getByRole("heading", { name: "Winter branch" })).toHaveCSS(
    "width",
    "1px"
  )
  const link = await box(onwards(page))

  await page.emulateMedia({ colorScheme: "dark" })
  await expect(painting(page)).toHaveCSS("background-color", "rgb(38, 36, 32)")

  await picture.arrives()
  await expect(page.locator("[data-slot=skeleton]")).toHaveCount(0)
  await expect(painting(page)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  expect(await box(painting(page))).toEqual(place)
  expect(await box(onwards(page))).toEqual(link)
})

test("a picture that fails says so, and Try again fetches it again", async ({
  page,
}) => {
  const picture = await open(page)
  await picture.fails()

  await expect(
    page.getByRole("heading", { name: "Couldn't load this painting." })
  ).toBeVisible()
  await expect(
    page.getByText("Check your connection and try again.")
  ).toBeVisible()
  await expect(page.getByText("2048 × 1536 · view only")).toBeVisible()
  await expect(painting(page)).toBeHidden()
  const button = await box(tryAgain(page))
  expect(button).toMatchObject({ y: 570, height: 32 })
  // In the middle of the stage.
  expect(Math.abs(button.x + button.width / 2 - 520)).toBeLessThanOrEqual(1)

  await tryAgain(page).click()
  await expect(tryAgain(page)).toHaveAttribute("aria-busy", "true")
  await expect(page.getByText("Trying…")).toBeVisible()
  await expect(page.getByText("Trying…")).toHaveCSS(
    "color",
    "rgb(107, 101, 92)"
  )
  expect(await box(tryAgain(page))).toEqual(button)

  // Still no good: the button is there to press again.
  await picture.fails()
  await expect(page.getByText("Trying…")).toHaveCount(0)
  await expect(tryAgain(page)).not.toHaveAttribute("aria-busy")

  await tryAgain(page).click()
  await picture.arrives()
  await expect(page.getByRole("img", { name: "Winter branch" })).toBeVisible()
  await expect(tryAgain(page)).toHaveCount(0)
})

test("on a phone the label sits under the painting, in the same places", async ({
  page,
}) => {
  const picture = await open(page, { viewport: PHONE })
  await picture.arrives()

  // 268.5 high, so half a pixel either side of the drawn 269 from y 323.
  const hung = (await painting(page).boundingBox())!
  expect(hung).toMatchObject({ x: 16, width: 358 })
  expect(hung.height).toBeCloseTo(268.5, 0)
  expect(hung.y + hung.height).toBeCloseTo(592, 0)
  const title = page.getByRole("heading", { name: "Winter branch" })
  expect(await box(title)).toEqual({ x: 16, y: 620, width: 358, height: 24 })
  await expect(title).toHaveCSS("font-size", "20px")
  expect(await box(onwards(page))).toMatchObject({ x: 4, y: 728, height: 40 })
})

test("a phone's long name keeps to one line, and its Try again is 40 high", async ({
  page,
}) => {
  const name = "Pagoda at dusk, second study for the autumn set of screens"
  const picture = await open(page, { name, viewport: PHONE })
  await picture.fails()

  expect(await box(page.getByRole("heading", { name }))).toMatchObject({
    y: 620,
    height: 24,
  })
  expect(await box(tryAgain(page))).toMatchObject({ y: 418, height: 40 })
})
