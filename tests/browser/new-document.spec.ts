import type { Locator, Page } from "@playwright/test"

import { type Answers, type Args, fakeAccount, signedIn } from "./fake-account"
import { expect, test } from "./studio-test"

/**
 * The New document dialog (12i to 12l, 28a to 28h), on the harness's app page
 * with an account a test makes up.
 */

test.use({ viewport: { width: 1440, height: 900 } })

/** The library of an account with nothing in it, and the dialog open over it. */
async function open(page: Page, { answers = {} as Answers } = {}) {
  let made: Args | undefined
  const account = await fakeAccount(page, {
    answers: {
      "documents:list": () => [],
      "documents:create": (args) => {
        made = args
        return "new"
      },
      "documents:get": () => ({
        _id: "new",
        _creationTime: 1,
        ownerId: "artist",
        createdAt: 1,
        updatedAt: 1,
        ...made,
        name: made?.name || "Untitled",
      }),
      ...answers,
    },
  })
  await signedIn(page)
  await page.goto("http://127.0.0.1:3101/library")
  await page.getByRole("button", { name: "New document" }).first().click()
  await expect(dialog(page)).toBeVisible()
  return account
}

const dialog = (page: Page) =>
  page.getByRole("dialog", { name: "New document" })
const field = (page: Page, name: "Name" | "Width" | "Height") =>
  dialog(page).getByLabel(name, { exact: true })
const choice = (page: Page, name: string) =>
  dialog(page).getByRole("radio", { name })
const button = (page: Page, name: string) =>
  dialog(page).getByRole("button", { name, exact: true })

async function expectSize(page: Page, width: number, height: number) {
  await expect(field(page, "Width")).toHaveValue(String(width))
  await expect(field(page, "Height")).toHaveValue(String(height))
}

/** An answer that comes when it is told to. */
function held() {
  const { promise, resolve, reject } = Promise.withResolvers<string>()
  return {
    answer: () => promise,
    resolve: () => resolve("new"),
    fail: () => reject(new Error("no")),
  }
}

/** Waits for the dialog to have risen into place. */
const settled = (locator: Locator) =>
  expect
    .poll(() =>
      locator.evaluate((element) => element.getAnimations().length === 0)
    )
    .toBe(true)

test("it opens on the name, a square and cold press, 480 wide", async ({
  page,
}) => {
  await open(page)
  await settled(dialog(page))

  expect((await dialog(page).boundingBox())!.width).toBe(480)
  await expect(field(page, "Name")).toBeFocused()
  await expect(field(page, "Name")).toHaveAttribute("placeholder", "Untitled")
  await expect(choice(page, "Square")).toBeChecked()
  await expect(choice(page, "Cold press")).toBeChecked()
  await expectSize(page, 2048, 2048)
  await expect(
    dialog(page).getByText("Up to 8192 pixels on a side.")
  ).toBeVisible()
  // Real grain: a paper is more than one tone.
  const tones = await choice(page, "Rough")
    .locator("canvas")
    .evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas
        .getContext("2d")!
        .getImageData(0, 0, canvas.width, canvas.height)
      return new Set(data.filter((_, i) => i % 4 === 0)).size
    })
  expect(tones).toBeGreaterThan(10)
})

test("a preset fills the size, and typing in either chooses Custom", async ({
  page,
}) => {
  await open(page)

  await choice(page, "A4 portrait at 300 dpi").click()
  await expectSize(page, 2480, 3508)
  // Pressing the one chosen keeps it.
  await choice(page, "A4 portrait at 300 dpi").click()
  await expect(choice(page, "A4 portrait at 300 dpi")).toBeChecked()

  await field(page, "Width").fill("900")
  await expect(choice(page, "Custom")).toBeChecked()
  await choice(page, "HD").click()
  await expectSize(page, 1920, 1080)
  await field(page, "Height").fill("500")
  await expect(choice(page, "Custom")).toBeChecked()

  // Custom itself keeps what is there.
  await choice(page, "Square").click()
  await choice(page, "Custom").click()
  await expectSize(page, 2048, 2048)
})

