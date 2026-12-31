import { expect, test, type Page } from "@playwright/test"

/**
 * The sync slot after the document's name (app redesign code 21): one icon
 * that says whether the work is safe in the account, on the studio harness and
 * its fake cloud. No edge is pinned, as what a failed sync does to the top one
 * is part of it.
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

const MIDDLE = [720, 450] as const
const TOP_STRIP = [720, 8] as const

const topEdge = (page: Page) => page.getByTestId("edge-top")
const historyButton = (page: Page) =>
  page.getByRole("button", { name: "Version history", exact: true })
const retryButton = (page: Page) =>
  page.getByRole("button", { name: "Couldn't sync. Retry" })
const STILL = "Still couldn't sync. Your changes are safe on this device. Retry"
/** The same button, once what was asked for has failed too. */
const againButton = (page: Page) => page.getByRole("button", { name: STILL })
const historyPanel = (page: Page) =>
  page.getByRole("complementary", { name: "Version history" })

const expectState = (page: Page, state: string) =>
  expect(page.getByTestId("sync-status")).toHaveAttribute(
    "data-sync-state",
    state
  )
const expectTopShown = (page: Page) =>
  expect(topEdge(page)).toHaveAttribute("data-shown", "true")
const expectTopHidden = (page: Page) =>
  expect(topEdge(page)).not.toHaveAttribute("data-shown", "true")

async function openStudio(page: Page) {
  await page.goto("http://127.0.0.1:3101/tests/harness/studio.html")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.mouse.move(...MIDDLE)
}

async function stroke(page: Page, y = 450) {
  await page.mouse.move(660, y)
  await page.mouse.down()
  await page.mouse.move(780, y, { steps: 8 })
  await page.mouse.up()
}

/** Syncs as switching away from the tab does. */
const sync = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))

const setFailing = (page: Page, failing: boolean) =>
  page.evaluate((on) => window.fakeCloud.setFailing(on), failing)

test("the icon goes from the device to saving to saved, in one place", async ({
  page,
}) => {
  await openStudio(page)
  await page.mouse.move(...TOP_STRIP)
  // It slides in, and is where it stays once it has.
  await expect(topEdge(page).locator("[data-fades]").first()).toHaveCSS(
    "translate",
    "0px"
  )
  const slot = (await historyButton(page).boundingBox())!
  const icon = historyButton(page).locator("svg")
  const says = async (words: string) => {
    await historyButton(page).hover()
    await expect(page.getByRole("tooltip")).toContainText(words)
    expect(await historyButton(page).boundingBox()).toEqual(slot)
  }

  await expectState(page, "waiting")
  await says("Saved on this device")
  await expect(icon).toHaveCSS("animation-name", "none")

  await page.evaluate(() => window.fakeCloud.setCommitDelay(1500))
  await sync(page)
  await expectState(page, "saving")
  await says("Saving…")
  await expect(icon).toHaveCSS("animation-name", "breathe")
  await expect(icon).toHaveCSS("animation-duration", "1.2s")

  await expectState(page, "saved")
  await says("Saved to your account")
  await expect(icon).toHaveCSS("opacity", "0.5")

  // Painted on, it is not in the account any more.
  await stroke(page)
  await expectState(page, "waiting")
})

test("with reduced motion the icon does not breathe", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openStudio(page)
  await page.evaluate(() => window.fakeCloud.setCommitDelay(1500))
  await sync(page)
  await expectState(page, "saving")
  await expect(
    page
      .getByRole("button", { name: "Version history", includeHidden: true })
      .locator("svg")
  ).toHaveCSS("animation-name", "none")
})

test("a failed sync shows the top edge until the pointer has been to the icon", async ({
  page,
}) => {
  await openStudio(page)
  await setFailing(page, true)
  await stroke(page)
  await expectTopHidden(page)
  await sync(page)
  await expectState(page, "failed")
  await expectTopShown(page)
  await expect(retryButton(page).locator("svg")).toHaveCSS(
    "color",
    "rgb(184, 67, 31)"
  )

  // Neither a stroke nor the key takes it down unseen, nor another attempt.
  await stroke(page, 500)
  await expectTopShown(page)
  await page.evaluate(() => window.fakeCloud.setCommitDelay(1000))
  await sync(page)
  await expectState(page, "saving")
  await page.waitForTimeout(300)
  // Asked once: it would be back by itself when the attempt fails too.
  expect(await topEdge(page).getAttribute("data-shown")).toBe("true")
  await expectState(page, "failed")
  await expectTopShown(page)
  await page.keyboard.press("`")
  await page.keyboard.press("`")
  await expectTopShown(page)

  // Seen, it stays under the pointer and goes with it.
  await retryButton(page).hover()
  await expect(page.getByRole("tooltip")).toHaveText("Couldn't sync. Retry")
  await expectTopShown(page)
  await page.mouse.move(...MIDDLE, { steps: 4 })
  await expectTopHidden(page)

  // The same failure again is not news.
  await sync(page)
  await expectState(page, "saving")
  await expectState(page, "failed")
  await expectTopHidden(page)
})

