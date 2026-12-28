import { expect, test } from "./studio-test"

/**
 * The edges on a small window (05): with every edge open, whichever tool is in
 * the hand and however many settings it adds, each control is inside the
 * window with nothing over it. The layers are the one list that may be longer
 * than its edge, and it scrolls.
 */

for (const [width, height, rulers] of [
  [1280, 700, false],
  [900, 560, false],
  // The rulers take the top and left, and lie over whatever is under them.
  [900, 560, true],
] as const)
  for (const [tool, key] of [
    ["brush", "b"],
    ["smudge", "s"],
    ["magic wand", "w"],
    ["pen", "p"],
  ] as const)
    test(`at ${width} × ${height}${rulers ? " past the rulers" : ""} with the ${tool} in hand, every control can be pressed`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await page.goto("/")
      await expect(page.getByRole("main")).toHaveAttribute(
        "data-engine-status",
        "ready"
      )
      for (let layer = 0; layer < 9; layer++)
        await page.getByRole("button", { name: "Add layer" }).click()
      await expect(page.getByTestId("edge-layer-Layer 10")).toBeAttached()
      await page.keyboard.press(key)
      if (rulers) {
        await page.keyboard.press("Shift+R")
        // Once the edges have stepped in.
        await expect(page.getByTestId("edge-top")).toHaveCSS("top", "24px")
      }

      const controls = page.locator(
        "[data-testid=studio-chrome] :is(button, a, input)"
      )
      expect(await controls.count()).toBeGreaterThan(25)
      const blocked = await controls.evaluateAll((all) =>
        all.flatMap((control) => {
          control.scrollIntoView({ block: "nearest" })
          const box = control.getBoundingClientRect()
          const hit = document.elementFromPoint(
            box.x + box.width / 2,
            box.y + box.height / 2
          )
          return control.contains(hit)
            ? []
            : [control.getAttribute("aria-label") ?? control.textContent]
        })
      )
      expect(blocked).toEqual([])
      // The layers scrolled, not the studio: the canvas is where it was.
      expect(
        await page.getByRole("main").evaluate((main) => main.scrollTop)
      ).toBe(0)
    })
