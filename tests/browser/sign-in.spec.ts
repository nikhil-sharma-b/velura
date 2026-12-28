import { expect, type Page, test } from "@playwright/test"

import { type Answers, fakeAccount, signedIn } from "./fake-account"

/**
 * Signing in and out, and what comes with it (app redesign code 02), on the
 * app's own screens on the harness's app page. Nothing leaves the browser: an
 * account made up here answers for the deployment.
 */

test.use({ viewport: { width: 1440, height: 900 } })

const APP = "http://127.0.0.1:3101"
const EMAIL = "rin@example.com"
const WRONG = "That code is wrong. Check the latest email and try again."
const EXPIRED = "That code has expired. Send a new one."
const SEND_FAILED = "Could not send that code. Check the address and try again."
const SIGNED_OUT = "You are signed out. Your documents stay in your account."

const email = (page: Page) => page.getByRole("textbox", { name: "Email" })
const code = (page: Page) => page.getByRole("textbox", { name: "Code" })
const submit = (page: Page) =>
  page.getByRole("button", { name: "Sign in", exact: true })
const again = (page: Page) =>
  page.getByRole("button", { name: /^Send a new code/ })
const account = (page: Page) => page.getByRole("button", { name: /^Account:/ })

/** An account that takes no code, and sends one as often as `sends` allows. */
function refusing(sends = Infinity): Answers {
  let sent = 0
  return {
    "auth:signIn": ({ params }) => {
      if ((params as { code?: string }).code)
        throw new Error("Could not verify code")
      if (++sent > sends) throw new Error("No mail")
      return { started: true }
    },
  }
}

async function askForCode(page: Page) {
  await email(page).fill(EMAIL)
  await page.getByRole("button", { name: "Send me a code" }).click()
  await expect(code(page)).toBeFocused()
}

/** Leaves drawings on this device, made signed out. */
async function keepDrawings(page: Page, ...ids: string[]) {
  await page.route("https://account.test/**", (route) =>
    route.fulfill({ json: {} })
  )
  await page.goto(`${APP}/tests/harness/carry-over.html`)
  await page.evaluate(async (ids) => {
    for (const id of ids) await window.keepDrawing(id)
  }, ids)
}

test("a wrong code and a late one are told apart", async ({ page }) => {
  await page.clock.install()
  await fakeAccount(page, { answers: refusing() })
  await page.goto(`${APP}/signin`)
  await askForCode(page)

  await code(page).fill("12345678")
  await submit(page).click()
  await expect(page.getByRole("alert")).toHaveText(WRONG)
  await expect(submit(page)).toBeEnabled()

  await page.clock.fastForward("15:00")
  await submit(page).click()
  await expect(page.getByRole("alert")).toHaveText(EXPIRED)
  await expect(submit(page)).toBeDisabled()

  await again(page).click()
  await expect(page.getByText(`New code sent to ${EMAIL}.`)).toBeVisible()
  await expect(submit(page)).toBeEnabled()
})

test("another code waits a minute after each send", async ({ page }) => {
  await page.clock.install()
  const made = await fakeAccount(page, { answers: refusing() })
  await page.goto(`${APP}/signin`)
  await askForCode(page)

  await expect(
    page.getByText(`Sent to ${EMAIL}. It expires in fifteen minutes.`)
  ).toBeVisible()
  await expect(again(page)).toHaveText(/^Send a new code in (1:00|0:59)$/)
  await expect(again(page)).toBeDisabled()
  const column = (await again(page).boundingBox())!

  await code(page).fill("1234")
  await page.clock.runFor(61_000)
  await expect(again(page)).toHaveText("Send a new code")
  await again(page).click()

  await expect(page.getByText(`New code sent to ${EMAIL}.`)).toBeVisible()
  await expect(code(page)).toBeFocused()
  // The old one is no use now, so it is not left in the field.
  await expect(code(page)).toHaveValue("")
  await expect(again(page)).toBeDisabled()
  expect((await again(page).boundingBox())!.y).toBe(column.y)
  expect(made.named("auth:signIn")).toHaveLength(2)
})

