import { expect, test, type Page } from "@playwright/test"
import { PNG } from "pngjs"

/**
 * The empty-paper theme (app redesign code 17): the canvas surround follows
 * the theme, in the page before the engine starts and in the engine after,
 * the app is set in Inter, and reduced motion keeps the fades alone.
 */

const PAPER = [244, 240, 232]
const DARK_MATTING = [48, 49, 54]

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

/** Beside the document once it is zoomed out, clear of every panel. */
async function surround(page: Page): Promise<number[]> {
  const image = PNG.sync.read(
    await page.getByRole("img", { name: "Drawing canvas" }).screenshot()
  )
  const x = Math.round(image.width / 4)
  const y = Math.round(image.height / 2)
  const offset = (y * image.width + x) * 4
  return [...image.data.subarray(offset, offset + 3)]
}

const pageSurround = (page: Page) =>
  page
    .getByRole("main")
    .evaluate((main) => getComputedStyle(main).backgroundColor)

test("the canvas surround is the theme's, in the page and the engine", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" })
  await openStudio(page)
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "Zoom out" }).click()
  await expect.poll(() => surround(page)).toEqual(PAPER)
  expect(await pageSurround(page)).toBe(`rgb(${PAPER.join(", ")})`)

  // By key, which changes React's theme before the class on the page.
  await page.keyboard.press("d")
  await expect.poll(() => surround(page)).toEqual(DARK_MATTING)
  expect(await pageSurround(page)).toBe(`rgb(${DARK_MATTING.join(", ")})`)
  await page.keyboard.press("d")
  await expect.poll(() => surround(page)).toEqual(PAPER)
})

test("a studio opened in dark starts with the dark surround", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await openStudio(page)
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "Zoom out" }).click()
  await expect.poll(() => surround(page)).toEqual(DARK_MATTING)
})

test("the app is set in Inter, and sizes and zoom in tabular figures", async ({
  page,
}) => {
  await openStudio(page)
  const family = await page
    .locator("body")
    .evaluate((body) => getComputedStyle(body).fontFamily)
  expect(family).toMatch(/^"?Inter/)
  for (const label of ["Zoom level", "Size"]) {
    const field = page
      .getByLabel(label)
      .or(page.getByRole("button", { name: new RegExp(`^${label}: `) }))
      .first()
    const numbers = await field.evaluate((element) =>
      [element, ...element.querySelectorAll("*")].map(
        (part) => getComputedStyle(part).fontVariantNumeric
      )
    )
    expect(numbers).toContain("tabular-nums")
  }
})

test("with reduced motion a menu fades in and does not travel", async ({
  page,
}) => {
  /** The first frame of a menu's entrance, held by stopping the clock. */
  async function entrance() {
    await openStudio(page)
    await page.keyboard.press("ControlOrMeta+k")
    await page
      .getByRole("combobox", { name: "Search commands" })
      .fill("preferences")
    await page.keyboard.press("Enter")
    const theme = page
      .getByRole("dialog", { name: "Preferences" })
      .getByRole("combobox", { name: "Theme" })
    await expect(theme).toBeVisible()
    const clock = await page.context().newCDPSession(page)
    await clock.send("Animation.enable")
    await clock.send("Animation.setPlaybackRate", { playbackRate: 0 })
    await theme.focus()
    await page.keyboard.press("Enter")
    return page.locator('[data-slot="select-content"]').evaluate((element) => {
      const { opacity, transform } = getComputedStyle(element)
      return { opacity, still: new DOMMatrix(transform).isIdentity }
    })
  }
  await page.emulateMedia({ reducedMotion: "no-preference" })
  expect(await entrance()).toEqual({ opacity: "0", still: false })
  await page.emulateMedia({ reducedMotion: "reduce" })
  expect(await entrance()).toEqual({ opacity: "0", still: true })
})

test("with reduced motion the phone drawer fades and does not travel", async ({
  page,
}) => {
  // Only a signed-in library opens the drawer, so this gives the page vaul's
  // own stylesheet and an element marked up as vaul marks its drawer.
  await page.goto("/signin")
  await page.addStyleTag({ path: "node_modules/vaul/style.css" })
  const motion = () =>
    page.evaluate(() =>
      ["open", "closed"].map((state) => {
        const drawer = document.createElement("div")
        for (const [name, value] of [
          ["data-vaul-drawer", ""],
          ["data-vaul-snap-points", "false"],
          ["data-vaul-drawer-direction", "bottom"],
          ["data-state", state],
        ])
          drawer.setAttribute(name, value)
        document.body.append(drawer)
        const { animationName, transitionProperty } = getComputedStyle(drawer)
        drawer.remove()
        return [animationName, transitionProperty]
      })
    )
  await page.emulateMedia({ reducedMotion: "no-preference" })
  expect(await motion()).toEqual([
    ["slideFromBottom", "transform"],
    ["slideToBottom", "transform"],
  ])
  await page.emulateMedia({ reducedMotion: "reduce" })
  expect(await motion()).toEqual([
    ["fadeIn", "none"],
    ["fadeOut", "none"],
  ])
})
