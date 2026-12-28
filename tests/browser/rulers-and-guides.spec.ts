import type { Page } from "@playwright/test"

import { expect, test } from "./studio-test"

/**
 * Rulers, guides and the straight-edge (16, 17). The guide model is checked through the engine's
 * facade — one step each, saved with the document, snapped to while shown —
 * and the rulers and guide dragging through the studio an artist uses.
 */

const WIDTH = 200
const HEIGHT = 120

async function openCanvas(page: Page, documentId?: string) {
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, id]) => {
      window.remountEngine(
        id ? { persistence: { documentId: id as string } } : undefined
      )
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
    },
    [WIDTH, HEIGHT, documentId] as const
  )
}

const guides = (page: Page) =>
  page.evaluate(() =>
    window.engine
      .getSnapshot()
      .guides.map(({ axis, position }) => ({ axis, position }))
  )

const dispatch = (page: Page, command: unknown) =>
  page.evaluate((command) => window.engine.dispatch(command as never), command)

test("laying down, moving and removing a guide are each one step", async ({
  page,
}) => {
  await openCanvas(page)
  await dispatch(page, { type: "addGuide", axis: "x", position: 50 })
  await dispatch(page, { type: "addGuide", axis: "y", position: 30 })
  expect(await guides(page)).toEqual([
    { axis: "x", position: 50 },
    { axis: "y", position: 30 },
  ])
  const id = await page.evaluate(() => window.engine.getSnapshot().guides[0].id)
  await dispatch(page, { type: "moveGuide", id, position: 75 })
  expect((await guides(page))[0]).toEqual({ axis: "x", position: 75 })
  await dispatch(page, { type: "removeGuide", id })
  expect(await guides(page)).toEqual([{ axis: "y", position: 30 }])

  await dispatch(page, { type: "undo" })
  expect((await guides(page))[0]).toEqual({ axis: "x", position: 75 })
  await dispatch(page, { type: "undo" })
  expect((await guides(page))[0]).toEqual({ axis: "x", position: 50 })
  await dispatch(page, { type: "undo" })
  await dispatch(page, { type: "undo" })
  expect(await guides(page)).toEqual([])
  await dispatch(page, { type: "redo" })
  expect(await guides(page)).toEqual([{ axis: "x", position: 50 }])
})

test("guides are saved with the document and come back with it", async ({
  page,
}) => {
  const documentId = `doc-${Math.random().toString(36).slice(2)}`
  await openCanvas(page, documentId)
  await dispatch(page, { type: "addGuide", axis: "x", position: 64 })
  await dispatch(page, { type: "addGuide", axis: "y", position: 12.5 })
  await page.evaluate(() => window.engine.save())

  await page.reload()
  await page.waitForFunction(() => !!window.engine)
  await openCanvas(page, documentId)
  expect(await guides(page)).toEqual([
    { axis: "x", position: 64 },
    { axis: "y", position: 12.5 },
  ])
})

test("a transform snaps to guides while they are shown, and not once hidden", async ({
  page,
}) => {
  await openCanvas(page)
  const targets = () =>
    page.evaluate(async () => {
      const pixels = new Uint8ClampedArray(10 * 10 * 4).fill(255)
      if (window.engine.getSnapshot().layers.length < 2)
        await window.engine.dispatch({
          type: "placeImage",
          name: "Small",
          image: { width: 10, height: 10, pixels },
        })
      const id = window.engine.getSnapshot().activeLayerId
      await window.engine.dispatch({ type: "beginImageTransform", id })
      const found = window.engine.getSnapshot().imageTransform!.snapTargets
      await window.engine.dispatch({ type: "cancelImageTransform" })
      return found
    })
  await dispatch(page, { type: "addGuide", axis: "x", position: 33 })
  await dispatch(page, { type: "addGuide", axis: "y", position: 77 })
  const shown = await targets()
  expect(shown.x).toContain(33)
  expect(shown.y).toContain(77)

  await dispatch(page, { type: "setGuidesVisible", visible: false })
  const hidden = await targets()
  expect(hidden.x).not.toContain(33)
  expect(hidden.y).not.toContain(77)
  // Hidden, not deleted.
  expect(await guides(page)).toHaveLength(2)
})