test("clicking the failed icon retries, and does not open the history", async ({
  page,
}) => {
  await openStudio(page)
  await setFailing(page, true)
  await sync(page)
  await expectState(page, "failed")

  // Asked for, a second failure is news again.
  await page.evaluate(() => window.fakeCloud.setCommitDelay(1500))
  await retryButton(page).click()
  await expectState(page, "saving")
  await page.mouse.move(...MIDDLE, { steps: 4 })
  await expectTopHidden(page)
  await expectState(page, "failed")
  await expectTopShown(page)

  // The second click of a double one is not one for the history.
  await againButton(page).dblclick()
  await expectState(page, "saving")
  await expect(historyPanel(page)).toHaveCount(0)
  await expectState(page, "failed")

  await setFailing(page, false)
  await againButton(page).focus()
  await page.keyboard.press("Enter")
  await expectState(page, "saved")
  await expect(historyPanel(page)).toHaveCount(0)
  await expect(historyButton(page)).toBeFocused()
})

test("a retry is answered in the tooltip, which is away while pressed", async ({
  page,
}) => {
  await openStudio(page)
  await setFailing(page, true)
  await sync(page)
  await expectState(page, "failed")
  await page.evaluate(() => window.fakeCloud.setCommitDelay(1500))
  // The icon's own: Tab passes the pin, whose tooltip is still fading out.
  const tooltip = page.getByRole("tooltip").filter({ hasText: /sync/i })
  await retryButton(page).hover()
  await expect(tooltip).toHaveText("Couldn't sync. Retry")

  await page.mouse.down()
  await expect(tooltip).toHaveCount(0)
  await page.mouse.up()
  await expectState(page, "saving")
  await expect(tooltip).toHaveText("Syncing…")
  await expectState(page, "failed")
  await expect(tooltip).toHaveText(STILL)

  // The keyboard names its key, and keeps it through a retry too.
  await page.mouse.move(...MIDDLE, { steps: 4 })
  await expect(tooltip).toHaveCount(0)
  await page.keyboard.press("Tab")
  await againButton(page).focus()
  await expect(tooltip).toContainText("Enter")
  await page.keyboard.press("Enter")
  await expectState(page, "saving")
  await expect(tooltip).toHaveText("Syncing…")
  await expectState(page, "failed")
})

test("back online, the tooltip counts what is being sent", async ({
  page,
  context,
}) => {
  await openStudio(page)
  await context.setOffline(true)
  await expectState(page, "offline")
  // Both changes are recorded before the connection is back: a stroke is read
  // back after the pen lifts, and one still on its way would miss this sync and
  // wait for the next.
  await stroke(page)
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true, includeHidden: true })
  await expect(button("Undo")).toBeEnabled()
  await page.keyboard.press("ControlOrMeta+z")
  await expect(button("Redo")).toBeEnabled()
  await page.evaluate(() => window.fakeCloud.setCommitDelay(2500))
  await context.setOffline(false)
  await expectState(page, "saving")
  await page.mouse.move(...TOP_STRIP)
  await page.getByRole("button", { name: "Version history" }).hover()
  await expect(page.getByRole("tooltip")).toHaveText("Syncing 2 changes…")
  await expectState(page, "saved")
})

test("a sync that fails mid-stroke waits for the stroke to end", async ({
  page,
}) => {
  await openStudio(page)
  await setFailing(page, true)
  await page.mouse.down()
  await page.mouse.move(760, 460, { steps: 4 })
  await sync(page)
  await expectState(page, "failed")
  await page.mouse.move(800, 470, { steps: 4 })
  await expectTopHidden(page)
  await page.mouse.up()
  await expectTopShown(page)
})

test("offline says so, and syncs by itself once back", async ({
  page,
  context,
}) => {
  await openStudio(page)
  await context.setOffline(true)
  await expectState(page, "offline")
  await setFailing(page, true)
  await stroke(page)
  await sync(page)
  await page.mouse.move(...TOP_STRIP)
  await historyButton(page).hover()
  await expect(page.getByRole("tooltip")).toContainText(
    "Offline. Saved on this device; will sync when you're back."
  )
  // Nothing has gone wrong, so nothing holds the edge.
  await page.mouse.move(...MIDDLE, { steps: 4 })
  await expectTopHidden(page)

  await setFailing(page, false)
  await context.setOffline(false)
  await expectState(page, "saved")
  await expectTopHidden(page)
})
