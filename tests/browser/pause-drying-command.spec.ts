import type { Page } from "@playwright/test"

import { expect, test } from "./studio-test"

/**
 * Pausing drying from the studio (fluid brushes 18): a command in the
 * palette, and the switch on the document's card, which say the same.
 */

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

async function runCommand(page: Page, name: string) {
  await page.keyboard.press("ControlOrMeta+k")
  const search = page.getByRole("combobox", { name: "Search commands" })
  await search.fill(name)
  await page.getByRole("option", { name }).click()
  await expect(search).toBeHidden()
}

test("the palette pauses drying and lets it go on, as the switch on the card does", async ({
  page,
}) => {
  await openStudio(page)
  const name = page.getByRole("button", { name: "Untitled", exact: true })
  const paused = page.getByRole("switch", { name: "Pause drying" })
  await name.click()
  await expect(paused).not.toBeChecked()

  await runCommand(page, "Pause or resume drying")
  await name.click()
  await expect(paused).toBeChecked()

  await paused.click()
  await expect(paused).not.toBeChecked()
  await runCommand(page, "Pause or resume drying")
  await name.click()
  await expect(paused).toBeChecked()
})
