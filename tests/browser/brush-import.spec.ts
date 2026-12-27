import { readFileSync } from "node:fs"
import type { Page } from "@playwright/test"

import {
  expect,
  test,
  brushSet,
  currentBrush,
  openBrushEditor,
  openBrushLibrary,
} from "./studio-test"
import { PNG } from "pngjs"

/**
 * Importing brushes from Krita and GIMP (brush library 07), and the editor's
 * Scatter and Colour sections.
 *
 * The files are built here rather than committed, as the unit fixtures are:
 * a `.kpp` is a PNG with the preset in a `tEXt` chunk, and a `.gih` is a
 * header line and GIMP brushes back to back. What is claimed is what an
 * artist would see: the brush arrives in their library, says what it lost,
 * and paints.
 */

function words(...values: number[]): Buffer {
  const out = Buffer.alloc(values.length * 4)
  values.forEach((value, i) => out.writeUInt32BE(value, i * 4))
  return out
}

function kpp(engine: string, ...params: string[]): Buffer {
  const xml = `<Preset name="b)_Imported_Round" paintopid="${engine}">${params.join("")}</Preset>`
  const chunk = (type: string, data: Buffer) =>
    Buffer.concat([
      words(data.length),
      Buffer.from(type),
      data,
      Buffer.alloc(4),
    ])
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("tEXt", Buffer.from(`preset\0${xml}`, "latin1")),
    chunk("IEND", Buffer.alloc(0)),
  ])
}

/** A greyscale GIMP brush: a filled disc, ink where it is 255. */
function gbr(name: string, size: number): Buffer {
  const label = Buffer.from(`${name}\0`)
  const pixels = Buffer.alloc(size * size)
  const centre = (size - 1) / 2
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (Math.hypot(x - centre, y - centre) <= size / 2 - 1)
        pixels[y * size + x] = 255
  return Buffer.concat([
    words(28 + label.length, 2, size, size, 1),
    Buffer.from("GIMP"),
    words(30),
    label,
    pixels,
  ])
}

function gih(name: string, cells: Buffer[]): Buffer {
  return Buffer.concat([
    Buffer.from(
      `${name}\n${cells.length} ncells:${cells.length} sel0:random\n`
    ),
    ...cells,
  ])
}

async function openLibrary(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await openBrushLibrary(page)
  await expect(page.getByTestId("brush-library")).toBeVisible()
}

/** Where the browser's own picker puts what was chosen. */
const picked = (page: Page) =>
  page.getByTestId("brush-library").locator("input[type=file]")

async function importFiles(
  page: Page,
  files: { name: string; buffer: Buffer }[]
) {
  await picked(page).setInputFiles(
    files.map((file) => ({ ...file, mimeType: "application/octet-stream" }))
  )
}

const importReport = (page: Page) =>
  page.getByRole("region", { name: "Import report" })

const adaptOption = (page: Page) =>
  page.getByTestId("brush-library").getByRole("checkbox", {
    name: "Adapt Krita presets to watercolour",
  })

/** Closes the library, whatever an Escape would do first. */
async function leaveLibrary(page: Page) {
  const library = page.getByTestId("brush-library")
  if (await library.isVisible())
    await library.getByRole("button", { name: "Close", exact: true }).click()
  await expect(library).toHaveCount(0)
}

/** Paints one stroke across the canvas and says whether it left a mark. */
async function paintsAMark(page: Page) {
  await leaveLibrary(page)
  const canvas = page.locator("canvas").first()
  const box = (await canvas.boundingBox())!
  const before = await canvas.screenshot()
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + 80, y)
  await page.mouse.down()
  await page.mouse.move(box.x + 260, y + 30, { steps: 25 })
  await page.mouse.up()
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled()
  await expect(async () => {
    expect(await canvas.screenshot()).not.toEqual(before)
  }).toPass()
}