test("a size no canvas can be takes the help line, and Create is off", async ({
  page,
}) => {
  const account = await open(page)
  const create = button(page, "Create")
  await settled(dialog(page))
  const top = (await create.boundingBox())!.y

  await field(page, "Width").fill("9000")
  await expect(dialog(page).getByRole("alert")).toHaveText(
    "Width must be at most 8192 pixels."
  )
  await expect(dialog(page).getByText("Up to 8192")).toBeHidden()
  await expect(field(page, "Width")).toHaveAttribute("aria-invalid", "true")
  await expect(field(page, "Height")).toHaveAttribute("aria-invalid", "false")
  await expect(create).toBeDisabled()
  expect((await create.boundingBox())!.y).toBe(top)
  await field(page, "Width").press("Enter")

  await field(page, "Width").fill("640")
  await field(page, "Height").fill("")
  await expect(dialog(page).getByRole("alert")).toHaveText(
    "Height must be a whole number of pixels."
  )
  await expect(create).toBeDisabled()

  await field(page, "Height").fill("480")
  await expect(dialog(page).getByRole("alert")).toHaveCount(0)
  await expect(dialog(page).getByText("Up to 8192")).toBeVisible()
  await expect(create).toBeEnabled()
  expect(account.named("documents:create")).toHaveLength(0)
})

test("arrows go over the sizes and papers, and Space chooses", async ({
  page,
}) => {
  await open(page)

  await page.keyboard.press("Tab")
  await expect(choice(page, "Square")).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await expect(choice(page, "A4 portrait")).toBeFocused()
  await expect(choice(page, "Square")).toBeChecked()
  await expectSize(page, 2048, 2048)
  // The ring is inside the row (28b).
  const ring = await choice(page, "A4 portrait").evaluate((row) => {
    const { borderTopWidth, top } = getComputedStyle(row, "::after")
    return [borderTopWidth, top]
  })
  expect(ring).toEqual(["2px", "2px"])

  await page.keyboard.press("Space")
  await expect(choice(page, "A4 portrait")).toBeChecked()
  await expectSize(page, 2480, 3508)

  await page.keyboard.press("Tab")
  await expect(field(page, "Width")).toBeFocused()
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await expect(choice(page, "Cold press")).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(choice(page, "Rough")).toBeFocused()
  await expect(choice(page, "Cold press")).toBeChecked()
  await page.keyboard.press("Space")
  await expect(choice(page, "Rough")).toBeChecked()

  await page.keyboard.press("Tab")
  await expect(button(page, "Cancel")).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(button(page, "Create")).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(button(page, "Close")).toBeFocused()
  await expect(page.getByRole("tooltip")).toHaveText("CloseEsc")
  await page.keyboard.press("Escape")
  await expect(dialog(page)).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "New document" }).first()
  ).toBeFocused()
})

test("creating locks the fields, and the document opens on its paper", async ({
  page,
}) => {
  const creation = held()
  let args: Args = {}
  const account = await open(page, {
    answers: {
      "documents:create": (said) => {
        args = said
        return creation.answer()
      },
      "documents:get": () => ({
        _id: "new",
        _creationTime: 1,
        ownerId: "artist",
        createdAt: 1,
        updatedAt: 1,
        ...args,
      }),
    },
  })
  await field(page, "Name").fill("Plum blossom")
  await choice(page, "HD").click()
  await choice(page, "Rough").click()
  await field(page, "Name").press("Enter")

  const creating = button(page, "Creating…")
  await expect(creating).toBeDisabled()
  await expect(creating).toBeFocused()
  expect((await creating.boundingBox())!.width).toBe(108)
  for (const name of ["Name", "Width", "Height"] as const)
    await expect(field(page, name)).toBeDisabled()
  await expect(choice(page, "HD")).toBeDisabled()
  await expect(choice(page, "Rough")).toBeDisabled()
  await expect(button(page, "Cancel")).toBeEnabled()
  await creating.click({ force: true })

  creation.resolve()
  await expect(page).toHaveURL(/\/d\/new$/)
  expect(account.named("documents:create")).toHaveLength(1)
  expect(args).toEqual({
    name: "Plum blossom",
    width: 1920,
    height: 1080,
    paper: "rough",
  })
  await page
    .getByTestId("edge-top")
    .locator("button[aria-haspopup=dialog]")
    .first()
    .click()
  await expect(
    page
      .getByRole("dialog", { name: "Document", exact: true })
      .getByRole("radio", { name: "Rough" })
  ).toBeChecked()
})

