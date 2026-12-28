import { expect, test } from "./studio-test"

/**
 * The document's board (fluid brushes 38) as the artist tilts it: on the
 * document's card, a steepness and a dial for which way is down. The engine's
 * side, what a board does to a wash and how it is saved, is the fluid board
 * spec's.
 */

test("the board is tilted on the document's card, and undo puts it back", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  const name = page.getByRole("button", { name: "Untitled", exact: true })
  await name.click()
  const card = page.getByRole("dialog", { name: "Document" })
  const steepness = card.getByRole("slider", { name: "Board steepness" })
  const typed = card.getByRole("textbox", { name: "Board steepness" })
  const down = card.getByRole("slider", { name: "Which way is down" })
  await expect(typed).toHaveValue("Flat")
  // Flat, there is no way down to choose.
  await expect(down).toHaveAttribute("aria-disabled", "true")
  await expect(down).toHaveAttribute("tabindex", "-1")
  // Forced, as Playwright too takes it for a control that is off.
  await down.click({ force: true })
  await page.keyboard.press("ArrowRight")
  await expect(down).toHaveAttribute("aria-valuenow", "0")

  await steepness.focus()
  await page.keyboard.press("End")
  await expect(typed).toHaveValue("100")
  await expect(down).not.toHaveAttribute("aria-disabled", "true")
  await expect(down).toHaveAttribute("aria-valuenow", "0")
  await down.focus()
  await expect(page.getByRole("tooltip")).toContainText("Which way is down")
  await page.keyboard.press("ArrowRight")
  await expect(down).toHaveAttribute("aria-valuenow", "15")
  await page.keyboard.press("Shift+ArrowLeft")
  await expect(down).toHaveAttribute("aria-valuenow", "14")

  // Three steps: the steepness, then each turn.
  await page.keyboard.press("Escape")
  const undo = page.getByRole("button", { name: "Undo" })
  await undo.click()
  await undo.click()
  await name.click()
  await expect(down).toHaveAttribute("aria-valuenow", "0")
  await expect(typed).toHaveValue("100")
  await page.keyboard.press("Escape")
  await undo.click()
  await name.click()
  await expect(typed).toHaveValue("Flat")
  await expect(undo).toBeDisabled()
})

test("a steepness dragged to is one step, and one typed is another", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  const name = page.getByRole("button", { name: "Untitled", exact: true })
  await name.click()
  const card = page.getByRole("dialog", { name: "Document" })
  const typed = card.getByRole("textbox", { name: "Board steepness" })
  const undo = page.getByRole("button", { name: "Undo" })
  const thumb = (await card
    .getByRole("slider", { name: "Board steepness" })
    .boundingBox())!
  const y = thumb.y + thumb.height / 2
  await page.mouse.move(thumb.x + thumb.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(thumb.x + 90, y, { steps: 6 })
  await page.mouse.up()
  await expect(typed).not.toHaveValue("Flat")
  const dragged = await typed.inputValue()

  await typed.fill("25")
  await typed.press("Enter")
  await expect(typed).toHaveValue("25")
  // Any press outside the card closes it, so it is opened again to look.
  await undo.click()
  await expect(card).toHaveCount(0)
  await name.click()
  await expect(typed).toHaveValue(dragged)
  await undo.click()
  await expect(card).toHaveCount(0)
  await name.click()
  await expect(typed).toHaveValue("Flat")
  await expect(undo).toBeDisabled()
})
