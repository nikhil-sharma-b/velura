import type { CDPSession, Locator, Page } from "@playwright/test"

import { formatChord } from "../../features/commands/lib/chord"
import { openSettings, shortcutRow } from "./open-settings"
import { expect, showLayers, test } from "./studio-test"

/** Every place the app names a key draws its symbols in Inter's own (27l). */

test.beforeEach(async ({ page }) => {
  // The symbols are a Mac's; elsewhere the keys are spelled out.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "platform", { get: () => "MacIntel" })
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
})

async function fontsOf(page: Page) {
  const session = await page.context().newCDPSession(page)
  await session.send("DOM.enable")
  await session.send("CSS.enable")
  return session
}

/**
 * The faces an element's own text is drawn in. A symbol no face of the app's
 * has is drawn in one of the computer's, which is not a custom font.
 */
async function faces(session: CDPSession, element: Locator) {
  await element.evaluate(async (node) => {
    node.setAttribute("data-read-fonts", "")
    await document.fonts.ready
  })
  const { root } = await session.send("DOM.getDocument", { depth: 0 })
  const { nodeId } = await session.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: "[data-read-fonts]",
  })
  const { fonts } = await session.send("CSS.getPlatformFontsForNode", {
    nodeId,
  })
  await element.evaluate((node) => node.removeAttribute("data-read-fonts"))
  return [
    ...new Set(
      fonts.map(
        (font) => (font.isCustomFont ? "" : "system ") + font.familyName
      )
    ),
  ]
}

async function drawnInInter(session: CDPSession, element: Locator) {
  await expect.poll(() => faces(session, element)).toEqual(["Inter"])
}

test("every key symbol is Inter's, in both weights", async ({ page }) => {
  const named = [
    "mod+alt+shift+arrowleft",
    "arrowright",
    "arrowup",
    "arrowdown",
  ]
    .map((chord) => formatChord(chord, "mac"))
    .join("")
  // ⌫ and ↵ are named by the library's menu and the hints, not by a chord.
  const symbols = `${named}⌫↵`
  const session = await fontsOf(page)
  for (const weight of ["400", "500"]) {
    await page.evaluate(
      ([text, weight]) => {
        const line = document.createElement("p")
        line.id = `symbols-${weight}`
        line.style.fontWeight = weight
        line.textContent = text
        document.body.append(line)
      },
      [symbols, weight]
    )
    await drawnInInter(session, page.locator(`#symbols-${weight}`))
  }
  // A cut of the symbols alone, not a second typeface.
  const loaded = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((entry) => entry.name.includes("inter_key_symbols"))
      .map((entry) => (entry as PerformanceResourceTiming).decodedBodySize)
  )
  expect(loaded).toHaveLength(1)
  expect(loaded[0]).toBeLessThan(8000)
})

test("a tooltip draws them at the drawn width", async ({ page }) => {
  const session = await fontsOf(page)
  await page.getByRole("button", { name: "Share & export" }).hover()
  const keys = page.locator("[data-slot=tooltip-content] kbd").first()
  await expect(keys).toHaveText("⇧⌘E")
  await drawnInInter(session, keys)
  // 32 as drawn, where the computer's own symbols made it another width.
  const { width } = (await keys.boundingBox())!
  expect(Math.abs(width - 32)).toBeLessThanOrEqual(1.5)
})

test("a menu, the palette and the shortcut list draw them", async ({
  page,
}) => {
  const session = await fontsOf(page)

  await showLayers(page)
  await page.getByTestId("layer-row-Layer 1").click({ button: "right" })
  const inMenu = page
    .getByRole("menu")
    .locator("[data-slot=dropdown-menu-shortcut]")
    .filter({ hasText: "⌘T" })
  await drawnInInter(session, inMenu)
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menu")).toHaveCount(0)

  await page.keyboard.press("ControlOrMeta+k")
  const footer = page.getByRole("dialog").locator("[data-slot=kbd]")
  await drawnInInter(session, footer.filter({ hasText: "⌘K" }))
  await drawnInInter(session, footer.filter({ hasText: "↵" }))
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)

  const settings = await openSettings(page, "Keyboard shortcuts")
  await drawnInInter(
    session,
    shortcutRow(settings, "edit.redo").locator("kbd").first()
  )
})