test("a paper changed since it was made is the one it opens on", async ({
  page,
}) => {
  await open(page, {
    answers: {
      "documents:get": () => ({
        _id: "new",
        _creationTime: 1,
        ownerId: "artist",
        name: "Koi",
        width: 640,
        height: 480,
        createdAt: 1,
        updatedAt: 2,
        paper: "rough",
        // Flushed since, on cold press, which a tree does not name.
        structure: { layers: [] },
      }),
    },
  })
  await button(page, "Create").click()
  await expect(page).toHaveURL(/\/d\/new$/)
  await page
    .getByTestId("edge-top")
    .locator("button[aria-haspopup=dialog]")
    .first()
    .click()
  await expect(
    page
      .getByRole("dialog", { name: "Document", exact: true })
      .getByRole("radio", { name: "Cold press" })
  ).toBeChecked()
})

test("a failure is said beside Try again, and keeps what was typed", async ({
  page,
}) => {
  let fails = true
  const account = await open(page, {
    answers: {
      "documents:create": () => {
        if (fails) throw new Error("no")
        return "new"
      },
    },
  })
  await field(page, "Name").fill("Long scroll")
  await field(page, "Width").fill("8000")
  await choice(page, "Hot press").click()
  await button(page, "Create").click()

  await expect(dialog(page).getByRole("alert")).toHaveText(
    "Could not create that document."
  )
  await expect(button(page, "Try again")).toBeFocused()
  await expect(field(page, "Name")).toHaveValue("Long scroll")
  await expectSize(page, 8000, 2048)
  await expect(choice(page, "Hot press")).toBeChecked()
  await expect(field(page, "Name")).toBeEnabled()

  fails = false
  await button(page, "Try again").click()
  await expect(page).toHaveURL(/\/d\/new$/)
  expect(account.named("documents:create")).toHaveLength(2)
  expect(account.named("documents:create")[1].args.paper).toBe("hot-press")
})

test("cold press goes unsaid, as before there was a choice", async ({
  page,
}) => {
  const account = await open(page)
  await button(page, "Create").click()
  await expect(page).toHaveURL(/\/d\/new$/)
  expect(account.named("documents:create")[0].args).toEqual({
    name: "",
    width: 2048,
    height: 2048,
  })
})

test("closed while it is being made, it stays in the library", async ({
  page,
}) => {
  const creation = held()
  await open(page, { answers: { "documents:create": creation.answer } })
  await button(page, "Create").click()
  await expect(button(page, "Creating…")).toBeVisible()
  await button(page, "Cancel").click()
  await expect(dialog(page)).toHaveCount(0)

  creation.resolve()
  // Opened again, it starts afresh.
  await page.getByRole("button", { name: "New document" }).first().click()
  await expect(button(page, "Create")).toBeEnabled()
  await expect(page).toHaveURL(/\/library$/)
})

test("an account out of reach says so at once", async ({ page }) => {
  const account = await open(page)
  await page.context().setOffline(true)
  await button(page, "Create").click()
  await expect(dialog(page).getByRole("alert")).toHaveText(
    "Could not create that document."
  )
  expect(account.named("documents:create")).toHaveLength(0)
})

test("a window too short for it scrolls to Create", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 620 })
  await open(page)
  await settled(dialog(page))

  const box = (await dialog(page).boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(16)
  expect(box.height).toBeLessThanOrEqual(620 - 32)
  await button(page, "Create").click()
  await expect(page).toHaveURL(/\/d\/new$/)
})
