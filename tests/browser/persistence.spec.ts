import { expect, test, type Page } from "@playwright/test"

/**
 * Local persistence, through the same seams the artist drives.
 *
 * The claim is not that a manifest round-trips — that is settled in unit tests
 * against an in-memory blob store — but that pixels which have been through
 * GPU textures, half-float tile blobs and the browser's own filesystem come
 * back to the tab byte for byte, without an account and without a save button.
 */

declare global {
  interface Window {
    /** What the engine said about work it could not keep. */
    restoreErrors: string[]
  }
}

const WIDTH = 200
const HEIGHT = 120

/** A point the test stroke passes through, inside the seeded scene. */
const MARKED = { x: 20, y: 10 }

type Image = { width: number; data: number[] }

async function openDocument(
  page: Page,
  documentId: string,
  size: { width: number; height: number } = { width: WIDTH, height: HEIGHT }
) {
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, id]) => {
      window.restoreErrors = []
      window.remountEngine({
        persistence: {
          documentId: id as string,
          onError: (error: unknown) => window.restoreErrors.push(String(error)),
        },
      })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      const snapshot = window.engine.getSnapshot()
      if (snapshot.status !== "ready")
        throw new Error(snapshot.error ?? `Engine is ${snapshot.status}.`)
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
    },
    [size.width, size.height, documentId] as const
  )
  const box = (await page.locator("canvas").boundingBox())!
  return { x: box.x, y: box.y }
}

async function painted(page: Page): Promise<Image> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  )
  return page.evaluate(async () => {
    const pixels = await window.engine.readPixels()
    return { width: pixels.width, data: Array.from(pixels.data) }
  })
}

async function paint(page: Page, origin: { x: number; y: number }, y: number) {
  const before = await page.evaluate(() => window.engine.historyUsage().steps)
  await page.mouse.move(origin.x + 10, origin.y + y)
  await page.mouse.down()
  await page.mouse.move(origin.x + 30, origin.y + y, { steps: 20 })
  await page.mouse.up()
  await page.waitForFunction(
    (steps) => window.engine.historyUsage().steps > steps,
    before
  )
}

const channel = (image: Image, at: { x: number; y: number }, index: number) =>
  image.data[(at.y * image.width + at.x) * 4 + index]

const isInk = (image: Image, at: { x: number; y: number }) =>
  channel(image, at, 0) < 128 &&
  channel(image, at, 1) < 128 &&
  channel(image, at, 2) < 128

/** A fresh id per test: OPFS outlives the page, which is the whole point. */
const newId = () => `doc-${Math.random().toString(36).slice(2)}`

test("a document reopens with its pixels after the tab is gone", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openDocument(page, documentId)
  await paint(page, origin, MARKED.y)
  const marked = await painted(page)
  expect(isInk(marked, MARKED)).toBe(true)
  await page.evaluate(() => window.engine.save())

  // No dispose, no unload handler: the tab simply stops existing.
  await page.reload()
  await page.waitForFunction(() => !!window.engine)
  await openDocument(page, documentId)
  expect(await painted(page)).toEqual(marked)
})

test("layers come back with the stack they were left in", async ({ page }) => {
  const documentId = newId()
  const origin = await openDocument(page, documentId)
  await page.evaluate(() => window.engine.dispatch({ type: "addLayer" }))
  await paint(page, origin, 40)
  await page.evaluate(() =>
    window.engine.dispatch({
      type: "setLayer",
      id: window.engine.getSnapshot().activeLayerId,
      opacity: 0.5,
    })
  )
  const marked = await painted(page)
  const stack = await page.evaluate(() => {
    const snapshot = window.engine.getSnapshot()
    return {
      ids: snapshot.layers.map((layer) => layer.id),
      active: snapshot.activeLayerId,
    }
  })
  await page.evaluate(() => window.engine.save())

  await page.reload()
  await page.waitForFunction(() => !!window.engine)
  await openDocument(page, documentId)
  expect(
    await page.evaluate(() => {
      const snapshot = window.engine.getSnapshot()
      return {
        ids: snapshot.layers.map((layer) => layer.id),
        active: snapshot.activeLayerId,
      }
    })
  ).toEqual(stack)
  expect(await painted(page)).toEqual(marked)
})

