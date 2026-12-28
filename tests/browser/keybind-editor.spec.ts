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

test("Reset all can be undone, with a key chosen since", async ({ page }) => {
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
  const key = (name: string) => dialog.getByRole("button", { name })
  const resetAll = key("Reset all")
  await resetAll.click()
  await expect(key("Change E for Eraser tool")).toBeVisible()
  await expect(resetAll).toBeDisabled()
  const toast = page
    .locator("[data-sonner-toast]")
    .filter({ hasText: "Shortcuts back to the defaults" })
  await expect(toast).toBeVisible()

  await key("Change H for Flip canvas horizontally").click()
  await page.keyboard.press("y")
  await toast.getByRole("button", { name: "Undo" }).click()
  await expect(toast).toBeHidden()
  await expect(dialog).toBeVisible()
  await expect(key("Change X for Eraser tool")).toBeVisible()
  await expect(key("Change Q for Brush tool")).toBeVisible()
  await expect(key("Change Y for Flip canvas horizontally")).toBeVisible()
  await expect(resetAll).toBeEnabled()

  await page.reload()
  await openShortcuts(page)
  await expect(key("Change X for Eraser tool")).toBeVisible()
})

test("Reset all says why it is off, under the button", async ({ page }) => {
  await openStudio(page)
  const dialog = await openShortcuts(page)
  const resetAll = dialog.getByRole("button", { name: "Reset all" })
  await resetAll.hover()
  const tooltip = page.locator('[data-slot="tooltip-content"]')
  await expect(tooltip).toContainText(
    /Nothing to reset\s*every shortcut is the default/
  )
  const button = (await resetAll.boundingBox())!
  const said = (await tooltip.boundingBox())!
  expect(said.y).toBeCloseTo(button.y + button.height + 8, 0)
  expect(said.x + said.width).toBeCloseTo(button.x + button.width, 0)
})

test("pressing keys in the search finds the command that has them", async ({
  page,
}) => {
  await openStudio(page)
  const dialog = await openShortcuts(page)
  const field = dialog.getByRole("searchbox", { name: "Search shortcuts" })
  const rows = dialog.locator("[data-command]")
  const all = await rows.count()
  const status = dialog.getByRole("status").filter({ hasText: "Keys pressed" })

  await field.fill("eras")
  await page.keyboard.press("ControlOrMeta+Shift+z")
  await expect(field).toHaveValue("")
  await expect(status).toBeVisible()
  await expect(rows).toHaveCount(1)
  await expect(shortcutRow(dialog, "edit.redo")).toBeVisible()
  // The one that matches is picked out from the command's others.
  const [match, other] = await rows
    .locator("[data-slot-name] kbd")
    .evaluateAll((caps) =>
      caps.map((cap) => getComputedStyle(cap).borderTopColor)
    )
  expect(match).not.toBe(other)

  // Nothing opens or prints: the keys were only asked about.
  await page.keyboard.press("ControlOrMeta+k")
  await expect(rows).toHaveCount(1)
  await expect(shortcutRow(dialog, "palette.toggle")).toBeVisible()

  await page.keyboard.press("ControlOrMeta+Alt+p")
  await expect(rows).toHaveCount(0)
  await expect(dialog.getByText(/^No command uses /)).toBeVisible()
  await expect(dialog.getByText(/^It’s free to use\./)).toBeVisible()

  await page.keyboard.press("Backspace")
  await expect(status).toBeHidden()
  await expect(rows).toHaveCount(all)

  await page.keyboard.press("ControlOrMeta+z")
  await expect(rows).toHaveCount(1)
  await dialog.getByRole("button", { name: /Clear$/ }).click()
  await expect(rows).toHaveCount(all)
  await expect(field).toBeFocused()

  // Without ⌘, ⌃ or ⌥ a key is part of a name, which takes the keys' place.
  await page.keyboard.press("ControlOrMeta+z")
  await page.keyboard.press("Shift+E")
  await page.keyboard.type("ras")
  await expect(field).toHaveValue("Eras")
  await expect(status).toBeHidden()
  await expect(shortcutRow(dialog, "tool.eraser")).toBeVisible()

  // Given another key, the command is no longer one that has these.
  await page.keyboard.press("ControlOrMeta+z")
  await dialog.getByRole("button", { name: /^Change .* for Undo$/ }).click()
  await page.keyboard.press("y")
  await expect(rows).toHaveCount(0)
  await expect(field).toBeFocused()
})

test("the shortcut list is one Tab stop, and arrows go through it", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "velura.keybinds",
      JSON.stringify({ "edit.redo": ["mod+shift+z", "mod+y"] })
    )
  )
  await openStudio(page)
  const dialog = await openShortcuts(page)
  const on = (id: string, name: RegExp) =>
    expect(shortcutRow(dialog, id).getByRole("button", { name })).toBeFocused()
  const stops = dialog.locator('[data-slot-name][tabindex="0"]')

  await dialog.getByRole("button", { name: "Reset all" }).focus()
  await page.keyboard.press("Tab")
  await on("palette.toggle", /^Change/)
  await expect(stops).toHaveCount(1)
  await page.keyboard.press("ArrowUp")
  await on("palette.toggle", /^Change/)

  // A command without a key is come to at its +.
  await page.keyboard.press("ArrowDown")
  await on("preferences.open", /^Change/)
  await page.keyboard.press("ArrowDown")
  await expect(
    dialog.getByRole("button", {
      name: "Add a shortcut for Keyboard shortcuts",
    })
  ).toBeFocused()

  await dialog.getByRole("button", { name: /^Change .*Y for Redo$/ }).focus()
  await page.keyboard.press("ArrowRight")
  await on("edit.redo", /^Add a shortcut/)
  await page.keyboard.press("ArrowRight")
  await on("edit.redo", /^Add a shortcut/)
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft")
  await on("edit.redo", /^Reset to/)
  await page.keyboard.press("ArrowUp")
  await on("edit.undo", /^Change/)
  await page.keyboard.press("ArrowDown")
  await on("edit.redo", /Z for Redo$/)

  // Tab leaves the list, and comes back to where it was left.
  await page.keyboard.press("Shift+Tab")
  await expect(dialog.getByRole("button", { name: "Reset all" })).toBeFocused()
  await page.keyboard.press("Tab")
  await on("edit.redo", /Z for Redo$/)

  await page.keyboard.press("Enter")
  await expect(
    dialog.getByRole("button", { name: /^Press keys for Redo/ })
  ).toBeFocused()
  await page.keyboard.press("Escape")
  await on("edit.redo", /Z for Redo$/)

  // What the search leaves out is not where Tab comes in.
  await dialog.getByRole("searchbox").fill("eraser tool")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await on("tool.eraser", /^Change/)
})

test("a key reached by the arrows says how to change it", async ({ page }) => {
  await openStudio(page)
  const dialog = await openShortcuts(page)
  const tooltip = page.locator('[data-slot="tooltip-content"]')
  await dialog.getByRole("button", { name: "Reset all" }).focus()
  await page.keyboard.press("Tab")
  await expect(tooltip).toContainText(/Change shortcut\s*Enter/)

  // Far enough for the list to scroll, which takes no tooltip down with it.
  const list = dialog.locator(".scroll-rounded")
  for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowDown")
  expect(await list.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
  const key = (await dialog.locator("[data-slot-name]:focus").boundingBox())!
  await expect
    .poll(async () => {
      const said = await tooltip.last().boundingBox()
      return said && Math.round(key.y - said.y - said.height)
    })
    .toBe(8)
})
