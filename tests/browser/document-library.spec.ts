import type { Page } from "@playwright/test"

import {
  type Answers,
  type Args,
  fakeAccount,
  LATER,
  signedIn,
} from "./fake-account"
import { expect, test } from "./studio-test"

/**
 * The document library (12a to 12q, 28i to 28p), on the harness's app page
 * with an account a test makes up.
 */

const NOW = new Date("2026-12-05T15:00:00")
/** One dot, for a picture. */
const PICTURE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
)

type Document = Args & { _id: string; name: string }
const document = (
  id: string,
  name: string,
  [width, height]: [number, number],
  when: string,
  synced = true
): Document => ({
  _id: id,
  _creationTime: 1,
  ownerId: "artist",
  name,
  width,
  height,
  createdAt: 1,
  updatedAt: new Date(when).getTime(),
  ...(synced ? { previewVersion: 1 } : {}),
})
const DOCUMENTS = [
  document("d1", "Winter branch", [2048, 2048], "2026-12-05T13:00:00"),
  document("d2", "Pagoda at dusk", [2480, 3508], "2026-12-04T13:00:00"),
  document("d3", "Koi", [2048, 2048], "2026-12-02T13:00:00"),
  document("d4", "Lake at dawn", [1920, 1080], "2026-11-28T13:00:00"),
  document("d5", "Untitled", [2048, 2048], "2026-10-30T13:00:00", false),
]

test.use({ locale: "en-GB", viewport: { width: 1440, height: 900 } })

/** The library of an account holding `documents`, which does as it is told. */
async function library(
  page: Page,
  { documents = DOCUMENTS, answers = {} as Answers } = {}
) {
  let held = documents
  await page.clock.setFixedTime(NOW)
  await page.route("https://art.test/**", (route) =>
    route.fulfill({ body: PICTURE, contentType: "image/png" })
  )
  const account = await fakeAccount(page, {
    answers: {
      "documents:list": () => held,
      "documents:rename": ({ documentId, name }) => {
        held = held.map((each) =>
          each._id === documentId ? { ...each, name: name as string } : each
        )
      },
      "documents:remove": ({ documentId }) => {
        held = held.filter(({ _id }) => _id !== documentId)
      },
      "documents:duplicate": ({ documentId }) => {
        const source = held.find(({ _id }) => _id === documentId)!
        held = [
          { ...source, _id: "copy", name: `${source.name} copy` },
          ...held,
        ]
        return "copy"
      },
      "tilesActions:presignPreviewDownload": ({ documentId }) =>
        `https://art.test/${String(documentId)}.png`,
      "shareLinks:create": () => ({ token: "a-token" }),
      ...answers,
    },
  })
  await signedIn(page)
  await page.goto("http://127.0.0.1:3101/library")
  return account
}

const card = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true })
const names = (page: Page) =>
  page
    .getByRole("listitem")
    .locator("a")
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("aria-label"))
    )
const refuse = () => {
  throw new Error("no")
}
/** An answer that comes when it is told to. */
function held() {
  const { promise, resolve, reject } = Promise.withResolvers<void>()
  return { answer: () => promise, resolve, fail: () => reject(new Error("no")) }
}

test("documents are cards in four columns, in the account's order", async ({
  page,
}) => {
  await library(page)
  await expect(page.getByText("5 documents")).toBeVisible()
  expect(await names(page)).toEqual(DOCUMENTS.map(({ name }) => name))

  const first = page.getByRole("listitem").first()
  await expect(first).toContainText("Winter branch")
  await expect(first).toContainText("Edited 2 hours ago · 2048 × 2048")
  await expect(page.getByRole("listitem").nth(1)).toContainText(
    "Edited yesterday · 2480 × 3508"
  )
  await expect(page.getByRole("listitem").nth(3)).toContainText(
    "Edited 28 Nov · 1920 × 1080"
  )
  // A document with no picture yet says so in its place.
  await expect(card(page, "Untitled")).toHaveText("Blank canvas")
  await expect(card(page, "Koi")).toHaveText("")

  const box = (name: string) => card(page, name).boundingBox()
  expect(await box("Winter branch")).toEqual({
    x: 80,
    y: 160,
    width: 296,
    height: 222,
  })
  expect(await box("Lake at dawn")).toEqual({
    x: 1064,
    y: 160,
    width: 296,
    height: 222,
  })
  expect(await box("Untitled")).toEqual({
    x: 80,
    y: 462,
    width: 296,
    height: 222,
  })

  // Four at 1280 too, a little smaller (12p).
  await page.setViewportSize({ width: 1280, height: 900 })
  expect(await box("Winter branch")).toEqual({
    x: 64,
    y: 160,
    width: 264,
    height: 198,
  })
  expect(await box("Lake at dawn")).toEqual({
    x: 952,
    y: 160,
    width: 264,
    height: 198,
  })
})