test("rulers toggle, and guides drag out of them, move, hide and go back", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  const top = page.getByTestId("ruler-top")
  await expect(top).not.toBeAttached()
  await page.keyboard.press("Shift+R")
  await expect(top).toBeVisible()
  await expect(page.getByTestId("ruler-left")).toBeVisible()

  const bounds = (await canvas.boundingBox())!
  const guide = page.getByTestId("guide")

  // Down out of the top ruler: a horizontal guide where it is let go.
  const startX = bounds.x + bounds.width / 2
  await page.mouse.move(startX, bounds.y + 8)
  await page.mouse.down()
  await page.mouse.move(startX, bounds.y + 150, { steps: 5 })
  // Dashed, with its position beside the pointer, until it is let go.
  await expect(page.getByTestId("guide-preview")).toHaveAttribute(
    "stroke-dasharray",
    "4 3"
  )
  const position = page.getByTestId("guide-position")
  await expect(position).toHaveText(/^y -?\d+$/)
  const read = Number((await position.textContent())!.slice(2))
  await page.mouse.up()
  await expect(guide).toHaveCount(1)
  await expect(position).toHaveCount(0)
  await expect(guide).toHaveAttribute("data-axis", "y")
  await expect(guide).not.toHaveAttribute("stroke-dasharray")
  await expect(guide).toHaveCSS("stroke", "rgb(217, 84, 43)")
  const placed = Number(await guide.getAttribute("data-position"))
  expect(placed).toBe(read)

  // Twice as thick while the pointer is on it, and could take hold of it.
  await expect(guide).toHaveAttribute("stroke-width", "2")
  await page.mouse.move(startX, bounds.y + 300)
  await expect(guide).toHaveAttribute("stroke-width", "1")

  // Dragged along: it moves, as one step.
  const line = (await guide.boundingBox())!
  const y = line.y + line.height / 2
  await page.mouse.move(startX + 40, y)
  await page.mouse.down()
  await page.mouse.move(startX + 40, y + 60, { steps: 5 })
  await expect(guide).toHaveAttribute("stroke-dasharray", "4 3")
  await expect(position).toBeVisible()
  await page.mouse.up()
  await expect
    .poll(async () => Number(await guide.getAttribute("data-position")))
    .toBeGreaterThan(placed)

  // Hidden, then shown again, without being deleted.
  await page.keyboard.press("ControlOrMeta+'")
  await expect(guide).toHaveCount(0)
  await page.keyboard.press("ControlOrMeta+'")
  await expect(guide).toHaveCount(1)

  // Back onto the ruler: gone.
  const moved = (await guide.boundingBox())!
  await page.mouse.move(startX + 40, moved.y + moved.height / 2)
  await page.mouse.down()
  // Down to the window's foot and past it on the way: it is held throughout.
  await page.mouse.move(startX + 40, bounds.y + bounds.height + 20)
  await page.mouse.move(startX + 40, bounds.y + 6, { steps: 5 })
  await page.mouse.up()
  await expect(guide).toHaveCount(0)
})

test("the rulers move the top and left edges in by 24, and nothing else", async ({
  page,
}) => {
  // Over at once, so they can be measured.
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  const places = async () => {
    const at = async (name: string | RegExp) => {
      const { x, y } = (await page
        .getByRole("button", { name, exact: true })
        .boundingBox())!
      return { x, y }
    }
    const { x, y, width, height } = (await page
      .getByRole("img", { name: "Drawing canvas" })
      .boundingBox())!
    return {
      canvas: { x, y, width, height },
      undo: await at("Undo"),
      brush: await at("Brush tool"),
      layers: await at("Show layers"),
      dot: await at(/^Brush settings:/),
      topPin: await at("Unpin tools on the top edge"),
    }
  }
  const before = await places()
  await page.keyboard.press("Shift+R")
  const top = (await page.getByTestId("ruler-top").boundingBox())!
  const left = (await page.getByTestId("ruler-left").boundingBox())!
  expect([top.x, top.y, top.height]).toEqual([0, 0, 24])
  expect([left.x, left.y, left.width]).toEqual([0, 0, 24])

  const { undo, brush, topPin } = before
  expect(await places()).toEqual({
    ...before,
    undo: { x: undo.x, y: undo.y + 24 },
    brush: { x: brush.x + 24, y: brush.y },
    topPin: { x: topPin.x + 24, y: topPin.y + 24 },
  })
  await page.keyboard.press("Shift+R")
  expect(await places()).toEqual(before)
})

