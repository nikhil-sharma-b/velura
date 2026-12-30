import type { Page } from "@playwright/test"

import { expect, test, showLayers } from "./studio-test"

/**
 * Zen hides every control and leaves the canvas; the keys and the pen keep
 * working underneath, and the controls come back as they were left.
 */
test("f hides the controls, painting still lands, and f restores them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 600 })
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  // Under the sheet, where it says the same.
  const undo = page.getByRole("button", { name: "Undo", includeHidden: true })
  const layers = page.getByRole("region", { name: "Layers" })
  await expect(undo).toBeDisabled()

  await page.keyboard.press("f")
  await expect(undo).toBeHidden()
  await expect(layers).toBeHidden()
  await expect(page.getByText("Untitled")).toBeHidden()
  expect(await canvas.boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 900,
    height: 600,
  })

  await page.mouse.move(300, 300)
  await page.mouse.down()
  await page.mouse.move(500, 300, { steps: 12 })
  await page.mouse.up()

  // The palette still opens over the bare canvas.
  await page.keyboard.press("ControlOrMeta+k")
  const search = page.getByRole("combobox", { name: "Search commands" })
  await expect(search).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(search).toBeHidden()

  await page.keyboard.press("f")
  await expect(layers).toBeVisible()
  await expect(undo).toBeEnabled()

  // Undo reaches the engine while the controls are away.
  await page.keyboard.press("f")
  await expect(undo).toBeHidden()
  await page.keyboard.press("ControlOrMeta+z")
  await page.keyboard.press("f")
  await expect(undo).toBeDisabled()
})

const EDGES = ["left", "top", "right", "bottom"] as const

/**
 * An edge has no box of its own to be visible by, so the browser is asked. Of
 * the top one it is asked about a part, as that is what fades.
 */
const expectEdges = (page: Page, shown: readonly string[]) =>
  expect
    .poll(() =>
      page.evaluate(
        (edges) =>
          edges.filter((edge) =>
            document
              .querySelector(
                edge === "top"
                  ? `[data-testid="edge-top"] [data-fades]`
                  : `[data-testid="edge-${edge}"]`
              )
              ?.checkVisibility({ opacityProperty: true })
          ),
        EDGES
      )
    )
    .toEqual(shown)

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

test("a pill says how to return, for two seconds and out of the pen's way", async ({
  page,
}) => {
  await openStudio(page)
  const pill = page.getByRole("status").filter({ hasText: "Zen" })
  await expect(pill).toHaveCount(0)
  await page.keyboard.press("f")
  const entered = Date.now()
  await expect(pill).toHaveText("ZenEscorFto return")
  const box = (await pill.boundingBox())!
  const view = page.viewportSize()!
  expect(box.height).toBe(32)
  expect(view.height - (box.y + box.height)).toBe(28)
  expect(box.x + box.width / 2).toBeCloseTo(view.width / 2, 0)
  // It takes no pointer, so a stroke can start on it.
  expect(
    await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.getAttribute("aria-label"),
      [box.x + 20, box.y + 16] as const
    )
  ).toBe("Drawing canvas")

  await expect(pill).toHaveCount(0)
  expect(Date.now() - entered).toBeGreaterThan(1900)
  await expectEdges(page, [])
})

test("Escape returns too, and the pins are as they were", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("velura.edges", JSON.stringify(["left"]))
  )
  await openStudio(page)
  await page.mouse.move(640, 360)
  await expectEdges(page, ["left"])
  await page.keyboard.press("f")
  await expectEdges(page, [])
  await page.keyboard.press("Escape")
  await expectEdges(page, ["left"])
})

test("Escape goes first to what is under way", async ({ page }) => {
  await openStudio(page)
  await page.keyboard.press("f")
  await expectEdges(page, [])

  // An open dialog.
  await page.keyboard.press("ControlOrMeta+k")
  const search = page.getByRole("combobox", { name: "Search commands" })
  await expect(search).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(search).toBeHidden()
  await expectEdges(page, [])

  // A number being typed, while the tools show for a moment.
  await page.keyboard.press("`")
  await page.getByRole("textbox", { name: "Zoom level" }).fill("50")
  await page.keyboard.press("Escape")
  await expectEdges(page, EDGES)

  // An eyedropper.
  await page.getByRole("button", { name: "Eyedropper" }).click()
  await page.keyboard.press("`")
  await expectEdges(page, [])
  await page.keyboard.press("Escape")
  await expectEdges(page, [])

  await page.keyboard.press("Escape")
  await expectEdges(page, EDGES)
})

test("no edge reveals in zen, but backtick shows them all until the next stroke", async ({
  page,
}) => {
  await openStudio(page)
  const view = page.viewportSize()!
  await page.keyboard.press("f")
  await page.mouse.move(8, view.height / 2)
  await page.waitForTimeout(700)
  await expectEdges(page, [])

  await page.mouse.move(view.width / 2, view.height / 2)
  await page.keyboard.press("`")
  await expectEdges(page, EDGES)
  // The tools are there to be used, and a stroke puts them away again.
  await page.getByRole("button", { name: "Eraser tool" }).click()
  await page.mouse.move(view.width / 2, view.height / 2)
  await page.mouse.down()
  await expectEdges(page, [])
  await page.mouse.move(view.width / 2 + 80, view.height / 2, { steps: 4 })
  await page.mouse.up()
  await expectEdges(page, [])

  // So does the key, and it is still zen that F leaves.
  await page.keyboard.press("`")
  await expectEdges(page, EDGES)
  await page.keyboard.press("`")
  await expectEdges(page, [])
  await page.keyboard.press("f")
  await expectEdges(page, EDGES)
  await expect(
    page.getByRole("button", { name: "Eraser tool" })
  ).toHaveAttribute("aria-pressed", "true")
})