test("the pointer opens a document, or its menu from the corner", async ({
  page,
}) => {
  await library(page)
  const more = page.getByRole("button", { name: "More actions for Koi" })
  await expect(more).toHaveCSS("opacity", "0")
  await card(page, "Koi").hover()
  await expect(more).toHaveCSS("opacity", "1")
  await more.hover()
  await expect(page.getByRole("tooltip")).toContainText("More actions")
  await more.click()
  await expect(page.getByRole("menuitem")).toHaveText([
    /^Open/,
    /^Rename/,
    /^Duplicate/,
    /^Copy share link/,
    /^Delete/,
  ])
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menu")).toHaveCount(0)

  // Pressed, there is only the picture (12q).
  await card(page, "Koi").hover()
  await page.mouse.down()
  await expect(more).toHaveCSS("opacity", "0")
  await page.mouse.up()
  await expect(page).toHaveURL(/\/d\/d3$/)
})

test("the keyboard has the same menu on a card, and gives the card back", async ({
  page,
}) => {
  await library(page)
  await card(page, "Koi").focus()
  await page.keyboard.press("Shift+F10")
  await expect(page.getByRole("menuitem", { name: "Open" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(card(page, "Koi")).toBeFocused()

  await page.keyboard.press("ContextMenu")
  await expect(page.getByRole("menuitem", { name: "Open" })).toBeFocused()
  await page.keyboard.press("End")
  await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("alertdialog")).toContainText("Delete Koi?")
  await page.keyboard.press("Escape")
  await expect(card(page, "Koi")).toBeFocused()

  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/d\/d3$/)
})

test("a card is one stop for Tab, and its button is none", async ({ page }) => {
  await library(page)
  await card(page, "Winter branch").focus()
  await page.keyboard.press("Tab")
  await expect(card(page, "Pagoda at dusk")).toBeFocused()
})

test("a document is renamed in place", async ({ page }) => {
  const account = await library(page)
  const field = page.getByRole("textbox")
  await card(page, "Koi").focus()
  await page.keyboard.press("F2")
  // The whole name is selected, so typing replaces it.
  await expect(field).toHaveValue("Koi")
  await expect(field).toBeFocused()
  await page.keyboard.type("Koi in the reeds")
  await page.keyboard.press("Enter")
  await expect(card(page, "Koi in the reeds")).toBeFocused()
  expect(account.named("documents:rename").map(({ args }) => args)).toEqual([
    { documentId: "d3", name: "Koi in the reeds" },
  ])

  // Escape keeps the name; the same name is not sent again.
  await page.keyboard.press("F2")
  await page.keyboard.type("Carp")
  await page.keyboard.press("Escape")
  await expect(card(page, "Koi in the reeds")).toBeFocused()
  await page.keyboard.press("F2")
  await page.keyboard.press("Enter")
  await expect(field).toHaveCount(0)
  expect(account.named("documents:rename")).toHaveLength(1)

  // Clicking away saves, and a blank name is Untitled.
  await card(page, "Winter branch").hover()
  await page.getByRole("button", { name: "More actions for Winter" }).click()
  await page.getByRole("menuitem", { name: "Rename" }).click()
  await field.fill("  ")
  await page.getByRole("heading", { name: "Documents" }).click()
  await expect(card(page, "Untitled")).toHaveCount(2)
})

test("a name the account does not take stays in the field", async ({
  page,
}) => {
  const refused = held()
  await library(page, { answers: { "documents:rename": refused.answer } })
  await card(page, "Koi").focus()
  await page.keyboard.press("F2")
  await page.keyboard.type("Carp")
  await page.keyboard.press("Enter")
  refused.fail()
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save this name. Try again."
  )
  const field = page.getByRole("textbox")
  await expect(field).toHaveValue("Carp")
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute("aria-invalid", "true")
  await page.keyboard.press("Escape")
  await expect(card(page, "Koi")).toBeFocused()
})

