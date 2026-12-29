import { expect, type Locator, type Page, test } from "@playwright/test"
import { ConvexError } from "convex/values"

import { fakeAccount, LATER, signedIn } from "./fake-account"

/**
 * The four error pages (app redesign 16). The page not found and the share link
 * are the app's own; the server error stands behind Next's error boundary on a
 * harness page, and a document that is not there is asked of an account made up
 * in the browser.
 */

test.use({ viewport: { width: 1440, height: 900 } })

const APP = "http://127.0.0.1:3101"

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true })

/** Where something is drawn, to the nearest pixel. */
async function box(locator: Locator) {
  const { x, y, width, height } = (await locator.boundingBox())!
  return [x, y, width, height].map(Math.round)
}

/**
 * How far down a thing is, and how high. How wide a label sets is the
 * platform's, a pixel or two either way, and the harness pages have no Inter at
 * all: a button that fits its label is not held to a width, or to where that
 * puts it.
 */
async function level(locator: Locator) {
  const [, y, , height] = await box(locator)
  return [y, height]
}

/** Open Velura as drawn: in the middle, with its own room round the label. */
async function expectOpenVelura(
  page: Page,
  { middle, y, height }: { middle: number; y: number; height: number }
) {
  const open = page.getByRole("link", { name: "Open Velura" })
  expect(await level(open)).toEqual([y, height])
  const [x, , width] = await box(open)
  expect(Math.abs(x + width / 2 - middle)).toBeLessThanOrEqual(1)
  await expect(open).toHaveCSS("padding-left", "14px")
  await expect(open).toHaveCSS("padding-right", "12px")
  await expect(open).toHaveCSS("column-gap", "8px")
  await expect(open).toHaveAttribute("href", "/")
}

const picture = (page: Page) => page.locator('main svg[viewBox="0 0 320 214"]')
const logo = (page: Page) => page.getByRole("img", { name: "Velura" })

test("an address Velura doesn't serve answers 404", async ({ page }) => {
  const response = await page.goto("/nothing/at/this/address")
  expect(response!.status()).toBe(404)
  await expect(heading(page, "There's nothing at this address.")).toBeVisible()
  await expect(
    page.getByText("The link may be mistyped, or the page has moved.")
  ).toBeVisible()
  // As 16a draws it.
  expect(await box(logo(page))).toEqual([80, 64, 59, 24])
  expect(await box(picture(page))).toEqual([560, 244, 320, 214])
  await expectOpenVelura(page, { middle: 720, y: 560, height: 32 })
})

test("a link that shares nothing answers 404 and is not indexed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const response = await page.goto("/s/no-such-link")
  expect(response!.status()).toBe(404)
  await expect(
    heading(page, "This shared painting isn't available.")
  ).toBeVisible()
  await expect(
    page.locator('meta[name="robots"][content*="noindex"]').first()
  ).toBeAttached()
  // As 16l draws it on a phone.
  expect(await box(logo(page))).toEqual([16, 24, 59, 24])
  expect(await box(picture(page))).toEqual([35, 196, 320, 214])
  await expectOpenVelura(page, { middle: 195, y: 544, height: 40 })
})

