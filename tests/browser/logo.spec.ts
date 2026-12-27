import { expect, type Page, test } from "@playwright/test"

/**
 * The logo where the app wears it (app redesign code 01). The measures are the
 * drawn ones: frame 13a for the sign-in title, "Brand — logo" for the icons.
 */

const VERMILION = "rgb(217, 84, 43)"

test("the sign-in title ends in the logo and reads as one heading", async ({
  page,
}) => {
  test.skip(!process.env.NEXT_PUBLIC_CONVEX_URL, "needs NEXT_PUBLIC_CONVEX_URL")
  // Nothing leaves the browser: this stands in for the server, and says nothing.
  await page.routeWebSocket(/\/sync$/, () => {})
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("/signin")

  const title = page.getByRole("heading")
  await expect(title).toHaveCount(1)
  await expect(title).toHaveAccessibleName("Sign in to Velura")
  // The title's logo is the only one: there is none top-left.
  const logo = page.getByRole("img", { name: "Velura" })
  await expect(logo).toHaveCount(1)

  const [v, elura] = await title.getByRole("img").locator("path").all()
  const [titleBox, vBox] = [await title.boundingBox(), await v.boundingBox()]
  expect(Math.abs(vBox!.height - 25.5)).toBeLessThan(0.5)
  expect(Math.abs(vBox!.x - titleBox!.x - 148)).toBeLessThan(2)
  expect(Math.abs(vBox!.y - titleBox!.y - 6)).toBeLessThan(1)

  await expect(v).toHaveCSS("fill", VERMILION)
  await expect(elura).toHaveCSS("fill", "rgb(30, 28, 25)")
  await page.emulateMedia({ colorScheme: "dark" })
  await expect(v).toHaveCSS("fill", VERMILION)
  await expect(elura).toHaveCSS("fill", "rgb(236, 230, 218)")
  await expect(title).toHaveCSS("color", "rgb(236, 230, 218)")
})

/** The look of an icon: its corner, the tile above the V, and the V's colour. */
const look = (page: Page, href: string) =>
  page.evaluate(async (src) => {
    const image = new Image()
    image.src = src
    await image.decode()
    const context = new OffscreenCanvas(160, 160).getContext("2d")!
    context.drawImage(image, 0, 0, 160, 160)
    const at = (x: number, y: number) =>
      [...context.getImageData(x, y, 1, 1).data].join(" ")
    // The V's stem: every cut of it is painted here, at 32% across, 40% down.
    return { corner: at(0, 0), tile: at(80, 20), v: at(52, 64) }
  }, href)

test("the V is the icon, on a light tile and on a dark one in dark mode", async ({
  page,
}) => {
  await page.goto("/")
  const icon = async (link: string) =>
    look(page, (await page.locator(link).getAttribute("href"))!)

  const paper = "251 249 244 255"
  const ink = "30 28 25 255"
  const vermilion = "217 84 43 255"
  const clear = "0 0 0 0"
  expect(
    await icon('link[rel="icon"][media="(prefers-color-scheme: light)"]')
  ).toEqual({ corner: clear, tile: paper, v: vermilion })
  expect(
    await icon('link[rel="icon"][media="(prefers-color-scheme: dark)"]')
  ).toEqual({ corner: clear, tile: ink, v: vermilion })
  // For browsers that take neither SVG nor `media`.
  expect(await icon('link[rel="icon"][href*="favicon.ico"]')).toEqual({
    corner: clear,
    tile: paper,
    v: vermilion,
  })
  // A home screen rounds the tile itself, so this one fills its square.
  expect(await icon('link[rel="apple-touch-icon"]')).toEqual({
    corner: paper,
    tile: paper,
    v: vermilion,
  })
})