test("pixels saved under a layer the stack lost still show when reopened", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openDocument(page, documentId)
  const added = await page.evaluate(async () => {
    await window.engine.dispatch({ type: "addLayer" })
    return window.engine.getSnapshot().activeLayerId
  })
  await paint(page, origin, 40)
  const marked = await painted(page)
  await page.evaluate(() => window.engine.save())

  await page.reload()
  await page.waitForFunction(() => !!window.engine)
  // A document whose history and tree disagreed when it was saved: the
  // painted layer's tiles are on disk, and the stack beside them does not
  // name it.
  await page.evaluate(([id, layer]) => window.strandLayer(id, layer), [
    documentId,
    added,
  ] as const)
  await openDocument(page, documentId)
  expect(await painted(page)).toEqual(marked)
  expect(
    await page.evaluate(() =>
      window.engine.getSnapshot().layers.map((layer) => layer.id)
    )
  ).toContain(added)
  expect(await page.evaluate(() => window.restoreErrors)).toEqual([])
})

test("a completed stroke is durable without any save being asked for", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openDocument(page, documentId)
  await paint(page, origin, MARKED.y)
  const marked = await painted(page)
  // The stroke ended; nothing else is called. What is on disk is whatever the
  // commit itself put there.
  await page.waitForFunction(
    (id) =>
      navigator.storage
        .getDirectory()
        .then((root) => root.getDirectoryHandle("velura"))
        .then((dir) => dir.getFileHandle(encodeURIComponent(`documents/${id}`)))
        .then(() => true)
        .catch(() => false),
    documentId
  )

  await page.reload()
  await page.waitForFunction(() => !!window.engine)
  await openDocument(page, documentId)
  expect(await painted(page)).toEqual(marked)
})

test("an unknown document opens on a fresh canvas", async ({ page }) => {
  const origin = await openDocument(page, newId())
  const scene = await painted(page)
  expect(isInk(scene, MARKED)).toBe(false)
  await paint(page, origin, MARKED.y)
  expect(isInk(await painted(page), MARKED)).toBe(true)
})

test("a document keeps its stored size when opened in a smaller window", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openDocument(page, documentId)
  await paint(page, origin, MARKED.y)
  const marked = await painted(page)
  await page.evaluate(() => window.engine.save())

  // The same document in a smaller window keeps its authored extent.
  await page.reload()
  await page.waitForFunction(() => !!window.engine)
  const narrow = await openDocument(page, documentId, {
    width: WIDTH / 2,
    height: HEIGHT,
  })
  expect(isInk(await painted(page), MARKED)).toBe(true)
  expect(await page.evaluate(() => window.restoreErrors)).toEqual([])
  expect(await page.evaluate(() => window.engine.getSnapshot().width)).toBe(
    WIDTH
  )
  await paint(page, narrow, 60)
  await page.evaluate(() => window.engine.save())

  // Back at the original viewport size, both marks are still in the fixed
  // document. The narrower view centred the document, so screen x=20 mapped
  // to document x=70 for the second stroke.
  await page.reload()
  await page.waitForFunction(() => !!window.engine)
  await openDocument(page, documentId)
  const reopened = await painted(page)
  expect(isInk(reopened, MARKED)).toBe(true)
  expect(isInk(reopened, { x: 70, y: 60 })).toBe(true)
  expect(reopened).not.toEqual(marked)
})

test("a painting that has lost a placed image's original still exports", async ({
  page,
}) => {
  const documentId = newId()
  await openDocument(page, documentId)
  const asset = await page.evaluate(async () => {
    await window.engine.dispatch({
      type: "placeImage",
      name: "Reference",
      image: {
        width: 4,
        height: 4,
        pixels: new Uint8ClampedArray(64).fill(255),
      },
    })
    await window.engine.save()
    const snapshot = window.engine.getSnapshot()
    const photo = snapshot.layers.find(
      (layer) => layer.id === snapshot.activeLayerId
    )!
    return photo.kind === "raster" ? photo.placed!.asset.id : ""
  })
  // As a device that lost the file, or never had it, holds the painting.
  await page.evaluate(async (id) => {
    const root = await navigator.storage.getDirectory()
    const dir = await root.getDirectoryHandle("velura")
    await dir.removeEntry(encodeURIComponent(`assets/${id}`))
  }, asset)

  await page.reload()
  await openDocument(page, documentId)
  const reopened = await page.evaluate(async () => {
    const engine = window.engine
    const photo = () => {
      const layer = engine
        .getSnapshot()
        .layers.find((found) => found.name === "Reference")!
      if (layer.kind !== "raster") throw new Error("Not a photo.")
      return layer
    }
    const movable = !!photo().placed
    await engine.importDocument(await engine.exportDocument())
    return { movable, image: photo().image }
  })

  expect(reopened).toEqual({ movable: false, image: true })
})
