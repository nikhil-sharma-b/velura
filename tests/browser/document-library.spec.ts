import type { Page } from "@playwright/test"

import { TILE_SIZE } from "../../engine/doc/tile-grid"
import { hashTexels } from "../../engine/doc/tile-store"
import { encodeTile } from "../../engine/store/tile-codec"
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

  // The title is the first thing on the page, with no logo over it.
  const title = page.getByRole("heading", { name: "Documents" })
  await expect(page.getByRole("img", { name: "Velura" })).toHaveCount(0)
  expect(await title.boundingBox()).toMatchObject({ x: 80, y: 64 })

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
  expect(await title.boundingBox()).toMatchObject({ x: 64, y: 64 })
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

test("the header fits a phone, from 320 up", async ({ page }) => {
  await library(page)
  const parts = [
    page.getByRole("heading", { name: "Documents" }),
    page.getByRole("button", { name: "New document" }),
    page.getByRole("button", { name: /^Account/ }),
  ]
  // Either side of the width where the buttons come down beside the title.
  for (const width of [320, 390, 439, 440]) {
    await page.setViewportSize({ width, height: 700 })
    const boxes = await Promise.all(
      parts.map(async (part) => (await part.boundingBox())!)
    )
    const [title, create, account] = boxes
    for (const [at, a] of boxes.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(28)
      expect(a.x + a.width).toBeLessThanOrEqual(width - 28)
      for (const b of boxes.slice(at + 1))
        expect(
          a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y
        ).toBe(true)
    }
    expect(account.x + account.width).toBe(width - 28)
    expect(create.y < title.y).toBe(width < 440)
    // On their own line they are 20 from the top, with the title under it.
    expect([create.y, title.y]).toEqual(width < 440 ? [20, 72] : [68, 64])
    expect(
      await page.evaluate(() => window.document.documentElement.scrollWidth)
    ).toBe(width)
  }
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

test("a link made from a card is sent a picture as sharp as it hangs", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  // One red tile in the top left corner of Koi, as the account keeps it.
  const texels = new Uint16Array(TILE_SIZE * TILE_SIZE * 4)
  for (let at = 0; at < texels.length; at += 4) {
    texels[at] = 0x3c00
    texels[at + 3] = 0x3c00
  }
  const tile = Buffer.from(await encodeTile(texels))
  const hash = hashTexels(texels)
  let sent: Buffer | undefined
  const koi = {
    ...DOCUMENTS[2]!,
    structure: {
      layers: [
        {
          id: "layer",
          kind: "raster",
          name: "Layer 1",
          opacity: 1,
          visible: true,
          blend: "normal",
          clip: false,
        },
      ],
      activeLayerId: "layer",
      paintingMask: false,
    },
  }
  const account = await library(page, {
    documents: [koi],
    answers: {
      "documents:get": () => koi,
      "tiles:forDocument": () => [{ surfaceId: "layer", x: 0, y: 0, hash }],
      "tilesActions:presignDownloads": () => [
        { hash, url: "https://store.test/red" },
      ],
      "tilesActions:presignSharedPictureUpload": () => ({
        url: "https://store.test/large",
        key: "large",
      }),
    },
  })
  await page.route("https://store.test/**", (route) => {
    const request = route.request()
    if (request.method() === "PUT") sent = request.postDataBuffer()!
    return route.fulfill({
      body: tile,
      headers: { "access-control-allow-origin": "*" },
    })
  })

  await card(page, "Koi").hover()
  await page.getByRole("button", { name: "More actions for Koi" }).click()
  await page.getByRole("menuitem", { name: "Copy share link" }).click()

  await expect
    .poll(() => account.named("tiles:commitSharedPicture"), {
      timeout: 30_000,
    })
    .toEqual([
      {
        name: "tiles:commitSharedPicture",
        args: { documentId: "d3", key: "large", previewVersion: 1 },
      },
    ])
  const picture = await page.evaluate(async (base64) => {
    const bitmap = await createImageBitmap(
      await (await fetch(`data:image/png;base64,${base64}`)).blob()
    )
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const context = canvas.getContext("2d")!
    context.drawImage(bitmap, 0, 0)
    const corner = context.getImageData(20, 20, 1, 1).data
    return { size: [bitmap.width, bitmap.height], corner: [...corner] }
  }, sent!.toString("base64"))
  // 2048 square hangs 692 square, at twice the density.
  expect(picture.size).toEqual([1384, 1384])
  expect(picture.corner[0]).toBeGreaterThan(200)
  expect(picture.corner[1]).toBeLessThan(60)
  // Looked at only: nothing of the painting itself was written.
  expect(account.named("tiles:commitFlush")).toEqual([])
  expect(account.named("tiles:commitPreview")).toEqual([])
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

const meter = (page: Page) => page.locator("[data-slot=storage-meter]")
/** A library whose account keeps what `used` says at the time. */
const storing = (
  page: Page,
  used: () => number,
  { documents = DOCUMENTS, answers = {} as Answers } = {}
) =>
  library(page, {
    documents,
    answers: {
      "storage:usage": () => ({ bytes: used(), counted: true }),
      ...answers,
    },
  })

test("the meter says what is used, at the foot of the page, as it changes", async ({
  page,
}) => {
  let bytes = 1.2e9
  const account = await storing(page, () => bytes)
  await expect(meter(page)).toHaveText("1.2 GB of 5 GB used")
  await expect(meter(page)).toHaveAttribute("data-level", "normal")

  // Where 12a has them: the icon at 80, the bar at 104, the words at 236.
  expect(await meter(page).locator("svg").boundingBox()).toEqual({
    x: 80,
    y: 836,
    width: 16,
    height: 16,
  })
  const track = meter(page).locator("span").first()
  expect(await track.boundingBox()).toEqual({
    x: 104,
    y: 842,
    width: 120,
    height: 4,
  })
  expect((await track.locator("span").boundingBox())!.width).toBe(29)
  expect((await meter(page).locator("p").boundingBox())!.x).toBe(236)

  bytes = 4.7e9
  await account.update()
  await expect(meter(page)).toHaveText(
    "4.7 GB of 5 GB used. Delete or export what you no longer need."
  )
  await expect(meter(page)).toHaveAttribute("data-level", "nearly-full")
  expect((await track.locator("span").boundingBox())!.width).toBe(113)
  await expect(
    page.getByRole("button", { name: "New document" })
  ).not.toHaveAttribute("aria-disabled")

  // At the margin of a narrower window (12p).
  await page.setViewportSize({ width: 1280, height: 900 })
  expect((await meter(page).locator("svg").boundingBox())!.x).toBe(64)
})

test("a full account makes nothing new, and says why", async ({ page }) => {
  const account = await storing(page, () => 5e9)
  await expect(meter(page)).toHaveText(
    "Storage full: 5 GB of 5 GB. Delete a document to make room."
  )
  await expect(meter(page)).toHaveAttribute("data-level", "full")

  const create = page.getByRole("button", { name: "New document" })
  await expect(create).toHaveAttribute("aria-disabled", "true")
  await create.hover({ force: true })
  await expect(page.getByRole("tooltip")).toHaveText(
    "Storage is full. Delete a document to make room."
  )
  // Under the button and past it, as drawn (12n).
  expect(
    await page.locator("[data-slot=tooltip-content]").boundingBox()
  ).toMatchObject({ y: 108, height: 28 })
  await create.click({ force: true })
  await create.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("dialog")).toHaveCount(0)

  await card(page, "Koi").hover()
  await page.getByRole("button", { name: "More actions for Koi" }).click()
  const copy = page.getByRole("menuitem", { name: /^Duplicate/ })
  await expect(copy).toHaveText("Duplicate · storage full")
  await expect(copy).toHaveAttribute("aria-disabled", "true")
  await copy.click({ force: true })
  await expect(page.getByRole("menu")).toBeVisible()
  await page.keyboard.press("Escape")

  await card(page, "Koi").focus()
  await page.keyboard.press("ControlOrMeta+d")
  await expect(
    page.getByText("Storage is full. Delete a document to make room.")
  ).toBeVisible()
  expect(account.named("documents:duplicate")).toHaveLength(0)

  // What is already made can still be renamed, deleted and opened.
  await page.keyboard.press("F2")
  await page.keyboard.type("Carp")
  await page.keyboard.press("Enter")
  await expect(card(page, "Carp")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/d\/d3$/)
})

test("deleting a document lowers the figure at once", async ({ page }) => {
  let bytes = 5e9
  await storing(page, () => bytes, {
    answers: { "documents:remove": () => void (bytes = 4e9) },
  })
  await expect(meter(page)).toHaveAttribute("data-level", "full")
  await card(page, "Koi").focus()
  await page.keyboard.press("Backspace")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Enter")
  await expect(meter(page)).toHaveText("4 GB of 5 GB used")
  await expect(
    page.getByRole("button", { name: "New document" })
  ).not.toHaveAttribute("aria-disabled")
})

test("an account from before the count is counted, its place held meanwhile", async ({
  page,
}) => {
  let counted = false
  const account = await library(page, {
    answers: {
      "storage:usage": () => ({ bytes: counted ? 2.5e9 : 0, counted }),
    },
  })
  await expect(page.getByText("5 documents")).toBeVisible()
  await expect
    .poll(() => account.named("storage:count").length)
    .toBeGreaterThan(0)
  await expect(meter(page)).toHaveCount(0)

  counted = true
  await account.update()
  await expect(meter(page)).toHaveText("2.5 GB of 5 GB used")
})

test("an empty library has all its room, under what it says", async ({
  page,
}) => {
  await library(page, { documents: [] })
  await expect(meter(page)).toHaveText("Nothing stored yet · 5 GB free")
  expect((await meter(page).locator("svg").boundingBox())!.y).toBe(836)

  // A short window scrolls to it rather than laying it over the button.
  await page.setViewportSize({ width: 390, height: 560 })
  const button = page.getByRole("button", { name: "New document" }).last()
  const under = (await button.boundingBox())!
  expect((await meter(page).boundingBox())!.y).toBeGreaterThan(
    under.y + under.height
  )
})

test("an account that will not say what it keeps has no meter", async ({
  page,
}) => {
  await library(page, { answers: { "storage:usage": refuse } })
  await expect(page.getByText("5 documents")).toBeVisible()
  await expect(meter(page)).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "New document" })
  ).not.toHaveAttribute("aria-disabled")
})
