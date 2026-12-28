import { readFile } from "node:fs/promises"

import type { Download, Page } from "@playwright/test"

import { expect, showLayers, test } from "./studio-test"

/**
 * The card at the top right (app redesign code 33): the painting as a file,
 * and as a link. Signed in on the harness and its fake account, signed out on
 * the studio itself. What an SVG keeps of a stroke is vector-brush.spec.ts's,
 * and a backup's way back in document-card.spec.ts's.
 */

test.use({ viewport: { width: 1440, height: 900 } })

const HARNESS = "http://127.0.0.1:3101/tests/harness/studio.html"

const trigger = (page: Page) =>
  page.getByRole("button", { name: "Share & export", exact: true })
const card = (page: Page) =>
  page.getByRole("dialog", { name: "Share & export", exact: true })
const button = (page: Page, name: string | RegExp) =>
  card(page).getByRole("button", { name, exact: true })
const radio = (page: Page, name: string) =>
  card(page).getByRole("radio", { name, exact: true })
const tab = (page: Page, name: string) =>
  card(page).getByRole("tab", { name, exact: true })
const progress = (page: Page) =>
  card(page).getByRole("progressbar", { name: "Exporting" })

async function openStudio(page: Page, at = HARNESS) {
  await page.goto(at)
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

async function openCard(page: Page) {
  await trigger(page).click()
  await expect(card(page)).toBeVisible()
  // Where it stays, once it has grown to it.
  await expect(card(page)).toHaveCSS("opacity", "1")
}

/** What pressing a button of the card downloads. */
async function saved(page: Page, name: string): Promise<Download> {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button(page, name).click(),
  ])
  return file
}

const bytesOf = async (file: Download) => await readFile(await file.path())

/** What a picture measures, read as the browser that made it reads one. */
async function pixelsOf(page: Page, file: Download) {
  const data = (await bytesOf(file)).toString("base64")
  return await page.evaluate(async (data) => {
    const response = await fetch(`data:application/octet-stream;base64,${data}`)
    const { width, height } = await createImageBitmap(await response.blob())
    return `${width} × ${height}`
  }, data)
}

/** Holds every picture at its last step, until it is let go or made to fail. */
async function holdEncoder(page: Page) {
  await page.evaluate(() => {
    const encode = OffscreenCanvas.prototype.convertToBlob
    const held: ((message?: string) => void)[] = []
    OffscreenCanvas.prototype.convertToBlob = async function (options) {
      const failure = await new Promise<string | undefined>((resolve) =>
        held.push(resolve)
      )
      if (failure !== undefined) throw new Error(failure)
      return await encode.call(this, options)
    }
    Object.assign(window, {
      letGo: (failure?: string) => held.shift()!(failure),
    })
  })
  return (failure?: string) =>
    page.evaluate(
      (failure) =>
        (window as unknown as { letGo(failure?: string): void }).letGo(failure),
      failure
    )
}

/** Every file the page saves from here on, by name. */
function downloads(page: Page) {
  const names: string[] = []
  page.on("download", (file) => names.push(file.suggestedFilename()))
  return names
}