test("a copy is there while it is being made", async ({ page }) => {
  const copied = held()
  await library(page, { answers: { "documents:duplicate": copied.answer } })
  await card(page, "Koi").focus()
  await page.keyboard.press("ControlOrMeta+d")
  await expect(page.getByText("6 documents")).toBeVisible()
  const copy = page.getByRole("listitem").first()
  await expect(copy).toContainText("Copying…")
  await expect(copy).toContainText("Koi copy")
  await expect(copy).toContainText("Copying · 2048 × 2048")
  // Nothing can be done to it yet.
  await expect(copy.locator("a, button")).toHaveCount(0)
  await expect(card(page, "Koi")).toBeFocused()

  copied.fail()
  await expect(page.getByText("Could not duplicate Koi.")).toBeVisible()
  await expect(page.getByText("5 documents")).toBeVisible()
  await expect(page.getByText("Copying…")).toHaveCount(0)
})

test("a finished copy takes its place", async ({ page }) => {
  await library(page)
  await card(page, "Koi").hover()
  await page.getByRole("button", { name: "More actions for Koi" }).click()
  await page.getByRole("menuitem", { name: "Duplicate" }).click()
  await expect(card(page, "Koi copy")).toBeVisible()
  expect(await names(page)).toEqual([
    "Koi copy",
    ...DOCUMENTS.map(({ name }) => name),
  ])
})

test("deleting asks first, and goes on from the next card", async ({
  page,
}) => {
  const account = await library(page)
  const dialog = page.getByRole("alertdialog")
  await card(page, "Koi").focus()
  await page.keyboard.press("Backspace")
  await expect(dialog).toContainText("Delete Koi?")
  await expect(dialog).toContainText(
    "The document and everything in it goes. This cannot be undone."
  )
  await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(dialog).toHaveCount(0)
  await expect(card(page, "Koi")).toBeFocused()
  expect(account.named("documents:remove")).toHaveLength(0)

  await page.keyboard.press("Delete")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Enter")
  await expect(dialog).toHaveCount(0)
  await expect(card(page, "Koi")).toHaveCount(0)
  await expect(page.getByText("4 documents")).toBeVisible()
  await expect(card(page, "Lake at dawn")).toBeFocused()

  // From the last card there is only the one before it.
  await card(page, "Untitled").focus()
  await page.keyboard.press("Backspace")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Enter")
  await expect(card(page, "Untitled")).toHaveCount(0)
  await expect(card(page, "Lake at dawn")).toBeFocused()
})

test("deleting the only document leads to making one", async ({ page }) => {
  await library(page, { documents: DOCUMENTS.slice(0, 1) })
  await expect(page.getByText("1 document", { exact: true })).toBeVisible()
  await card(page, "Winter branch").focus()
  await page.keyboard.press("Backspace")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Enter")
  await expect(page.getByText("0 documents")).toBeVisible()
  await expect(page.getByText("No documents yet")).toBeVisible()
  await expect(
    page.getByRole("button", { name: "New document" }).last()
  ).toBeFocused()
})

test("a document that could not be deleted is kept, to try again", async ({
  page,
}) => {
  let refuses = true
  const account = await library(page, {
    documents: DOCUMENTS.slice(0, 2),
    answers: {
      "documents:remove": () => {
        if (refuses) refuse()
      },
    },
  })
  const dialog = page.getByRole("alertdialog")
  await card(page, "Pagoda at dusk").focus()
  await page.keyboard.press("Backspace")
  await dialog.getByRole("button", { name: "Delete" }).click()
  await expect(dialog).toContainText("Could not delete document")
  await expect(dialog).toContainText(
    "“Pagoda at dusk” is still in your library."
  )
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused()

  refuses = false
  await dialog.getByRole("button", { name: "Retry" }).click()
  await expect(dialog).toHaveCount(0)
  expect(account.named("documents:remove")).toHaveLength(2)

  // Asked about again, it starts from the question.
  await card(page, "Pagoda at dusk").focus()
  await page.keyboard.press("Backspace")
  await expect(dialog).toContainText("Delete Pagoda at dusk?")
})

