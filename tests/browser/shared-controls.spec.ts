import type { Locator, Page } from "@playwright/test"

import {
  expect,
  test,
  fromBrushMenu,
  openBrushLibrary,
  showLayers,
} from "./studio-test"

/**
 * The controls every surface is built from (app redesign code 18), met where
 * the app already uses them: what they do beyond looking the part.
 */

const VERMILION = "rgb(217, 84, 43)"

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name })

const style = (locator: Locator, property: string) =>
  locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property
  )

test("the focus ring is for the keyboard, 2px of vermilion with a 2px gap", async ({
  page,
}) => {
  await openStudio(page)
  const tool = button(page, "Eraser tool")
  await tool.click()
  await expect(tool).toBeFocused()
  expect(await style(tool, "outline-style")).toBe("none")

  await page.keyboard.press("Tab")
  const next = button(page, "Smudge tool")
  await expect(next).toBeFocused()
  expect(await style(next, "outline")).toBe(`${VERMILION} solid 2px`)
  expect(await style(next, "outline-offset")).toBe("2px")
})

test("a row that runs edge to edge takes the ring inside itself", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  const row = button(page, "Selected Layer 1")
  await page.keyboard.press("Tab")
  await row.focus()
  const ring = await row.evaluate((element) => {
    const { borderTopColor, borderTopWidth, borderRadius, top, left } =
      getComputedStyle(element, "::after")
    return { borderTopColor, borderTopWidth, borderRadius, top, left }
  })
  expect(ring).toEqual({
    borderTopColor: VERMILION,
    borderTopWidth: "2px",
    borderRadius: "8px",
    top: "2px",
    left: "2px",
  })
})

test("a tooltip waits, then goes from one control to the next at once", async ({
  page,
}) => {
  await openStudio(page)
  const shown = page.locator("[data-slot=tooltip-content]")

  await button(page, "Eraser tool").hover()
  await page.waitForTimeout(200)
  await expect(shown).toHaveCount(0)
  await expect(shown).toHaveAttribute("data-state", "delayed-open")

  // As a hand moves, a little at a time: the first tooltip holds on until the
  // pointer is clearly not on its way to it.
  const next = (await button(page, "Smudge tool").boundingBox())!
  await page.mouse.move(next.x + next.width / 2, next.y + next.height / 2, {
    steps: 10,
  })
  await expect(shown).toHaveCount(1)
  await expect(shown).toHaveAttribute("data-state", "instant-open")
  await expect(shown).toContainText("Smudge tool")
})

test("a tooltip is shown to the keyboard too, one at a time", async ({
  page,
}) => {
  await openStudio(page)
  await button(page, "Brush tool").focus()
  for (const name of ["Eraser tool", "Smudge tool", "Select"]) {
    await page.keyboard.press("Tab")
    const shown = page.locator("[data-slot=tooltip-content]")
    await expect(shown).toHaveCount(1)
    await expect(shown).toContainText(name)
  }
})

test("a disabled icon button still says what it is, and does nothing", async ({
  page,
}) => {
  await openStudio(page)
  const undo = button(page, "Undo")
  await expect(undo).toBeDisabled()
  await undo.hover({ force: true })
  await expect(page.getByRole("tooltip")).toContainText("Undo")
  await undo.click({ force: true })
  await expect(undo).toBeDisabled()
})

test("an icon is drawn at 24 and hit at 40", async ({ page }) => {
  await openStudio(page)
  const target = button(page, "Share & export")
  const icon = (await target.locator("svg").boundingBox())!
  expect([icon.width, icon.height]).toEqual([24, 24])

  // 18px above the middle is outside the 32px button, and still presses it.
  await page.mouse.click(icon.x + 12, icon.y + 12 - 18)
  await expect(
    page.getByRole("dialog", { name: "Share & export", exact: true })
  ).toBeVisible()
})

test("a dialog lies over a veil of paper, in either theme", async ({
  page,
}) => {
  for (const [colorScheme, paper] of [
    ["light", [244, 240, 232]],
    ["dark", [26, 25, 23]],
  ] as const) {
    await page.emulateMedia({ colorScheme })
    await openStudio(page)
    await button(page, "Untitled").click()
    await button(page, "New artwork…").click()
    const veil = page.locator("[data-slot=alert-dialog-overlay]")
    // Through a canvas, which gives sRGB whatever space the colour is said in.
    const seen = await veil.evaluate((element) => {
      const context = document.createElement("canvas").getContext("2d")!
      context.fillStyle = getComputedStyle(element).backgroundColor
      context.fillRect(0, 0, 1, 1)
      return [...context.getImageData(0, 0, 1, 1).data]
    })
    for (const [i, value] of paper.entries())
      expect(Math.abs(seen[i] - value)).toBeLessThanOrEqual(1)
    expect(Math.abs(seen[3] - 0.7 * 255)).toBeLessThanOrEqual(1)
  }
})

test("Escape closes a dialog though the tooltip of a button in it is showing", async ({
  page,
}) => {
  await openStudio(page)
  const dialog = await openBrushLibrary(page)
  await dialog.getByRole("button", { name: "Close", exact: true }).hover()
  await expect(page.getByRole("tooltip")).toContainText("Close")
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  // The one left is the button's that opened it, which has the focus back.
  await expect(page.getByRole("tooltip")).toContainText("Choose brush")
})

