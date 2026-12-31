import type { Locator, Page } from "@playwright/test"

import { brushDot, expect, openBrushEditor, test } from "./studio-test"

/**
 * How a choice and a panel move: the fill behind the one picked glides from the
 * last one to it, and a panel that closes is gone at once but for a picture of
 * it that fades (lib/motion.ts).
 */

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

/** How far off the fill of the next one picked starts, and for how long. */
const glide = (item: Locator, pick: () => Promise<unknown>) =>
  Promise.all([
    item.locator("[data-fill]").evaluate(
      (fill) =>
        new Promise<{ x: number; y: number; ms: number } | null>((resolve) => {
          const animate = fill.animate.bind(fill)
          fill.animate = (frames, options) => {
            const animation = animate(frames, options)
            animation.pause()
            const { e: x, f: y } = new DOMMatrix(
              getComputedStyle(fill).transform
            )
            const { duration } = animation.effect!.getTiming()
            animation.play()
            resolve({ x, y, ms: Number(duration) })
            return animation
          }
          setTimeout(() => resolve(null), 1000)
        })
    ),
    pick(),
  ]).then(([from]) => from)

const settled = (item: Locator) =>
  item
    .locator("[data-fill]")
    .evaluate((fill) =>
      Promise.all(fill.getAnimations().map((each) => each.finished))
    )

const tool = (page: Page, name: string) =>
  page.getByRole("button", { name: `${name} tool` })

test("the disc glides from the tool put down to the one taken up", async ({
  page,
}) => {
  await openStudio(page)
  const [brush, smudge] = [tool(page, "Brush"), tool(page, "Smudge")]
  expect(await glide(smudge, () => smudge.click())).toEqual({
    x: 0,
    y: -96,
    ms: 220,
  })
  await settled(smudge)
  expect(await glide(brush, () => brush.click())).toEqual({
    x: 0,
    y: 96,
    ms: 220,
  })
})

test("a tool taken up while the disc is on its way turns it from where it is", async ({
  page,
}) => {
  await openStudio(page)
  const [brush, smudge] = [tool(page, "Brush"), tool(page, "Smudge")]
  await glide(smudge, () => smudge.click())
  // Held halfway, as a slow machine would be past it by the next press.
  await smudge.locator("[data-fill]").evaluate((fill) => {
    const [animation] = fill.getAnimations()
    animation.pause()
    animation.currentTime = 110
  })
  const back = await glide(brush, () => brush.click())
  expect(back!.y).toBeGreaterThan(0)
  expect(back!.y).toBeLessThan(96)
})

test("a tab's fill glides across, and down to the next row", async ({
  page,
}) => {
  await openStudio(page)
  const editor = await openBrushEditor(page)
  const tab = (name: string) => editor.getByRole("tab", { name })
  const across = await glide(tab("Scatter"), () => tab("Scatter").click())
  expect(across!.x).toBeLessThan(-60)
  expect(across!.y).toBe(0)
  await settled(tab("Scatter"))
  const down = await glide(tab("Grain"), () => tab("Grain").click())
  expect(down!.x).toBeGreaterThan(60)
  expect(down!.y).toBe(-30)
})

test("a label changes colour as the fill passes its middle", async ({
  page,
}) => {
  await openStudio(page)
  const editor = await openBrushEditor(page)
  const scatter = editor.getByRole("tab", { name: "Scatter" })
  const colour = () => scatter.evaluate((item) => getComputedStyle(item).color)
  const idle = await colour()
  await scatter.evaluate((item) =>
    Object.assign(item, {
      animate(...args: Parameters<Element["animate"]>) {
        const animation = Element.prototype.animate.apply(item, args)
        animation.pause()
        return animation
      },
    })
  )
  const at = (ms: number) =>
    scatter.evaluate((item, ms) => {
      const [label] = item
        .getAnimations()
        .filter((each) => !(each instanceof CSSTransition))
      label.currentTime = ms
    }, ms)
  await scatter.click()
  await at(20)
  expect(await colour()).toBe(idle)
  await at(200)
  expect(await colour()).not.toBe(idle)
})

test("with reduced motion the fill is at the next one at once", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openStudio(page)
  expect(
    await glide(tool(page, "Eraser"), () => tool(page, "Eraser").click())
  ).toBeNull()
})

test("a closed panel is gone at once, and a picture of it fades", async ({
  page,
}) => {
  await openStudio(page)
  await page.evaluate(() => {
    const pictures: { reached: boolean; hidden: string | null }[] = []
    Object.assign(window, { pictures })
    new MutationObserver((changes) => {
      for (const { addedNodes } of changes)
        for (const node of addedNodes)
          if (node instanceof HTMLElement && node.matches(".animate-out"))
            pictures.push({
              reached: !node.inert,
              hidden: node.ariaHidden,
            })
    }).observe(document.body, { subtree: true, childList: true })
  })
  const pictures = () =>
    page.evaluate(() => (window as unknown as { pictures: unknown }).pictures)

  const colour = page.getByRole("button", { name: "Colour", exact: true })
  await colour.click()
  const picker = page.getByTestId("colour-panel")
  await expect(picker).toBeVisible()
  await colour.click()
  expect(await picker.count()).toBe(0)
  await expect.poll(pictures).toEqual([{ reached: false, hidden: "true" }])
  await expect(page.locator("[inert].animate-out")).toHaveCount(0)

  await openBrushEditor(page)
  await page.keyboard.press("Escape")
  await expect.poll(pictures).toHaveLength(2)
  await expect(page.locator("[inert].animate-out")).toHaveCount(0)
})

test("a popover rises from the control under it, and a menu drops from one above", async ({
  page,
}) => {
  await openStudio(page)
  const from = (locator: Locator) =>
    locator.evaluate((element) => {
      const [enter] = element.getAnimations()
      enter.pause()
      enter.currentTime = 0
      const { f: y } = new DOMMatrix(getComputedStyle(element).transform)
      enter.finish()
      return y
    })
  await brushDot(page).click()
  expect(await from(page.getByRole("dialog", { name: "Brush settings" }))).toBe(
    8
  )
  await page.keyboard.press("Escape")

  await page.getByRole("button", { name: "Share & export" }).click()
  expect(await from(page.getByRole("dialog").last())).toBe(-8)
})
