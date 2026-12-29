import type { Page } from "@playwright/test"

import { expect, test } from "./studio-test"

/**
 * The larger picture a share link serves (app redesign code 54), from the
 * studio on its harness: what it sends to the fake cloud and when. A link made
 * in the library is document-library.spec.ts's.
 */

const STUDIO = "http://127.0.0.1:3101/tests/harness/studio.html"

test.use({ viewport: { width: 1440, height: 900 } })

async function openStudio(page: Page, size: string) {
  await page.goto(`${STUDIO}?size=${size}`)
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

async function paint(page: Page) {
  const box = (await page
    .getByRole("img", { name: "Drawing canvas" })
    .boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 120, y, { steps: 12 })
  await page.mouse.up()
  // The stroke ends on a later frame, and only then is there a step to sync.
  await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done))
      )
  )
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled()
}

/** Syncs as switching away from the tab does, and waits for the preview. */
async function sync(page: Page) {
  const committed = () =>
    page.evaluate(() => window.fakeCloud.previewVersion() ?? 0)
  const before = await committed()
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange"))
  )
  // Reading the painting back is slow with no GPU and others at work.
  await expect.poll(committed, { timeout: 20_000 }).toBeGreaterThan(before)
}

/** The size of the picture a link serves, or null with only the preview. */
const served = (page: Page) =>
  page.evaluate(async () => {
    const bytes = window.fakeCloud.sharedPicture()
    if (!bytes) return null
    const picture = await createImageBitmap(
      new Blob([bytes as BlobPart], { type: "image/png" })
    )
    return [picture.width, picture.height]
  })

/** A link made with the painting already synced, as the account tells it. */
const link = (page: Page) =>
  page.evaluate(() => {
    window.fakeCloud.setShared(true)
    window.fakeShareLink.set({
      token: "k7Qm2xP9wR",
      createdAt: Date.now(),
      needsPicture: true,
    })
  })

test("a shared painting syncs a picture as sharp as it hangs", async ({
  page,
}) => {
  await openStudio(page, "2400x1500")
  await paint(page)
  await sync(page)
  expect(await served(page)).toBeNull()

  // Shared already, as the account sees it: the next sync brings the picture.
  await page.evaluate(() => window.fakeCloud.setShared(true))
  await paint(page)
  await sync(page)
  // 880 × 550 on the share page's stage, at twice the density.
  await expect
    .poll(() => served(page), { timeout: 20_000 })
    .toEqual([1760, 1100])
})

test("a link made with nothing to sync is sent its picture", async ({
  page,
}) => {
  await openStudio(page, "2400x1500")
  await paint(page)
  await sync(page)
  const version = await page.evaluate(() => window.fakeCloud.previewVersion())

  await link(page)

  await expect
    .poll(() => served(page), { timeout: 20_000 })
    .toEqual([1760, 1100])
  // The painting was not flushed again for it.
  expect(await page.evaluate(() => window.fakeCloud.previewVersion())).toBe(
    version
  )
})

test("a small painting's preview is all there is to send", async ({ page }) => {
  await openStudio(page, "480x300")
  await page.evaluate(() => window.fakeCloud.setShared(true))
  await paint(page)
  await sync(page)

  expect(await served(page)).toBeNull()
})
