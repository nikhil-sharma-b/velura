import { expect, type Page, test } from "@playwright/test"

/**
 * Drawings made signed out, on their way to the account, and the one among
 * them that signing in from the studio goes back to (app redesign code 15).
 * On the harness page of that moment; the whole way there and back, which
 * needs a deployment's address, is sign-in-return.spec.ts's.
 */

const PAGE = "http://127.0.0.1:3101/tests/harness/carry-over.html"
const DRAWINGS = ["local-one", "local-two", "local-three"]

/** Each drawing is drawn before it goes, which a slow GPU takes its time on. */
const DRAWN = { timeout: 20_000 }

/** Leaves the drawings here, and opens the page again to have them move. */
async function open(page: Page, first: string, refused: string[] = []) {
  // Where each drawing's picture is uploaded to.
  await page.route("https://account.test/**", (route) =>
    route.fulfill({ json: {} })
  )
  await page.goto(PAGE)
  await page.evaluate(async (ids) => {
    for (const id of ids) await window.keepDrawing(id)
  }, DRAWINGS)
  await page.addInitScript((ids) => {
    window.refusedDrawings = ids
  }, refused)
  await page.goto(`${PAGE}?first=${first}`)
}

const claimed = (page: Page) =>
  page.evaluate(() =>
    window.accountCalls.flatMap(({ name, args }) =>
      name === "documents:claimAnonymous" ? [String(args.sourceId)] : []
    )
  )
const told = (page: Page) => page.evaluate(() => window.toldOfFirst)

test("the painting that is waited for moves first, and is told of once", async ({
  page,
}) => {
  await open(page, "local-two")
  await expect(
    page.getByText("3 local drawings are now in your library.")
  ).toBeVisible(DRAWN)
  expect((await claimed(page))[0]).toBe("local-two")
  expect((await claimed(page)).toSorted()).toEqual(DRAWINGS.toSorted())
  expect(await told(page)).toEqual(["row-1"])
})

test("one that cannot move is told of only once the rest is over", async ({
  page,
}) => {
  await open(page, "local-two", ["local-two"])
  await expect(
    page.getByText("2 local drawings are now in your library.")
  ).toBeVisible(DRAWN)
  await expect(page.locator("[data-sonner-toast][data-type=error]")).toHaveText(
    "Some local drawings could not be uploaded. They are safe on this device and will retry next time."
  )
  await expect.poll(() => told(page)).toEqual([null])
})

test("neither is one that is not on this device", async ({ page }) => {
  await open(page, "local-gone")
  await expect(
    page.getByText("3 local drawings are now in your library.")
  ).toBeVisible(DRAWN)
  await expect.poll(() => told(page)).toEqual([null])
})