test("a share link is copied, once there is a picture to share", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await library(page)
  await card(page, "Koi").hover()
  await page.getByRole("button", { name: "More actions for Koi" }).click()
  await page.getByRole("menuitem", { name: "Copy share link" }).click()
  await expect(page.getByText("Share link copied")).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "http://127.0.0.1:3101/s/a-token"
  )

  await card(page, "Untitled").hover()
  await page.getByRole("button", { name: "More actions for Untitled" }).click()
  const copy = page.getByRole("menuitem", { name: "Copy share link" })
  await expect(copy).toHaveAttribute("aria-disabled", "true")
  await expect(copy).toContainText("Not synced")
})

test("a link that could not be made is said", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await library(page, { answers: { "shareLinks:create": refuse } })
  await card(page, "Koi").hover()
  await page.getByRole("button", { name: "More actions for Koi" }).click()
  await page.getByRole("menuitem", { name: "Copy share link" }).click()
  await expect(page.getByText("Could not copy a link to Koi.")).toBeVisible()
})

test("the page keeps its shape while the documents load", async ({ page }) => {
  await library(page, { answers: { "documents:list": () => LATER } })
  await expect(page.getByRole("listitem")).toHaveCount(8)
  await expect(page.getByText("Loading your documents")).toBeAttached()
  await expect(page.getByRole("heading", { name: "Documents" })).toBeVisible()
  await expect(page.getByRole("button", { name: "New document" })).toBeVisible()
  expect(await page.getByRole("listitem").first().boundingBox()).toMatchObject({
    x: 80,
    y: 160,
    width: 296,
  })
})

test("an empty library offers the first document", async ({ page }) => {
  await library(page, { documents: [] })
  await expect(page.getByText("0 documents")).toBeVisible()
  await expect(page.getByText("Create one and it appears here.")).toBeVisible()
  const create = page.getByRole("button", { name: "New document" }).last()
  await create.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("dialog")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(create).toBeFocused()
})

test("documents that did not load can be asked for again", async ({ page }) => {
  let answer: () => unknown = refuse
  await library(page, { answers: { "documents:list": () => answer() } })
  await expect(page.getByText("Couldn't load your documents.")).toBeVisible()
  await expect(
    page.getByText("Your work is safe. Check your connection and try again.")
  ).toBeVisible()
  await expect(page.getByRole("listitem")).toHaveCount(0)
  const again = page.getByRole("button", { name: "Try again" })
  await again.focus()
  // Refused once more, the keyboard is still on the button.
  await page.keyboard.press("Enter")
  await expect(again).toBeFocused()

  answer = () => DOCUMENTS
  await page.keyboard.press("Enter")
  await expect(page.getByText("5 documents")).toBeVisible()
  await expect(again).toHaveCount(0)
})

test("an account out of reach ends in the same notice, and can still answer", async ({
  page,
}) => {
  await page.clock.install()
  let answer: () => unknown = () => LATER
  const account = await library(page, {
    answers: { "documents:list": () => answer() },
  })
  await expect(page.getByRole("listitem")).toHaveCount(8)
  const reconnect = account.disconnect()
  // A moment without it is only a slow start.
  await page.clock.runFor(5_000)
  await expect(page.getByRole("listitem")).toHaveCount(8)
  await page.clock.runFor(6_000)
  await expect(page.getByText("Couldn't load your documents.")).toBeVisible()

  answer = () => DOCUMENTS
  reconnect()
  await expect(async () => {
    await page.clock.runFor(5_000)
    await expect(page.getByText("5 documents")).toBeVisible({ timeout: 500 })
  }).toPass()
})

test("a device that is offline says so without waiting", async ({
  page,
  context,
}) => {
  await library(page, { answers: { "documents:list": () => LATER } })
  await expect(page.getByRole("listitem")).toHaveCount(8)
  await context.setOffline(true)
  await expect(page.getByText("Couldn't load your documents.")).toBeVisible()
})