test.describe("the card", () => {
  test("opens under its button and only ever grows down", async ({ page }) => {
    await openStudio(page)
    await trigger(page).hover()
    await expect(page.getByRole("tooltip")).toContainText("Share & export")
    await openCard(page)
    await expect(page.getByRole("tooltip")).toHaveCount(0)

    const under = (await trigger(page).boundingBox())!
    const first = (await card(page).boundingBox())!
    expect(first.width).toBe(340)
    expect(first.y - (under.y + under.height)).toBe(8)
    const heights = new Set([first.height])
    const stays = async () => {
      const box = (await card(page).boundingBox())!
      expect([box.x, box.y, box.width]).toEqual([first.x, first.y, 340])
      heights.add(box.height)
    }
    for (const format of ["JPEG", "SVG", "Velura backup"]) {
      await radio(page, format).click()
      await stays()
    }
    await tab(page, "Share link").click()
    await stays()
    expect(heights.size).toBeGreaterThan(3)
  })

  test("its shortcut opens it whatever is in the way, and closes it", async ({
    page,
  }) => {
    // The top edge out of sight, as it is until someone pins it.
    await page.addInitScript(() =>
      localStorage.setItem("velura.edges", JSON.stringify([]))
    )
    await openStudio(page)
    await page.keyboard.press("ControlOrMeta+Shift+E")
    await expect(card(page)).toBeVisible()
    await expect(trigger(page)).toBeInViewport()
    await page.keyboard.press("ControlOrMeta+Shift+E")
    await expect(card(page)).toHaveCount(0)

    await page.keyboard.press("f")
    await expect(
      page.getByRole("status").filter({ hasText: "Zen" })
    ).toBeVisible()
    await page.keyboard.press("ControlOrMeta+Shift+E")
    await expect(card(page)).toBeVisible()
    await expect(
      page.getByRole("status").filter({ hasText: "Zen" })
    ).toHaveCount(0)
    await page.keyboard.press("Escape")
    await expect(card(page)).toHaveCount(0)
  })

  test("the layer sheet makes way for it", async ({ page }) => {
    await openStudio(page)
    await showLayers(page)
    await page.keyboard.press("ControlOrMeta+Shift+E")
    await expect(card(page)).toBeVisible()
    await expect(page.getByRole("region", { name: "Layers" })).toBeHidden()
  })

  test("a stroke puts it away and paints", async ({ page }) => {
    await openStudio(page)
    await openCard(page)
    await page.mouse.move(600, 600)
    await page.mouse.down()
    await page.mouse.move(800, 600, { steps: 8 })
    await page.mouse.up()
    await expect(card(page)).toHaveCount(0)
    await expect(
      page.getByRole("button", { name: "Undo", exact: true })
    ).toBeEnabled()
  })

  test("keeps what was chosen, and opens on Export", async ({ page }) => {
    await openStudio(page)
    await openCard(page)
    await radio(page, "JPEG").click()
    await radio(page, "2×").click()
    await tab(page, "Share link").click()
    await page.keyboard.press("Escape")
    await expect(card(page)).toHaveCount(0)
    await openCard(page)
    await expect(tab(page, "Export")).toHaveAttribute("aria-selected", "true")
    await expect(radio(page, "JPEG")).toBeChecked()
    await expect(radio(page, "2×")).toBeChecked()
  })
})

