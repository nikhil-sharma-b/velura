import type { Locator, Page } from "@playwright/test"

import { addShortcut, openSettings, shortcutRow } from "./open-settings"
import { expect, test } from "./studio-test"

/**
 * Settings rebinds the studio's keys, and what it stores is what the window's
 * keys do, including after a reload.
 */
async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

const openShortcuts = (page: Page) => openSettings(page, "Keyboard shortcuts")

test("a rebound key runs its command and survives a reload", async ({
  page,
}) => {
  await openStudio(page)
  const eraser = page.getByRole("button", { name: "Eraser tool", exact: true })
  const dialog = await openShortcuts(page)

  await addShortcut(dialog, "tool.eraser")
  await page.keyboard.press("Escape")
  await expect(dialog).toBeVisible()
  await addShortcut(dialog, "tool.eraser")
  await page.keyboard.press("x")
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()

  await page.keyboard.press("x")
  await expect(eraser).toHaveAttribute("aria-pressed", "true")

  await page.reload()
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.keyboard.press("b")
  await expect(eraser).toHaveAttribute("aria-pressed", "false")
  await page.keyboard.press("x")
  await expect(eraser).toHaveAttribute("aria-pressed", "true")
})

test("a conflict names the owner, and swap trades the keys", async ({
  page,
}) => {
  await openStudio(page)
  const brush = page.getByRole("button", { name: "Brush tool", exact: true })
  const eraser = page.getByRole("button", { name: "Eraser tool", exact: true })
  const dialog = await openShortcuts(page)

  await dialog.getByRole("button", { name: "Change E for Eraser tool" }).click()
  await page.keyboard.press("b")
  const alert = shortcutRow(dialog, "tool.eraser").getByRole("alert")
  await expect(alert).toContainText("B is already the shortcut for Brush tool.")
  const swap = alert.getByRole("button", { name: "Swap: Brush gets E" })
  await expect(swap).toBeFocused()
  await swap.click()
  await expect(alert).toBeHidden()
  await expect(
    dialog.getByRole("button", { name: "Change B for Eraser tool" })
  ).toBeFocused()
  await expect(
    dialog.getByRole("button", { name: "Change E for Brush tool" })
  ).toBeVisible()
  await page.keyboard.press("Escape")

  await page.keyboard.press("b")
  await expect(eraser).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("e")
  await expect(brush).toHaveAttribute("aria-pressed", "true")
})

test("take, remove and reset all", async ({ page }) => {
  await openStudio(page)
  const eraser = page.getByRole("button", { name: "Eraser tool", exact: true })
  const dialog = await openShortcuts(page)
  const resetAll = dialog.getByRole("button", { name: "Reset all" })
  await expect(resetAll).toBeDisabled()

  await addShortcut(dialog, "view.flip")
  await page.keyboard.press("e")
  const alert = dialog.getByRole("alert")
  // It asked for one more key, so it has none to give back.
  await expect(alert.getByRole("button", { name: /^Swap/ })).toHaveCount(0)
  await alert.getByRole("button", { name: "Take it from Eraser" }).click()
  await expect(
    shortcutRow(dialog, "tool.eraser").getByRole("button", { name: /^Change/ })
  ).toHaveCount(0)
  await expect(
    shortcutRow(dialog, "tool.eraser").getByText("No shortcut")
  ).toBeVisible()

  const h = dialog.getByRole("button", {
    name: "Change H for Flip canvas horizontally",
  })
  await h.focus()
  await page.keyboard.press("Backspace")
  await expect(h).toHaveCount(0)
  // On to the key that is left, so that ⌫ again would take that.
  await expect(
    dialog.getByRole("button", {
      name: "Change E for Flip canvas horizontally",
    })
  ).toBeFocused()

  await resetAll.click()
  await expect(
    dialog.getByRole("button", { name: "Change E for Eraser tool" })
  ).toBeVisible()
  await expect(h).toBeVisible()
  await expect(resetAll).toBeDisabled()
  await page.keyboard.press("Escape")

  await page.keyboard.press("e")
  await expect(eraser).toHaveAttribute("aria-pressed", "true")
})