test("watercolour adaptation is opt-in, keeps its value, and paints a real Krita preset as fluid", async ({
  page,
}) => {
  await openLibrary(page)
  const adapt = adaptOption(page)
  await expect(adapt).not.toBeChecked()
  await adapt.check()
  // The browser's cancellation event must not clear the artist's choice.
  await picked(page).dispatchEvent("cancel")
  await expect(adapt).toBeChecked()
  await importFiles(page, [
    {
      name: "watercolour.kpp",
      buffer: readFileSync(
        new URL("../fixtures/krita-watercolour.kpp", import.meta.url)
      ),
    },
  ])
  const report = importReport(page)
  await expect(report).toContainText(
    "Adapted to Velura watercolour using wash defaults; source appearance may differ."
  )
  await expect(report).not.toContainText("Everything carried over.")
  await expect(adapt).toBeChecked()
  await leaveLibrary(page)
  const editor = await openBrushEditor(page)
  await editor.getByRole("tab", { name: "Rendering" }).click()
  await expect(editor.getByRole("switch", { name: /^Fluid / })).toBeChecked()
  await expect(editor.getByRole("switch", { name: /^Wet/ })).toHaveCount(0)
  await expect(
    editor.getByRole("slider", { name: "Water", exact: true })
  ).toHaveAttribute("aria-valuenow", "0.6")
  await editor.getByRole("button", { name: "Close brush editor" }).click()
  await paintsAMark(page)
})

