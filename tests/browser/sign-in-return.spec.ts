import type { Page } from "@playwright/test"

import { fakeAccount } from "./fake-account"
import { expect, test } from "./studio-test"

/**
 * From the studio's Share link tab to a code by email and back (app redesign
 * code 15), through the app's own screens on the harness's app page. Nothing
 * leaves the browser: an account made up here answers for the deployment.
 */

test.use({ viewport: { width: 1440, height: 900 } })

/** Opens the studio signed out. */
async function openStudio(page: Page) {
  await page.goto("http://127.0.0.1:3101/")
  await ready(page)
}

const studio = (page: Page) => page.getByRole("main")

async function ready(page: Page) {
  await expect(studio(page)).toHaveAttribute("data-engine-status", "ready", {
    timeout: 20_000,
  })
}

const card = (page: Page) =>
  page.getByRole("dialog", { name: "Share & export", exact: true })

async function openLinkTab(page: Page) {
  await page
    .getByRole("button", { name: "Share & export", exact: true })
    .click()
  await card(page).getByRole("tab", { name: "Share link" }).click()
}

/** A stroke across the middle, kept on this device. */
async function paint(page: Page) {
  await page.mouse.move(500, 450)
  await page.mouse.down()
  await page.mouse.move(900, 450, { steps: 8 })
  await page.mouse.up()
  await expect(
    page.getByRole("button", { name: "Undo", exact: true })
  ).toBeEnabled()
}

/** What is on the canvas, clear of the edges and of the cursor. */
async function canvasOf(page: Page) {
  await page.mouse.move(700, 250)
  return await page.screenshot({
    clip: { x: 480, y: 400, width: 440, height: 100 },
  })
}

async function signIn(page: Page) {
  await page.getByRole("textbox", { name: "Email" }).fill("artist@example.com")
  await page.getByRole("button", { name: "Send me a code" }).click()
  await page.getByRole("textbox", { name: "Code" }).fill("12345678")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
}

test("signing in to share comes back to the same painting", async ({
  page,
}) => {
  const account = await fakeAccount(page)
  await openStudio(page)
  const blank = await canvasOf(page)
  await paint(page)
  await openLinkTab(page)
  const link = card(page).getByRole("link", { name: "Sign in" })
  await expect(link).toHaveAttribute("href", /^\/signin\?painting=local-/)
  await page.keyboard.press("Escape")
  const before = await canvasOf(page)
  expect(before.equals(blank)).toBe(false)

  await openLinkTab(page)
  await link.click()
  const letGo = account.hold()
  await signIn(page)
  await expect(page.getByText("Moving from this device…")).toBeVisible()
  await expect(page).toHaveURL(/\/signin\?painting=/)
  letGo()

  await expect(
    page.getByText("Your local drawing is now in your library.")
  ).toBeVisible()
  await expect(page).toHaveURL(/\/d\/painting-1$/)
  await ready(page)
  expect(account.named("documents:claimAnonymous")).toHaveLength(1)
  await expect
    .poll(async () => (await canvasOf(page)).equals(before))
    .toBe(true)

  // And there is an account to keep a link on now.
  await openLinkTab(page)
  await expect(card(page)).toContainText("Not shared")
  await expect(
    card(page).getByRole("button", { name: "Create link" })
  ).toBeEnabled()
})

test("a painting that cannot be moved leads to the library, which says so once", async ({
  page,
}) => {
  await fakeAccount(page, { refuses: true })
  await openStudio(page)
  await paint(page)
  await openLinkTab(page)
  await card(page).getByRole("link", { name: "Sign in" }).click()
  await signIn(page)
  await expect(page).toHaveURL(/\/library$/)
  await expect(page.locator("[data-sonner-toast][data-type=error]")).toHaveText(
    "Some local drawings could not be uploaded. They are safe on this device and will retry next time."
  )
})

test("signing in from anywhere else ends in the library", async ({ page }) => {
  await fakeAccount(page)
  await openStudio(page)
  await paint(page)
  await page
    .getByRole("link", { name: "Documents: sign in to keep this painting" })
    .click()
  await signIn(page)
  await expect(page).toHaveURL(/\/library$/)
  await expect(
    page.getByText("Your local drawing is now in your library.")
  ).toBeVisible()
})

test("signing in from the top edge takes the painting along", async ({
  page,
}) => {
  await fakeAccount(page)
  await openStudio(page)
  await paint(page)
  await page.getByRole("link", { name: "Sign in", exact: true }).click()
  await signIn(page)
  await expect(page).toHaveURL(/\/library$/)
  await expect(
    page.getByText("Your local drawing is now in your library.")
  ).toBeVisible()
})