test.describe("a file", () => {
  test("each format has the painting's name, less what no file can have", async ({
    page,
  }) => {
    await openStudio(page)
    await page.evaluate(() => window.fakeDocument.rename("Winter branch 1/2"))
    await openCard(page)
    for (const [format, extension, starts] of [
      ["PNG", "png", "\x89PNG"],
      ["JPEG", "jpg", "\xff\xd8"],
      ["SVG", "svg", "<"],
      ["Velura backup", "velura", "PK"],
    ]) {
      await radio(page, format).click()
      await expect(card(page)).toContainText(`Winter branch 1-2.${extension}`)
      // Only a picture has a size of its own.
      const pictures = format === "PNG" || format === "JPEG"
      await expect(radio(page, "2×")).toHaveCount(pictures ? 1 : 0)
      const file = await saved(page, `Export ${format}`)
      expect(file.suggestedFilename()).toBe(`Winter branch 1-2.${extension}`)
      const text = (await bytesOf(file)).toString("latin1")
      expect(text.slice(0, starts.length)).toBe(starts)
      await expect(card(page)).toContainText(/Downloaded · [\d.]+ [KM]B/)
    }
  })

  test("a picture has exactly the pixels its size says", async ({ page }) => {
    await openStudio(page, `${HARNESS}?size=301x201`)
    await openCard(page)
    for (const format of ["PNG", "JPEG"]) {
      await radio(page, format).click()
      for (const [scale, pixels] of [
        ["½×", "151 × 101"],
        ["1×", "301 × 201"],
        ["2×", "602 × 402"],
      ]) {
        await radio(page, scale).click()
        await expect(card(page)).toContainText(`${pixels} px`)
        const file = await saved(page, `Export ${format}`)
        expect(await pixelsOf(page, file)).toBe(pixels)
        await expect(button(page, "Export again")).toBeVisible()
      }
    }
  })

  test("a size over the canvas's limit can't be had, and says why", async ({
    page,
  }) => {
    await openStudio(page, `${HARNESS}?size=4100x300`)
    await openCard(page)
    await expect(radio(page, "2×")).toBeDisabled()
    await radio(page, "2×").hover()
    await expect(page.getByRole("tooltip")).toHaveText(
      "Too large8192 px a side at most"
    )
    await radio(page, "2×").click({ force: true })
    await expect(radio(page, "1×")).toBeChecked()
    // Nor do the arrows, which choose as they go, come to rest on it.
    await radio(page, "1×").press("ArrowRight")
    await expect(radio(page, "2×")).not.toBeChecked()
    await expect(card(page)).not.toContainText("8200 ×")
  })

  test("a JPEG says about how large it will be, by its quality", async ({
    page,
  }) => {
    await openStudio(page)
    await page.mouse.move(400, 400)
    await page.mouse.down()
    await page.mouse.move(900, 600, { steps: 12 })
    await page.mouse.up()
    await openCard(page)
    await radio(page, "JPEG").click()
    const quality = card(page).getByRole("slider", { name: "Quality" })
    await expect(quality).toHaveAttribute("aria-valuenow", "85")
    const about = async () => {
      const line = card(page).getByText(/about [\d.]+ KB/)
      return Number(/about ([\d.]+) KB/.exec((await line.textContent())!)![1])
    }
    await expect(card(page)).toContainText(/85% {2}· {2}about/)
    const first = await about()
    // A picture this small is weighed whole, so the guess is the file.
    await saved(page, "Export JPEG")
    await expect(card(page)).toContainText(`Downloaded · ${first} KB`)

    await quality.press("Home")
    await expect(card(page)).toContainText("10%")
    await expect.poll(about).toBeLessThan(first)
  })

  test("holds its choices while it is made, and can be given up", async ({
    page,
  }) => {
    await openStudio(page)
    const files = downloads(page)
    const letGo = await holdEncoder(page)
    await openCard(page)
    await button(page, "Export PNG").click()
    await expect(card(page)).toContainText("Exporting Harness… 66%")
    await expect(progress(page)).toHaveAttribute("aria-valuenow", "66")
    // The keyboard is on what it pressed, which gives it up now.
    await expect(button(page, "Cancel")).toBeFocused()
    // Dimmed and out of reach, all but the button.
    await expect(card(page).locator("[inert]")).toHaveCount(3)
    await radio(page, "SVG").click({ force: true })
    await expect(radio(page, "PNG")).toBeChecked()

    await button(page, "Cancel").click()
    await expect(progress(page)).toHaveCount(0)
    await expect(card(page).locator("[inert]")).toHaveCount(0)
    await expect(card(page)).toContainText("Harness.png")
    // What it was making comes to nothing, and is not waited for.
    await letGo()
    await button(page, "Export PNG").click()
    await expect(progress(page)).toHaveAttribute("aria-valuenow", "66")
    await letGo()
    await expect(button(page, "Export again")).toBeVisible()
    expect(files).toEqual(["Harness.png"])
  })

  test("says how large it came out until something else is chosen", async ({
    page,
  }) => {
    await openStudio(page)
    await openCard(page)
    const { length } = await bytesOf(await saved(page, "Export PNG"))
    const size = `${Math.max(1, Math.round(length / 1000))} KB`
    await expect(card(page)).toContainText(`Downloaded · ${size}`)
    await saved(page, "Export again")
    await radio(page, "½×").click()
    await expect(button(page, "Export PNG")).toBeVisible()
    await expect(card(page)).not.toContainText("Downloaded")
  })

  test("a fault is said in the card, and can be tried again", async ({
    page,
  }) => {
    await openStudio(page)
    const letGo = await holdEncoder(page)
    await openCard(page)
    for (const [fault, said] of [
      ["", "The file could not be created."],
      ["Out of memory.", "Out of memory."],
    ]) {
      await button(page, /Export PNG|Try again/).click()
      await expect(progress(page)).toHaveAttribute("aria-valuenow", "66")
      await letGo(fault)
      await expect(card(page).getByRole("alert")).toHaveText(said)
    }
    await button(page, "Try again").click()
    await expect(progress(page)).toHaveAttribute("aria-valuenow", "66")
    const file = page.waitForEvent("download")
    await letGo()
    await file
    await expect(card(page).getByRole("alert")).toHaveCount(0)
  })

  test("goes on with the card closed, and a fault is still said", async ({
    page,
  }) => {
    await openStudio(page)
    const letGo = await holdEncoder(page)
    await openCard(page)
    await button(page, "Export PNG").click()
    await expect(progress(page)).toHaveAttribute("aria-valuenow", "66")
    await page.keyboard.press("Escape")
    await expect(card(page)).toHaveCount(0)
    // Looked in on, it is still at it.
    await openCard(page)
    await expect(progress(page)).toHaveAttribute("aria-valuenow", "66")
    await page.keyboard.press("Escape")
    await expect(card(page)).toHaveCount(0)
    const file = page.waitForEvent("download")
    await letGo()
    expect((await file).suggestedFilename()).toBe("Harness.png")

    // Opened again, the card says nothing of that one.
    await openCard(page)
    await button(page, "Export PNG").click()
    await expect(progress(page)).toHaveAttribute("aria-valuenow", "66")
    await page.keyboard.press("Escape")
    await expect(card(page)).toHaveCount(0)
    await letGo("")
    await expect(page.getByText("The file could not be created.")).toBeVisible()
  })

  test("an SVG takes paint as pictures, or leaves it out", async ({ page }) => {
    await openStudio(page)
    await page.mouse.move(400, 400)
    await page.mouse.down()
    await page.mouse.move(900, 600, { steps: 12 })
    await page.mouse.up()
    await openCard(page)
    await radio(page, "SVG").click()
    const drawn = async (name: string) =>
      (await bytesOf(await saved(page, name))).toString()
    await expect(card(page)).toContainText("Paint layers go in as pictures")
    expect(await drawn("Export SVG")).toContain("<image")
    await radio(page, "Leave out").click()
    await expect(card(page)).toContainText("Paint layers are left out")
    expect(await drawn("Export SVG")).not.toContain("<image")
  })

  test("Keep brush settings is where 27a has it, its knob lighter in dark", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" })
    await openStudio(page)
    await openCard(page)
    await radio(page, "SVG").click()
    const keep = card(page).getByRole("switch", { name: "Keep brush settings" })
    const top = (await card(page).boundingBox())!.y
    expect((await keep.boundingBox())!.y - top).toBe(389)
    const knob = keep.locator("[data-slot=switch-thumb]")
    await expect(knob).toHaveCSS("background-color", "rgb(168, 160, 148)")
    // On, it is the shared one: paper on an ink pill.
    await keep.click()
    await expect(knob).toHaveCSS("background-color", "rgb(36, 34, 31)")
  })
})