test("a Krita preset is imported, reports what it lost, and paints", async ({
  page,
}) => {
  await openLibrary(page)
  await importFiles(page, [
    {
      name: "b)_Imported_Round.kpp",
      buffer: kpp(
        "paintbrush",
        `<param type="string" name="brush_definition"><![CDATA[<Brush type="auto_brush" spacing="0.1"><MaskGenerator diameter="24" hfade="0.8" vfade="0.8" type="circle"/></Brush>]]></param>`,
        `<param type="internal" name="HorizontalMirrorEnabled">true</param>`
      ),
    },
  ])
  const report = importReport(page)
  await expect(report.getByText("Imported 1 brush")).toBeVisible()
  await expect(report.getByText("Imported Round")).toBeVisible()
  await expect(report.getByText("mirroring")).toBeVisible()

  // Shelved in the artist's own library, and already in the hand.
  const library = page.getByTestId("brush-library")
  await expect(brushSet(page, "Imported")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(
    library.getByRole("button", { name: "Paint with Imported Round" })
  ).toHaveAttribute("aria-pressed", "true")
  // By attribute: the library is open, and modal, so the rail is hidden
  // from the accessibility tree.
  await expect(
    page.locator('button[aria-label="Choose brush: Imported Round"]')
  ).toBeVisible()
  await paintsAMark(page)
})

test("a colour-smudge preset imports as wet, reports dropped settings, and mixes paint", async ({
  page,
}) => {
  await openLibrary(page)
  await paintsAMark(page)
  const canvas = page.locator("canvas").first()
  await openBrushLibrary(page)
  const xml = readFileSync(
    new URL("../fixtures/krita-colour-smudge.xml", import.meta.url),
    "utf8"
  )
  const params = xml.match(/<param[\s\S]*?<\/param>/g)!
  await importFiles(page, [
    { name: "wet-mixer.kpp", buffer: kpp("colorsmudge", ...params) },
  ])
  const report = importReport(page)
  for (const option of [
    "smudge radius option",
    "smearing/dulling mode switch",
    "overlay mode",
  ])
    await expect(report).toContainText(option)
  await leaveLibrary(page)
  const editor = await openBrushEditor(page)
  await editor.getByRole("tab", { name: "Rendering" }).click()
  await expect(editor.getByRole("switch", { name: /Wet/ })).toBeChecked()
  await expect(editor.getByRole("slider", { name: "Pickup" })).toHaveAttribute(
    "aria-valuenow",
    "0.6"
  )
  await expect(
    editor.getByRole("slider", { name: "Flow (colour laid)", exact: true })
  ).toHaveAttribute("aria-valuenow", "0.3")
  await editor.getByRole("button", { name: "Close brush editor" }).click()
  // White laid across the earlier black stroke must carry some of its paint.
  await page.getByRole("button", { name: "Colour", exact: true }).click()
  const hex = page.getByRole("textbox", { name: "Hex colour" })
  await hex.fill("#ffffff")
  await hex.press("Enter")
  await page.getByRole("button", { name: "Colour", exact: true }).click()
  const box = (await canvas.boundingBox())!
  const y = box.y + box.height / 2
  // The canvas fills the viewport; compare paint pixels away from its rails.
  const paintPixels = async () => {
    const image = PNG.sync.read(await canvas.screenshot())
    const rows: Buffer[] = []
    for (
      let row = Math.floor(image.height / 2) - 40;
      row < image.height / 2 + 60;
      row++
    )
      rows.push(
        image.data.subarray(
          (row * image.width + 70) * 4,
          (row * image.width + 320) * 4
        )
      )
    return Buffer.concat(rows)
  }
  const ground = await paintPixels()
  const draw = async () => {
    await page.mouse.move(box.x + 90, y)
    await page.mouse.down()
    await page.mouse.move(box.x + 280, y + 30, { steps: 25 })
    await page.mouse.up()
    await page.mouse.move(0, 0)
  }
  await draw()
  await expect(async () =>
    expect((await paintPixels()).equals(ground)).toBe(false)
  ).toPass()
  const mixed = await paintPixels()
  await page.getByRole("button", { name: "Undo", exact: true }).click()
  await expect(async () =>
    expect((await paintPixels()).equals(ground)).toBe(true)
  ).toPass()
  await openBrushEditor(page)
  await editor.getByRole("tab", { name: "Rendering" }).click()
  await editor.getByRole("slider", { name: "Pickup" }).focus()
  await editor.getByRole("slider", { name: "Pickup" }).press("Home")
  await expect(editor.getByRole("slider", { name: "Pickup" })).toHaveAttribute(
    "aria-valuenow",
    "0"
  )
  await editor.getByRole("button", { name: "Close brush editor" }).click()
  await draw()
  // The same colour, flow and path leave different paint with pickup off.
  await expect(async () =>
    expect((await paintPixels()).equals(mixed)).toBe(false)
  ).toPass()
})

test("a GIMP image hose is imported as a tip set and paints", async ({
  page,
}) => {
  await openLibrary(page)
  await importFiles(page, [
    {
      name: "pebbles.gih",
      buffer: gih("Pebbles", [gbr("a", 24), gbr("b", 16)]),
    },
  ])
  await expect(page.getByText("Imported 1 brush")).toBeVisible()
  await expect(
    page.locator('button[aria-label="Choose brush: Pebbles"]')
  ).toBeVisible()
  await paintsAMark(page)

  // The editor shows the imported tip set, picking a frame at random.
  const editor = await openBrushEditor(page)
  await expect(editor.getByRole("combobox", { name: "Tip" })).toHaveText(
    /Pebbles/i
  )
  await expect(
    editor.getByRole("combobox", { name: "Frame selection" })
  ).toContainText("Random")
})

test("a preset for another Krita engine is refused with the reason", async ({
  page,
}) => {
  await openLibrary(page)
  await importFiles(page, [{ name: "smudge.kpp", buffer: kpp("spraybrush") }])
  await expect(importReport(page)).toContainText("Couldn't import smudge.kpp")
  await expect(importReport(page)).toContainText(
    "Only Krita's pixel brush and colour-smudge engines can be imported, not spraybrush."
  )
})

/** The library is as it was before the import. */
async function nothingChanged(page: Page) {
  await expect(brushSet(page, "Imported")).toHaveCount(0)
  await expect(brushSet(page, "Built-in")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(
    page.getByRole("button", { name: "Paint with Pencil", exact: true })
  ).toHaveAttribute("aria-pressed", "true")
}

test("when every file is refused each says why, and the brushes stay as they were", async ({
  page,
}) => {
  await openLibrary(page)
  await importFiles(page, [
    { name: "notes.txt", buffer: Buffer.from("notes") },
    { name: "wet ink.kpp", buffer: Buffer.from("not a png") },
    { name: "chalk.kpp", buffer: Buffer.from("nor this") },
  ])
  const report = importReport(page)
  await expect(report).toContainText("Couldn't import 3 files")
  await expect(report.getByRole("listitem")).toHaveText([
    "notes.txtOnly .kpp, .gbr, .gih or .png files can be imported.",
    "wet ink.kppA .kpp must be a PNG.",
    "chalk.kppA .kpp must be a PNG.",
  ])
  await nothingChanged(page)

  // The report goes first, and the library is still there under it.
  await page.keyboard.press("Escape")
  await expect(report).toHaveCount(0)
  await expect(page.getByTestId("brush-library")).toBeVisible()
})

test("a damaged preset says how to get a whole one", async ({ page }) => {
  await openLibrary(page)
  await importFiles(page, [
    { name: "wet ink.kpp", buffer: Buffer.from("not a png") },
  ])
  const report = importReport(page)
  await expect(report).toContainText("Couldn't import wet ink.kpp")
  await expect(report).toContainText("A .kpp must be a PNG.")
  await expect(report).toContainText(
    "The file may be damaged or only partly downloaded. Export the preset from Krita again and import the new file."
  )
  await expect(
    report.getByRole("button", { name: "Choose other files…" })
  ).toBeVisible()
  await nothingChanged(page)
  await report.getByRole("button", { name: "Dismiss" }).click()
  await expect(report).toHaveCount(0)
})

test("an import that breaks says so, and leaves the brushes as they were", async ({
  page,
}) => {
  await openLibrary(page)
  await page.evaluate(() => {
    Blob.prototype.arrayBuffer = () => Promise.reject(new Error("Gone."))
  })
  await importFiles(page, [{ name: "pebbles.gbr", buffer: gbr("a", 24) }])
  await expect(importReport(page).getByRole("alert")).toContainText(
    "Those files could not be imported."
  )
  await expect(importReport(page)).not.toContainText("Gone.")
  await nothingChanged(page)
})

/** Files go unread until the function this resolves with is called. */
async function holdFiles(page: Page) {
  await page.evaluate(() => {
    const read = Blob.prototype.arrayBuffer
    const held = new Promise<void>((resolve) => {
      window.addEventListener("test:release", () => resolve(), { once: true })
    })
    Blob.prototype.arrayBuffer = async function () {
      await held
      return read.call(this)
    }
  })
  return () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event("test:release"))
    })
}