test.describe("the server error page", () => {
  const harness = `${APP}/tests/harness/server-error.html`
  const finish = (page: Page, works: boolean) =>
    page.evaluate((works) => window.finishTry(works), works)

  test("tries again in place, then offers Reload page", async ({ page }) => {
    await page.goto(harness)
    await expect(
      heading(page, "Something went wrong on our side.")
    ).toBeVisible()
    await expect(page.getByText("which no page says")).toHaveCount(0)

    const retry = page.getByRole("button", { name: "Try again" })
    const open = page.getByRole("link", { name: "Open Velura" })
    // Try again is one width, whatever it says, and nothing else moves.
    const slot = await box(retry)
    expect(slot.slice(1)).toEqual([560, 128, 32])
    const beside = await box(open)
    expect(await level(open)).toEqual([560, 32])

    await retry.focus()
    await page.keyboard.press("Enter")
    const trying = page.getByRole("button", { name: "Trying…" })
    await expect(trying).toBeVisible()
    await expect(trying).toHaveAttribute("aria-busy", "true")
    await expect(trying).toBeFocused()
    expect(await box(trying)).toEqual(slot)

    await finish(page, false)
    await expect(heading(page, "Still not working.")).toBeVisible()
    await expect(
      page.getByText(
        "Your paintings are safe. Reload the page, or come back in a few minutes."
      )
    ).toBeVisible()
    const reload = page.getByRole("button", { name: "Reload page" })
    expect(await box(reload)).toEqual(slot)
    expect(await box(open)).toEqual(beside)

    await Promise.all([page.waitForEvent("load"), reload.click()])
    await expect(
      heading(page, "Something went wrong on our side.")
    ).toBeVisible()
  })

  test("starts over once a try has worked", async ({ page }) => {
    await page.goto(harness)
    await page.getByRole("button", { name: "Try again" }).click()
    await finish(page, true)
    await expect(page.getByText("The page that failed")).toBeVisible()

    await page.getByRole("button", { name: "Fail again" }).click()
    await expect(
      heading(page, "Something went wrong on our side.")
    ).toBeVisible()
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()
  })
})

test.describe("a document that is not this account's", () => {
  const missing = () => new ConvexError("That document does not exist.")

  async function open(page: Page, answers = {}) {
    let session = "first"
    const account = await fakeAccount(page, {
      answers: {
        "documents:get": () => {
          if (session === "first") throw missing()
          return LATER
        },
        "auth:signOut": () => void (session = "second"),
        ...answers,
      },
    })
    await signedIn(page)
    await page.goto(`${APP}/d/someone-elses`)
    return account
  }

  test("names who is signed in, and signs in again back to it", async ({
    page,
  }) => {
    const account = await open(page)
    await expect(heading(page, "This document isn't here.")).toBeVisible()
    await expect(
      page.getByText("You're signed in as artist@example.com.")
    ).toBeVisible()
    const library = page.getByRole("link", { name: "Back to library" })
    await expect(library).toHaveAttribute("href", "/library")
    const other = page.getByRole("button", { name: "Use a different account" })
    expect(await level(library)).toEqual([572, 32])
    expect(await level(other)).toEqual([572, 32])

    await other.click()
    await page.waitForURL(`${APP}/signin?document=someone-elses`)
    expect(account.named("auth:signOut")).toHaveLength(1)
    await page
      .getByRole("textbox", { name: "Email" })
      .fill("artist@example.com")
    await page.getByRole("button", { name: "Send me a code" }).click()
    await page.getByRole("textbox", { name: "Code" }).fill("12345678")
    await page.getByRole("button", { name: "Sign in", exact: true }).click()
    await page.waitForURL(`${APP}/d/someone-elses`)
  })

  test("keeps the address's place until it loads", async ({ page }) => {
    await open(page, { "users:viewer": () => LATER })
    const bar = page.getByTestId("address-loading")
    await expect(bar).toBeVisible()
    // As 16q draws it, with the buttons where the address will leave them.
    expect(await box(bar)).toEqual([630, 527, 180, 10])
    expect(
      await level(page.getByRole("link", { name: "Back to library" }))
    ).toEqual([572, 32])
  })

  test("is not what any other failure says", async ({ page }) => {
    let fails = true
    await fakeAccount(page, {
      answers: {
        "documents:get": () => {
          if (fails) throw new Error("The account fell over.")
          return LATER
        },
      },
    })
    await signedIn(page)
    await page.goto(`${APP}/d/painting-1`)
    await expect(heading(page, "Couldn't open this painting.")).toBeVisible()
    await expect(
      page.getByText(
        "Check your connection and try again. Nothing in it has changed."
      )
    ).toBeVisible()
    await expect(heading(page, "This document isn't here.")).toHaveCount(0)

    fails = false
    await page.getByRole("button", { name: "Try again" }).click()
    await expect(page.getByTestId("opening-screen")).toBeVisible()
    await expect(heading(page, "Couldn't open this painting.")).toHaveCount(0)
  })
})
