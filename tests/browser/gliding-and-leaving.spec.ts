import type { Locator, Page } from "@playwright/test"

import {
  brushDot,
  expect,
  openBrushEditor,
  showLayers,
  test,
} from "./studio-test"

/**
 * How a choice and a panel move: the fill behind the one picked glides from the
 * last one to it, a panel that closes is gone at once but for a picture of it
 * that fades, layer rows slide to their places (lib/motion.ts), and what is
 * pressed gives a little (app/globals.css).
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
          // A busy machine's click can be over a second in landing.
          setTimeout(() => resolve(null), 4000)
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

/** Every slide and fade a layer row starts, by the row's name. */
async function watchRows(page: Page) {
  await page.evaluate(() => {
    const moves: Record<string, number | "fade"> = {}
    Object.assign(window, { moves })
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const name = this.getAttribute("data-testid")
      const [from] = frames as Keyframe[]
      if (name?.startsWith("layer-row-"))
        moves[name.slice("layer-row-".length)] = from.transform
          ? new DOMMatrix(from.transform as string).f
          : "fade"
      return animate.call(this, frames, options)
    }
  })
  return () =>
    page.evaluate(() => (window as unknown as { moves: unknown }).moves)
}

const layers = (page: Page) => page.getByRole("region", { name: "Layers" })
const addLayer = (page: Page) =>
  layers(page).getByRole("button", { name: "Add layer", exact: true }).click()

test("layer rows slide to make room for a new one, which fades in", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await addLayer(page)
  const first = page.getByTestId("layer-row-Layer 1")
  await expect(page.getByTestId("layer-row-Layer 2")).toBeVisible()
  await first.evaluate((row) =>
    Promise.all(row.getAnimations().map((each) => each.finished))
  )
  const moves = await watchRows(page)
  await addLayer(page)
  await expect
    .poll(moves)
    .toEqual({ "Layer 3": "fade", "Layer 2": -52, "Layer 1": -52 })
})

test("a deleted row fades out as the others close up, at the end of a long list too", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  const row = (at: number) => page.getByTestId(`layer-row-Layer ${at}`)
  for (let at = 2; at <= 20; at++) {
    await addLayer(page)
    await expect(row(at)).toBeVisible()
  }
  await row(1).click()
  const list = page.getByTestId("layer-list")
  await expect
    .poll(() =>
      list.evaluate((all) => {
        all.scrollTo(0, all.scrollHeight)
        return all.scrollTop
      })
    )
    .toBeGreaterThan(52)
  await layers(page)
    .getByRole("button", { name: /^Delete/ })
    .last()
    .click()
  // What fades is a picture, and has no name to find it by.
  await list.evaluate((all) => {
    const append = Element.prototype.append
    Element.prototype.append = function (...nodes) {
      const [node] = nodes
      if (all.contains(this) && node instanceof HTMLElement)
        Object.assign(window, {
          faded: [node.inert, node.innerText.includes("Layer 1")],
        })
      return append.apply(this, nodes)
    }
  })
  const moves = await watchRows(page)
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: /^Delete/ })
    .click()
  // The list has ended sooner and been scrolled back: they come down with it.
  await expect.poll(moves).toMatchObject({ "Layer 2": -52, "Layer 3": -52 })
  expect(
    await page.evaluate(() => (window as unknown as { faded: unknown }).faded)
  ).toEqual([true, true])
  await expect(list.locator("[inert]")).toHaveCount(0)
})

test("with reduced motion a new layer row fades in and none slides", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openStudio(page)
  await showLayers(page)
  const moves = await watchRows(page)
  await addLayer(page)
  await expect.poll(moves).toEqual({ "Layer 2": "fade" })
})