test("the straight-edge is moved by its middle and turned by either end", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.keyboard.press("ControlOrMeta+Shift+l")
  const edge = page.getByTestId("straight-edge")
  const body = page.getByTestId("straight-edge-move")
  const angle = page.getByTestId("straight-edge-angle")
  await expect(angle).toHaveText("0°")
  const middle = async () => {
    const { x, y, width, height } = (await body.boundingBox())!
    return { x: x + width / 2, y: y + height / 2, width, height }
  }
  const laid = await middle()
  const view = page.viewportSize()!
  expect(laid.x).toBeCloseTo(view.width / 2, -1)

  // Anywhere on it but the ends.
  await page.mouse.move(laid.x + 100, laid.y)
  await page.mouse.down()
  await page.mouse.move(laid.x + 160, laid.y + 80, { steps: 5 })
  await page.mouse.up()
  // Level, it is drawn on whole pixels, so it may be one out.
  await expect
    .poll(async () => Math.abs((await middle()).x - laid.x - 60))
    .toBeLessThanOrEqual(1)
  const moved = await middle()
  expect(Math.abs(moved.y - laid.y - 80)).toBeLessThanOrEqual(1)
  await expect(angle).toHaveText("0°")

  /** Drags a circle from where it is by so much, turning the ruler. */
  const turn = async (end: "start" | "end", dx: number, dy: number) => {
    const { x, y, width, height } = (await page
      .getByTestId(`straight-edge-turn-${end}`)
      .boundingBox())!
    const from = { x: x + width / 2, y: y + height / 2 }
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + dx, from.y + dy, { steps: 5 })
    await page.mouse.up()
  }
  // Its right end up is a turn upwards, and its left end up undoes it.
  await turn("end", 0, -60)
  await expect(angle).toHaveText(/^1[23]°$/)
  await turn("start", 0, -60)
  await expect(angle).toHaveText(/^-?[01]°$/)
  await page.keyboard.down("Shift")
  await turn("end", 0, -60)
  await page.keyboard.up("Shift")
  await expect(angle).toHaveText("15°")
  expect(Number(await edge.getAttribute("data-angle"))).toBeCloseTo(
    -Math.PI / 12,
    6
  )

  // One size on the screen, whatever the zoom.
  const { width } = await middle()
  await page.keyboard.press("=")
  await expect.poll(async () => (await middle()).x).not.toBeCloseTo(moved.x, 0)
  expect((await middle()).width).toBeCloseTo(width, 0)
  await page.keyboard.press("ControlOrMeta+Shift+l")
  await expect(edge).toHaveCount(0)
})

test("the rulers follow the view as it zooms and turns", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.keyboard.press("Shift+R")
  const top = page.getByTestId("ruler-top")
  const labels = () => top.locator("text").allTextContents()
  const fitted = await labels()
  expect(fitted.length).toBeGreaterThan(1)

  await page.keyboard.press("=")
  await expect.poll(labels).not.toEqual(fitted)
  const zoomed = await labels()

  await page.keyboard.press(".")
  await expect.poll(labels).not.toEqual(zoomed)
})

test("rulers turned on stay on after a reload, and off once turned off", async ({
  page,
}) => {
  const ready = () =>
    expect(page.getByRole("main")).toHaveAttribute(
      "data-engine-status",
      "ready"
    )
  await page.goto("/")
  await ready()
  const top = page.getByTestId("ruler-top")
  await expect(top).not.toBeAttached()
  await page.keyboard.press("Shift+R")
  await expect(top).toBeVisible()

  await page.reload()
  await ready()
  await expect(top).toBeVisible()

  await page.keyboard.press("Shift+R")
  await expect(top).not.toBeAttached()
  await page.reload()
  await ready()
  // Given a moment to come back, as a stale preference would.
  await page.waitForTimeout(300)
  await expect(top).not.toBeAttached()
})