test("Escape takes an error toast down only when nothing else has a use for it", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await button(page, "Add vector layer").click()
  await page.getByRole("radio", { name: "Vector brush", exact: true }).click()
  await openBrushLibrary(page)
  // A brush that cannot be saved is an error the studio says in a toast.
  await fromBrushMenu(page, "Solid", "Duplicate")
  await page.evaluate(() => {
    crypto.randomUUID = () => {
      throw new Error("No room for it.")
    }
  })
  await fromBrushMenu(page, "Solid copy", "Duplicate")
  const toast = page.locator("[data-sonner-toast]")
  await expect(toast).toContainText("No room for it.")
  await fromBrushMenu(page, "Solid copy", "Delete…")
  // One Escape for the question and one for the library under it.
  await page.keyboard.press("Escape")
  await expect(page.getByRole("alertdialog")).toHaveCount(0)
  await expect(page.locator("[data-slot=dialog-content]")).toHaveCount(1)
  await page.keyboard.press("Escape")
  await expect(page.locator("[data-slot=dialog-content]")).toHaveCount(0)

  // And one for an outline half drawn.
  await page.keyboard.press("Shift+L")
  await page.mouse.click(500, 300)
  await page.mouse.click(600, 300)
  await page.keyboard.press("Escape")
  await page.waitForTimeout(400)
  await expect(toast).toHaveCount(1)

  // One is for the toast alone, and the next leaves zen.
  await page.keyboard.press("f")
  await page.keyboard.press("Escape")
  await expect(toast).toHaveCount(0)
  await expect(page.getByTestId("studio-chrome")).toBeHidden()
  await page.keyboard.press("Escape")
  await expect(page.getByTestId("studio-chrome")).toBeVisible()
})

test("a popover on its way out does not hold the next stroke back", async ({
  page,
}) => {
  await openStudio(page)
  await button(page, "Untitled").click()
  await expect(page.getByRole("dialog", { name: "Document" })).toBeVisible()
  await page.mouse.move(640, 400)
  await page.keyboard.press("Escape")
  await page.mouse.down()
  await page.mouse.move(740, 440, { steps: 8 })
  await page.mouse.up()
  await expect(button(page, "Undo")).toBeEnabled()
})

test("a dialog on its way out does not hold the next stroke back", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushLibrary(page)
  await page.mouse.move(900, 300)
  await page.keyboard.press("Escape")
  await page.mouse.down()
  await page.mouse.move(1000, 340, { steps: 8 })
  await page.mouse.up()
  await expect(button(page, "Undo")).toBeEnabled()
})

test("a toast sits 28px above the bottom edge and goes; with a button it stays longer", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await page.clock.install()
  const toast = page.locator("[data-sonner-toast]")

  await page.getByRole("button", { name: "Lock Layer 1" }).click()
  await page.mouse.click(640, 400)
  await expect(toast).toContainText("is locked")
  await page.clock.runFor(1_000)
  const box = (await toast.boundingBox())!
  const { width, height } = page.viewportSize()!
  expect(Math.round(height - box.y - box.height)).toBe(28)
  expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(1)
  await page.mouse.move(640, 200)
  await page.clock.runFor(4_000)
  await expect(toast).toHaveCount(0)

  await page.getByRole("button", { name: "Unlock Layer 1" }).click()
  await page.keyboard.press("u")
  await page.mouse.click(640, 400)
  await expect(toast.getByRole("button")).toHaveText("Add vector layer")
  await page.mouse.move(640, 200)
  await page.clock.runFor(9_000)
  await expect(toast).toHaveCount(1)
  await page.clock.runFor(4_000)
  await expect(toast).toHaveCount(0)
})

test("sign-in: one slot for help and error, a busy button of the same width, an error that stays", async ({
  page,
}) => {
  test.skip(!process.env.NEXT_PUBLIC_CONVEX_URL, "needs NEXT_PUBLIC_CONVEX_URL")
  // No message leaves the browser: this stands in for the server, and refuses
  // the sign-in once told to.
  let refuse = () => {}
  await page.routeWebSocket(/\/sync$/, (socket) => {
    socket.onMessage((message) => {
      const { type, requestId } = JSON.parse(String(message))
      if (type !== "Action") return
      refuse = () =>
        socket.send(
          JSON.stringify({
            type: "ActionResponse",
            requestId,
            success: false,
            result: "No",
            logLines: [],
          })
        )
    })
  })
  await page.goto("/signin")
  const send = page.getByRole("button", { name: "Send me a code" })
  const email = page.getByRole("textbox", { name: "Email" })
  await expect(send).toBeVisible()

  const at = (await send.boundingBox())!
  await expect(email).toHaveAccessibleDescription(/one-time code/)
  await email.fill("nobody")
  await send.click()
  await expect(page.getByRole("alert").first()).toBeVisible()
  await expect(email).not.toHaveAccessibleDescription(/one-time code/)
  expect((await send.boundingBox())!.y).toBe(at.y)

  await email.fill("artist@example.com")
  await send.click()
  const busy = page.getByRole("button", { name: "Sending…" })
  await expect(busy).toHaveAttribute("aria-busy", "true")
  await expect(busy).toBeDisabled()
  expect((await busy.boundingBox())!.width).toBe(at.width)

  // The failure takes the help's slot, not a toast, and the button asks to
  // try again in the same place (13e).
  await page.clock.install()
  refuse()
  const error = page.getByRole("alert").first()
  await expect(error).toHaveText(
    "Could not send that code. Check the address and try again."
  )
  const again = page.getByRole("button", { name: "Try again" })
  expect(await again.boundingBox()).toEqual(at)
  await page.clock.runFor(60_000)
  await expect(error).toBeVisible()
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0)
})
