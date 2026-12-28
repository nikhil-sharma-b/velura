import { expect, type Locator, type Page } from "@playwright/test"

/** Opens Settings by its key, at the section named or the one it opens at. */
export async function openSettings(
  page: Page,
  section?: "General" | "Tools" | "Pen" | "Canvas" | "Keyboard shortcuts"
) {
  await page.keyboard.press("ControlOrMeta+,")
  const dialog = page.getByRole("dialog", { name: "Settings" })
  await expect(dialog).toBeVisible()
  if (section) await dialog.getByRole("tab", { name: section }).click()
  return dialog
}

/** A command's row in the list of shortcuts, with whatever is open under it. */
export const shortcutRow = (settings: Locator, id: string) =>
  settings.locator(`[data-command="${id}"]`)

/** Asks for one more key for a command: its + shows under the hand. */
export async function addShortcut(settings: Locator, id: string) {
  await shortcutRow(settings, id).hover()
  await shortcutRow(settings, id)
    .getByRole("button", { name: /^Add a shortcut/ })
    .click()
}