test("a row let go of goes from under the hand to its place", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await addLayer(page)
  await addLayer(page)
  const row = (name: string) => page.getByTestId(`layer-row-${name}`)
  await expect(row("Layer 3")).toBeVisible()
  const from = (await row("Layer 1").boundingBox())!
  const to = (await row("Layer 3").boundingBox())!
  await page.mouse.move(from.x + 120, from.y + 26)
  await page.mouse.down()
  await page.mouse.move(from.x + 120, from.y, { steps: 3 })
  await page.mouse.move(to.x + 120, to.y + 4, { steps: 5 })
  await expect(page.getByTestId("lifted-layer")).toBeVisible()
  const moves = await watchRows(page)
  await page.mouse.up()
  // The card hangs 26 under the pointer, 4 down the list.
  await expect
    .poll(async () => {
      const at = (await moves()) as Record<string, number>
      return [Math.round(at["Layer 1"] / 10), at["Layer 3"], at["Layer 2"]]
    })
    .toEqual([3, -52, -52])
})

/** Holds the pointer down, for `check` to look at what it is on. */
async function hold(
  page: Page,
  at: readonly [number, number],
  check?: () => Promise<unknown>
) {
  await page.mouse.move(...at)
  await page.mouse.down()
  await check?.()
  await page.waitForTimeout(150)
  await page.mouse.up()
}

test("a pressed icon gives, and its button holds still", async ({ page }) => {
  await openStudio(page)
  const eraser = tool(page, "Eraser")
  const box = (await eraser.boundingBox())!
  const icon = eraser.locator("svg")
  await hold(page, [box.x + 18, box.y + 18], async () => {
    await expect(icon).toHaveCSS("scale", "0.88")
    expect(await eraser.boundingBox()).toEqual(box)
  })
  await expect(icon).toHaveCSS("scale", "none")
})

test("with reduced motion nothing gives", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openStudio(page)
  const eraser = tool(page, "Eraser")
  const box = (await eraser.boundingBox())!
  await hold(page, [box.x + 18, box.y + 18], async () => {
    await page.waitForTimeout(150)
    await expect(eraser.locator("svg")).toHaveCSS("scale", "none")
  })
})

test("a press held on the edge of what gives still counts", async ({
  page,
}) => {
  await openStudio(page)
  const swatch = page.getByRole("button", { name: "Paint with #d9542b" })
  const { x, y, width } = (await swatch.boundingBox())!
  // As far below it as it can be pressed. Above, its tooltip comes to lie.
  await hold(page, [x + width / 2, y + width + 9.5], () =>
    expect(swatch).toHaveCSS("scale", "0.88")
  )
  await expect(
    page.getByRole("button", { name: "Colour", exact: true })
  ).toHaveCSS("background-color", "rgb(217, 84, 43)")

  await showLayers(page)
  await addLayer(page)
  await layers(page)
    .getByRole("button", { name: /^Delete/ })
    .click()
  const cancel = page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Cancel" })
  await cancel.evaluate((button) =>
    Promise.all(
      button
        .closest('[role="alertdialog"]')!
        .getAnimations()
        .map((each) => each.finished)
    )
  )
  const edge = (await cancel.boundingBox())!
  await hold(page, [edge.x + 0.5, edge.y + edge.height / 2], () =>
    expect(cancel).toHaveCSS("scale", "0.98")
  )
  await expect(page.getByRole("alertdialog")).toHaveCount(0)
})

for (const [when, pressFirst] of [
  ["that was open already", false],
  ["that opened while it was held", true],
] as const)
  test(`a press on the edge of a swatch counts under a tooltip ${when}`, async ({
    page,
  }) => {
    await openStudio(page)
    const swatch = page.getByRole("button", { name: "Paint with #d9542b" })
    const { x, y, width } = (await swatch.boundingBox())!
    // It is pressed 10 out from where it is drawn, and its tooltip is 8 out.
    const at = [x + width / 2, y - 9.5] as const
    await page.mouse.move(...at)
    if (pressFirst) await page.mouse.down()
    const tip = page.locator('[data-slot="tooltip-content"]')
    await expect(tip).toBeVisible()
    const { y: top, height } = (await tip.boundingBox())!
    expect(top + height).toBeGreaterThan(at[1])
    if (!pressFirst) await page.mouse.down()
    await page.mouse.up()
    await expect(
      page.getByRole("button", { name: "Colour", exact: true })
    ).toHaveCSS("background-color", "rgb(217, 84, 43)")
  })