test.describe("a link", () => {
  const field = (page: Page) =>
    card(page).getByRole("textbox", { name: "Share link" })

  async function openLink(page: Page) {
    await openCard(page)
    await tab(page, "Share link").click()
  }

  test("is made, copied and ended", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await openStudio(page)
    await openLink(page)
    await expect(card(page)).toContainText(
      "Make an unlisted link to Harness. Anyone with it sees the latest synced picture, never your layers, and can’t change anything."
    )
    await expect(card(page)).toContainText("Not shared")
    await expect(field(page)).toHaveAttribute("placeholder", "No link yet")
    await expect(button(page, "Revoke link")).toBeDisabled()

    await page.evaluate(() => window.fakeShareLink.setHolding(true))
    await button(page, "Create link").press("Enter")
    await expect(button(page, "Creating…")).toBeDisabled()
    await page.evaluate(() => window.fakeShareLink.setHolding(false))
    await expect(field(page)).toHaveValue("127.0.0.1:3101/s/k7Qm2xP9wR")
    await expect(card(page)).toContainText(/Shared today \d/)

    // The keyboard is where it was, on what is next.
    await expect(button(page, "Copy")).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(button(page, "Copied")).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "http://127.0.0.1:3101/s/k7Qm2xP9wR"
    )
    await expect(button(page, "Copy")).toBeVisible()

    await button(page, "Revoke link").press("Enter")
    await expect(card(page)).toContainText(
      "The link stops working for everyone who has it."
    )
    await expect(button(page, "Revoke")).toBeFocused()
    await button(page, "Keep").press("Enter")
    await expect(button(page, "Revoke link")).toBeFocused()
    // Escape is for the question first, and then for the card.
    await page.keyboard.press("Enter")
    await page.keyboard.press("Escape")
    await expect(button(page, "Revoke link")).toBeFocused()
    await page.keyboard.press("Enter")
    await page.keyboard.press("Enter")
    await expect(card(page)).toContainText("Not shared")
    await expect(field(page)).toHaveValue("")
    await expect(button(page, "Create link")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(card(page)).toHaveCount(0)
  })

  test("one that could not be made or ended says so", async ({ page }) => {
    await openStudio(page)
    await openLink(page)
    const alert = card(page).getByRole("alert")
    await page.evaluate(() => window.fakeShareLink.setFailing(true))
    await button(page, "Create link").click()
    await expect(alert).toHaveText("The link could not be created.")
    // A reason of the account's own is said in its words.
    await page.evaluate(() =>
      window.fakeShareLink.setFailing("This painting is still syncing.")
    )
    await button(page, "Try again").click()
    await expect(alert).toHaveText("This painting is still syncing.")
    await page.evaluate(() => window.fakeShareLink.setFailing(false))
    await button(page, "Try again").click()
    await expect(button(page, "Copy")).toBeVisible()
    await expect(alert).toHaveCount(0)

    await page.evaluate(() => window.fakeShareLink.setFailing(true))
    await button(page, "Revoke link").click()
    await button(page, "Revoke").click()
    await expect(alert).toHaveText("Not revoked. The link still works.")
    await expect(button(page, "Try again")).toBeFocused()
    await expect(field(page)).toHaveValue(/k7Qm2xP9wR$/)
    await page.evaluate(() => window.fakeShareLink.setFailing(false))
    await button(page, "Try again").click()
    await expect(card(page)).toContainText("Not shared")
  })

  test("one made or ended elsewhere is followed", async ({ page }) => {
    await openStudio(page)
    await openLink(page)
    await page.evaluate(() =>
      window.fakeShareLink.set({
        token: "fromLibrary",
        createdAt: new Date(2020, 2, 4).getTime(),
      })
    )
    await expect(field(page)).toHaveValue("127.0.0.1:3101/s/fromLibrary")
    await expect(card(page)).toContainText(/Shared .*2020/)
    // Ended there while it is asked about here, there is nothing to ask.
    await button(page, "Revoke link").click()
    await page.evaluate(() => window.fakeShareLink.set(null))
    await expect(card(page)).toContainText("Not shared")
    await expect(button(page, "Keep")).toHaveCount(0)
  })

  test("needs a connection, all but for copying it", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await openStudio(page)
    await openLink(page)
    await context.setOffline(true)
    await expect(card(page)).toContainText("Offline. Links need a connection.")
    await expect(button(page, "Create link")).toBeDisabled()
    await button(page, "Create link").hover()
    await expect(page.getByRole("tooltip")).toHaveText(
      "You’re offlineconnect to create a link"
    )
    await page.evaluate(() =>
      window.fakeShareLink.set({ token: "kept", createdAt: Date.now() })
    )
    await button(page, "Copy").click()
    await expect(button(page, "Copied")).toBeVisible()
    await expect(button(page, "Revoke link")).toBeDisabled()
    await context.setOffline(false)
    await expect(button(page, "Revoke link")).toBeEnabled()
  })

  test("signed out, there is a way to sign in instead", async ({ page }) => {
    await openStudio(page, "/")
    await openLink(page)
    await expect(card(page)).toContainText(
      "Signed out. Links belong to your account."
    )
    await expect(button(page, "Create link")).toBeDisabled()
    await button(page, "Create link").hover()
    await expect(page.getByRole("tooltip")).toHaveText(
      "Signed outsign in to share"
    )
    // With the painting named, to come back to: sign-in-return.spec.ts.
    await expect(
      card(page).getByRole("link", { name: "Sign in" })
    ).toHaveAttribute("href", /^\/signin\?painting=local-[\da-f-]{36}$/)
  })
})