test("a changed command is marked, and goes back on its own", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seen")) return
    sessionStorage.setItem("seen", "1")
    localStorage.setItem(
      "velura.keybinds",
      JSON.stringify({ "tool.eraser": ["x"], "tool.brush": ["q"] })
    )
  })
  await openStudio(page)
  const dialog = await openShortcuts(page)
  const changed = dialog.getByRole("img", { name: /^Changed from/ })
  await expect(changed).toHaveCount(2)
  await expect(
    shortcutRow(dialog, "tool.eraser").getByRole("img", {
      name: "Changed from E",
    })
  ).toBeVisible()
  await expect(
    shortcutRow(dialog, "tool.smudge").getByRole("button", { name: /^Reset/ })
  ).toHaveCount(0)

  await dialog
    .getByRole("button", { name: "Reset to E for Eraser tool" })
    .click()
  await expect(
    dialog.getByRole("button", { name: "Change E for Eraser tool" })
  ).toBeFocused()
  await expect(changed).toHaveCount(1)
  await expect(
    dialog.getByRole("button", { name: "Change Q for Brush tool" })
  ).toBeVisible()
})

test("Escape ends a choice of key, and only then closes Settings", async ({
  page,
}) => {
  await openStudio(page)
  const dialog = await openShortcuts(page)
  const key = dialog.getByRole("button", { name: "Change E for Eraser tool" })
  await key.click()
  const recorder = dialog.getByRole("button", {
    name: "Press keys for Eraser tool. Escape cancels",
  })
  await expect(recorder).toBeFocused()
  await expect(recorder).toHaveText(/Press keys\s*Esc\s*Cancel/)
  await page.keyboard.press("Escape")
  await expect(recorder).toBeHidden()
  await expect(key).toBeFocused()

  await key.press("Enter")
  await expect(recorder).toBeFocused()
  await page.keyboard.press("b")
  const alert = dialog.getByRole("alert")
  await expect(alert).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(alert).toBeHidden()
  await expect(key).toBeFocused()

  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
})

test("the palette's Keyboard shortcuts opens the shortcut list", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("ControlOrMeta+k")
  await page
    .getByRole("combobox", { name: "Search commands" })
    .fill("keyboard shortcuts")
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Settings" })
  await expect(
    dialog.getByRole("tab", { name: "Keyboard shortcuts" })
  ).toHaveAttribute("aria-selected", "true")
  await expect(
    dialog.getByRole("searchbox", { name: "Search shortcuts" })
  ).toBeVisible()
})

test("the theme is chosen in Settings and survives a reload", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" })
  await openStudio(page)
  const html = page.locator("html")
  await expect(html).not.toHaveClass(/dark/)
  // Where Settings opens when no section is asked for.
  const theme = (dialog: Locator) =>
    dialog.getByRole("radiogroup", { name: "Theme" })
  const choice = theme(await openSettings(page))
  await expect(
    choice.getByRole("radio", { name: "Match system" })
  ).toBeChecked()
  await choice.getByRole("radio", { name: "Dark" }).click()
  await expect(html).toHaveClass(/dark/)

  await openStudio(page)
  await expect(html).toHaveClass(/dark/)
  await expect(
    theme(await openSettings(page)).getByRole("radio", { name: "Dark" })
  ).toBeChecked()
})

test("searching the shortcuts narrows them by command name", async ({
  page,
}) => {
  await openStudio(page)
  const dialog = await openShortcuts(page)
  const rows = dialog.locator("[data-command]")
  const all = await rows.count()

  await dialog.getByRole("searchbox", { name: "Search shortcuts" }).fill("eras")
  await expect(
    dialog.getByRole("button", { name: "Add a shortcut for Eraser tool" })
  ).toBeVisible()
  expect(await rows.count()).toBeLessThan(all)

  await dialog.getByRole("searchbox", { name: "Search shortcuts" }).fill("zzzq")
  await expect(rows).toHaveCount(0)
  await expect(dialog.getByText("No shortcuts match")).toBeVisible()
})