test("a failed import leaves the artist in the set they went to meanwhile", async ({
  page,
}) => {
  await openLibrary(page)
  const letIn = await holdFiles(page)
  await importFiles(page, [{ name: "notes.txt", buffer: Buffer.from("notes") }])
  await expect(brushSet(page, "Imported")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await brushSet(page, "Favourites").click()
  await letIn()
  await expect(importReport(page)).toContainText("Couldn't import notes.txt")
  await expect(brushSet(page, "Favourites")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
})

test("the watercolour option is one for both libraries, and waits while files come in", async ({
  page,
}) => {
  await openLibrary(page)
  const adapt = adaptOption(page)
  await adapt.check()
  await page.getByRole("radio", { name: "Vector" }).click()
  await expect(adapt).toBeChecked()

  const letIn = await holdFiles(page)
  await importFiles(page, [{ name: "pebbles.gbr", buffer: gbr("Pebbles", 24) }])
  await expect(adapt).toBeDisabled()
  await expect(adapt).toBeChecked()
  // The files are raster brushes, so that is the library they are seen in.
  await expect(page.getByRole("radio", { name: "Raster" })).toBeChecked()

  await letIn()
  await expect(importReport(page)).toContainText("Imported 1 brush")
  await expect(adapt).toBeEnabled()
  await expect(adapt).toBeChecked()
  await expect(brushSet(page, "Imported")).toHaveText("Imported1")
  await leaveLibrary(page)
  await expect(currentBrush(page)).toHaveAccessibleName("Choose brush: Pebbles")
})

async function openEditor(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  return openBrushEditor(page)
}

test("scatter and colour are edited with a live preview", async ({ page }) => {
  const editor = await openEditor(page)
  const preview = editor.getByTestId("brush-preview")

  await editor.getByRole("tab", { name: "Scatter" }).click()
  let before = await preview.screenshot()
  const amount = editor.getByRole("slider", { name: "Scatter amount" })
  await amount.focus()
  for (let press = 0; press < 40; press++) await amount.press("ArrowRight")
  await expect(async () => {
    expect(await preview.screenshot()).not.toEqual(before)
  }).toPass()
  await expect(editor.getByTestId("brush-standing")).toHaveText(
    "Built-in · Edited"
  )

  await editor.getByRole("tab", { name: "Colour" }).click()
  before = await preview.screenshot()
  await editor.getByRole("button", { name: "Vary hue per dab" }).click()
  await expect(async () => {
    expect(await preview.screenshot()).not.toEqual(before)
  }).toPass()
  await expect(
    editor.getByRole("button", { name: "Vary hue per dab" })
  ).toHaveCount(0)
})

test("a scatter mapping with no amount to scale is flagged and converted", async ({
  page,
}) => {
  const editor = await openEditor(page)
  await editor.getByRole("tab", { name: "Dynamics" }).click()
  await editor.getByRole("button", { name: "Add mapping" }).click()
  const last = editor.locator("[data-testid^=mapping-]").last()
  await last.getByRole("combobox", { name: /parameter$/ }).click()
  await page.getByRole("option", { name: "Scatter" }).click()
  await last.getByRole("combobox", { name: /mix$/ }).click()
  await page.getByRole("option", { name: "Adds to it" }).click()

  await editor.getByRole("tab", { name: "Scatter" }).click()
  const flag = editor.getByRole("status").filter({ hasText: "throws nothing" })
  await expect(flag).toBeVisible()
  await flag.getByRole("button", { name: "Convert to an amount" }).click()
  await expect(flag).toHaveCount(0)
  await expect(
    editor.getByRole("slider", { name: "Scatter amount" })
  ).not.toHaveAttribute("aria-valuenow", "0")
})