test("a new code that cannot be sent says so where the help was", async ({
  page,
}) => {
  await page.clock.install()
  await fakeAccount(page, { answers: refusing(1) })
  await page.goto(`${APP}/signin`)
  await askForCode(page)
  await page.clock.runFor(61_000)
  await again(page).click()
  await expect(page.getByRole("alert")).toHaveText(SEND_FAILED)
  await expect(again(page)).toBeEnabled()
})

test("the note counts what is on this device, and is not there for nothing", async ({
  page,
}) => {
  await fakeAccount(page)
  await page.goto(`${APP}/signin`)
  const note = page.getByText(/on this device moves? to your library/)
  await expect(email(page)).toBeVisible()
  await expect(note).toHaveCount(0)

  await keepDrawings(page, "local-one")
  await page.goto(`${APP}/signin`)
  await expect(note).toHaveText(
    "1 drawing on this device moves to your library."
  )

  await keepDrawings(page, "local-two")
  await page.goto(`${APP}/signin`)
  await expect(note).toHaveText(
    "2 drawings on this device move to your library."
  )
})

test("drawings show at the front of the library while they move", async ({
  page,
}) => {
  await keepDrawings(page, "local-one", "local-two")
  const { promise: held, resolve: release } = Promise.withResolvers<void>()
  await fakeAccount(page, {
    answers: {
      "documents:claimAnonymous": async ({ sourceId }) => {
        await held
        if (sourceId === "local-two") throw new Error("Out of reach")
        return `row-${sourceId}`
      },
      // The made-up account's own answer is for a painting it has claimed.
      "tiles:commitFlush": () => Date.now(),
    },
  })
  await page.goto(`${APP}/signin`)
  await askForCode(page)
  await code(page).fill("12345678")
  await submit(page).click()

  const toasts = page.locator("[data-sonner-toast]")
  await expect(toasts).toHaveText(`Signed in as ${EMAIL}`)
  const cards = page.getByRole("listitem")
  await expect(
    cards.filter({ hasText: "Moving from this device…" })
  ).toHaveText([/^local-/, /^local-/])
  await expect(page.getByText("2 documents")).toBeVisible()
  // Each is drawn here, from what this device holds.
  await expect(cards.locator("img")).toHaveCount(2, { timeout: 20_000 })

  release()
  await expect(
    page.getByText("Your local drawing is now in your library.")
  ).toBeVisible({ timeout: 20_000 })
  await expect(cards.filter({ hasText: "local-two" })).toContainText(
    "Not uploaded yet · safe on this device"
  )
  await expect(page.getByText("Moving from this device…")).toHaveCount(0)
  await expect(page.getByText(`Signed in as ${EMAIL}`)).toHaveCount(0)
})

test("signing out says so, and keeps the address", async ({ page }) => {
  const { promise: held, resolve: release } = Promise.withResolvers<void>()
  await signedIn(page)
  await fakeAccount(page, { answers: { "auth:signOut": () => held } })
  await page.goto(`${APP}/library`)
  await account(page).click()

  const menu = page.getByRole("menu")
  await expect(menu).toContainText("Signed in asartist@example.com")
  await expect(menu.getByRole("menuitem")).toHaveText(["Sign out"])
  await menu.getByRole("menuitem").click()
  await expect(menu.getByRole("menuitem")).toHaveText(["Signing out…"])
  await expect(menu.getByRole("menuitem")).toBeDisabled()

  release()
  await expect(page).toHaveURL(`${APP}/signin`)
  await expect(page.getByText(SIGNED_OUT)).toBeVisible()
  await expect(email(page)).toHaveValue("artist@example.com")
  await expect(email(page)).toBeFocused()

  // It has been said once the next code is asked for.
  await page.getByRole("button", { name: "Send me a code" }).click()
  await expect(code(page)).toBeVisible()
  await expect(page.getByText(SIGNED_OUT)).toHaveCount(0)
})
