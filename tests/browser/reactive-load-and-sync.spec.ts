import { expect, test, type Page } from "@playwright/test"

import type { Engine } from "../../engine"

declare global {
  interface Window {
    fakeCloud: ReturnType<Window["createFakeCloud"]>
    sawReadyWhileLoading: boolean
    sentPreview?: Uint8Array
    releaseReads(failed?: Promise<never>): void
  }
}

/**
 * 18: reactive load and sync status, through the same engine seams the
 * artist drives — `window.engine` and the `RemoteIndex` a host would wire to
 * Convex, faked in `tests/harness/fake-cloud.ts` for these.
 */

const WIDTH = 200
const HEIGHT = 120

const newId = () => `doc-${Math.random().toString(36).slice(2)}`

async function openWithCloud(page: Page, documentId: string) {
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, id]) => {
      const cloud = window.createFakeCloud({
        width: width as number,
        height: height as number,
      })
      window.fakeCloud = cloud
      window.remountEngine({
        persistence: { documentId: id as string },
        cloud: { remote: cloud.remote, idleMs: 60_000 },
      })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
    },
    [WIDTH, HEIGHT, documentId] as const
  )
  const box = (await page.locator("canvas").boundingBox())!
  return { x: box.x, y: box.y }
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

const syncStatus = (page: Page) =>
  page.evaluate(() => window.engine.getSnapshot().syncStatus)

test("sync status is genuine: saved-locally until a flush actually lands, syncing mid-flush, fully-synced only once it has", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  expect(await syncStatus(page)).toBe("saved-locally")

  await paint(page, origin, 40)
  expect(await syncStatus(page)).toBe("saved-locally")

  await page.evaluate(() => window.engine.save())
  expect(await syncStatus(page)).toBe("fully-synced")

  // A further stroke changes what the last flush uploaded.
  await paint(page, origin, 60)
  expect(await syncStatus(page)).toBe("saved-locally")
})

test("a flush that fails during an outage leaves the status honest, and a later flush recovers it", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 40)

  await page.evaluate(() => window.fakeCloud.setFailing(true))
  await page.evaluate(() => window.engine.save())
  // The outage did not end the session: the engine is still ready, and the
  // stroke that was on screen is still on screen.
  expect(await page.evaluate(() => window.engine.getSnapshot().status)).toBe(
    "ready"
  )
  expect(await syncStatus(page)).toBe("failed")

  // Painting continues through the outage.
  await paint(page, origin, 60)
  expect(await page.evaluate(() => window.engine.getSnapshot().status)).toBe(
    "ready"
  )

  await page.evaluate(() => window.fakeCloud.setFailing(false))
  await page.evaluate(() => window.engine.save())
  expect(await syncStatus(page)).toBe("fully-synced")
})

test("reopening picks up a change flushed from elsewhere, without a manual refresh", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 40)
  await page.evaluate(() => window.engine.save())

  const activeLayerId = await page.evaluate(
    () => window.engine.getSnapshot().activeLayerId
  )
  // A tile this session never painted, landed by a flush from a different
  // device while this one is closed.
  const injected = { x: 0, y: 0 }
  await page.evaluate(
    async ([layerId, x, y]) => {
      const texels = new Array(256 * 256 * 4).fill(0)
      // Opaque red, premultiplied, in half-float: 1.0 is 0x3C00.
      for (let i = 0; i < texels.length; i += 4) {
        texels[i] = 0x3c00
        texels[i + 3] = 0x3c00
      }
      await window.fakeCloud.injectRemoteTile(
        layerId as string,
        x as number,
        y as number,
        texels
      )
    },
    [activeLayerId, injected.x, injected.y] as const
  )

  // Reopen against the *same* remote — a fresh `createFakeCloud` would lose
  // exactly the state this test is checking gets picked up.
  await page.evaluate(
    async ([width, height, id]) => {
      window.engine.dispose()
      window.remountEngine({
        persistence: { documentId: id as string },
        cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
      })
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

  const pixel = await page.evaluate(async () => {
    const pixels = await window.engine.readPixels()
    const offset = (5 * pixels.width + 5) * 4
    return Array.from(pixels.data.slice(offset, offset + 4))
  })
  expect(pixel[0]).toBeGreaterThan(200)
  expect(pixel[1]).toBeLessThan(50)
})

test("a missing local tile does not delete its cloud row after an unrelated edit", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 40)
  await page.evaluate(() => window.engine.save())
  const before = await page.evaluate(() => window.fakeCloud.remote.tileIndex())
  expect(before).toHaveLength(1)

  await page.evaluate(async (id) => {
    window.engine.dispose()
    await window.forgetFirstLocalTile(id)
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
    })
    await window.engine.dispatch({ type: "initialize" })
    await window.engine.dispatch({ type: "addLayer" })
    await window.engine.save()
  }, documentId)

  expect(
    await page.evaluate(() => window.fakeCloud.remote.tileIndex())
  ).toEqual(before)
})

/** A window that shows the middle of the big documents below, and no more. */
const SMALL = { width: 512, height: 384 }

test("the canvas is usable, and the centre resolves, before every tile has loaded", async ({
  page,
}) => {
  // A big document (tiles are sparse — only painted ones exist at all), to be
  // reopened in a window that shows only a little of it: what is in view is
  // loaded before the canvas is usable, and the rest after.
  const size = { width: 1536, height: 1280 }
  await page.setViewportSize(size)
  const documentId = "doc-progressive"
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, id]) => {
      window.remountEngine({ persistence: { documentId: id as string } })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
    },
    [size.width, size.height, documentId] as const
  )
  // Read only after the resize dispatch above: the canvas element has no CSS
  // sizing of its own in this harness, so its rendered box follows whatever
  // `resize` last set — reading it any earlier would still see the bare
  // element's default 300x150.
  const box = (await page.locator("canvas").boundingBox())!
  // Several sweeps across the full width, spread down the height: sparse
  // tiles only exist where paint actually landed, so this is what gives the
  // document more tiles than one layer's immediate batch covers.
  for (const fraction of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const before = await page.evaluate(() => window.engine.historyUsage().steps)
    const y = box.y + size.height * fraction
    await page.mouse.move(box.x + 10, y)
    await page.mouse.down()
    await page.mouse.move(box.x + size.width - 10, y, { steps: 5 })
    await page.mouse.up()
    await page.waitForFunction(
      (steps) => window.engine.historyUsage().steps > steps,
      before,
      { timeout: 20_000 }
    )
  }
  await page.evaluate(() => window.engine.save())
  // Most of these lie outside the small window, or this test proves nothing
  // about the background tail.
  expect(
    await page.evaluate((id) => window.tileCountFor(id), documentId)
  ).toBeGreaterThan(25)

  await page.evaluate(() => window.engine.dispose())
  await page.reload()
  await page.waitForFunction(() => !!window.engine)
  // A subscriber sees every `publish`, so it cannot miss the instant between
  // "ready" and the background tail finishing the way polling from here
  // could if that instant were shorter than one round trip to the page.
  await page.evaluate(
    ([width, height, id]) => {
      // Slow validation must not let background loading finish before readiness.
      const popErrorScope = GPUDevice.prototype.popErrorScope
      GPUDevice.prototype.popErrorScope = async function () {
        const error = await popErrorScope.call(this)
        await new Promise((resolve) => setTimeout(resolve, 1000))
        return error
      }
      window.sawReadyWhileLoading = false
      window.remountEngine({ persistence: { documentId: id as string } })
      window.engine.subscribe(() => {
        const snapshot = window.engine.getSnapshot()
        if (snapshot.status === "ready" && snapshot.loading)
          window.sawReadyWhileLoading = true
      })
      void window.engine
        .dispatch({
          type: "resize",
          width: width as number,
          height: height as number,
          devicePixelRatio: 1,
        })
        .then(() => window.engine.dispatch({ type: "initialize" }))
    },
    [SMALL.width, SMALL.height, documentId] as const
  )
  await page.waitForFunction(
    () =>
      window.engine.getSnapshot().status === "ready" &&
      !window.engine.getSnapshot().loading
  )
  // The canvas was usable — status "ready" — while tiles outside the
  // window were still arriving in the background.
  expect(await page.evaluate(() => window.sawReadyWhileLoading)).toBe(true)
})

/**
 * A painting with more tiles than `SMALL` shows, flushed to the cloud: this
 * device and the account hold the same one.
 */
async function paintWideAndSync(
  page: Page,
  documentId: string,
  andThen?: (box: { x: number; y: number }) => Promise<void>
) {
  const size = { width: 1536, height: 1280 }
  await page.setViewportSize(size)
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, id]) => {
      window.fakeCloud = window.createFakeCloud({
        width: width as number,
        height: height as number,
      })
      window.remountEngine({
        persistence: { documentId: id as string },
        cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
      })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
    },
    [size.width, size.height, documentId] as const
  )
  const box = (await page.locator("canvas").boundingBox())!
  for (const fraction of [0.1, 0.9]) {
    const before = await page.evaluate(() => window.engine.historyUsage().steps)
    const y = box.y + size.height * fraction
    await page.mouse.move(box.x + 10, y)
    await page.mouse.down()
    await page.mouse.move(box.x + size.width - 10, y, { steps: 5 })
    await page.mouse.up()
    await page.waitForFunction(
      (steps) => window.engine.historyUsage().steps > steps,
      before,
      { timeout: 20_000 }
    )
  }
  await andThen?.(box)
  await page.evaluate(() => window.engine.save())
  await page.evaluate(() => window.engine.dispose())
}

/**
 * Opens it again in a window that shows only part of it, holding every tile
 * out of view until `window.releaseReads()`.
 */
async function reopenPartly(page: Page, documentId: string) {
  await page.evaluate(
    async ([width, height, id]) => {
      const blobs = window.createLocalBlobStore()
      const held = new Promise<void>((resolve) => {
        window.releaseReads = resolve
      })
      window.remountEngine({
        persistence: {
          documentId: id as string,
          blobs: {
            ...blobs,
            async get(key: string) {
              if (
                key.startsWith("tiles/") &&
                window.engine.getSnapshot().loading
              )
                await held
              return blobs.get(key)
            },
          },
        },
        cloud: { remote: window.fakeCloud.remote, idleMs: 200 },
      })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
    },
    [SMALL.width, SMALL.height, documentId] as const
  )
  expect(await page.evaluate(() => window.engine.getSnapshot().loading)).toBe(
    true
  )
}

async function loadTheRest(page: Page) {
  await page.evaluate(() => window.releaseReads())
  await page.waitForFunction(() => !window.engine.getSnapshot().loading)
}

const account = (page: Page) =>
  page.evaluate(async () => ({
    updatedAt: (await window.fakeCloud.remote.documentMeta()).updatedAt,
    versions: (await window.fakeCloud.remote.listVersions()).length,
    previewVersion: window.fakeCloud.previewVersion(),
    tiles: (await window.fakeCloud.remote.tileIndex())
      .map(({ x, y, hash }) => `${x},${y}:${hash}`)
      .sort(),
  }))

test("tiles loaded after the canvas is shown are not a change to send", async ({
  page,
}) => {
  const documentId = newId()
  await paintWideAndSync(page, documentId)
  const before = await account(page)

  await reopenPartly(page, documentId)
  await loadTheRest(page)
  expect(await syncStatus(page)).toBe("fully-synced")
  expect(
    await page.evaluate(() => window.engine.getSnapshot().unsyncedChanges)
  ).toBe(0)

  // Past the idle deadline, and leaving flushes whatever was owed.
  await page.waitForTimeout(600)
  await page.evaluate(() => window.engine.dispose())
  await page.waitForTimeout(500)
  expect(await account(page)).toEqual(before)
  // This device's copy still carries the account's time: nothing saved over it.
  expect(await page.evaluate((id) => window.savedAtFor(id), documentId)).toBe(
    before.updatedAt
  )
})

test("a stroke painted while tiles are still loading is sent once they are all in", async ({
  page,
}) => {
  const documentId = newId()
  await paintWideAndSync(page, documentId)
  const before = await account(page)

  await reopenPartly(page, documentId)
  // In view, so on tiles that are already in.
  const box = (await page.locator("canvas").boundingBox())!
  await paint(page, { x: box.x + box.width / 2, y: box.y }, box.height / 2)
  // The idle deadline passes with tiles still out: nothing goes without them.
  await page.waitForTimeout(600)
  expect((await account(page)).versions).toBe(before.versions)

  await loadTheRest(page)
  await expect.poll(() => syncStatus(page)).toBe("fully-synced")
  const after = await account(page)
  expect(after.updatedAt).toBeGreaterThan(before.updatedAt)
  // Every tile it opened with, and what the stroke added.
  expect(after.tiles.length).toBeGreaterThan(before.tiles.length)
  expect(after.tiles).toEqual(expect.arrayContaining(before.tiles))
})

test("a change made while tiles are still loading is saved, with every tile it has not loaded yet", async ({
  page,
}) => {
  const size = { width: 1536, height: 1280 }
  await page.setViewportSize(size)
  const documentId = newId()
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, id]) => {
      window.remountEngine({ persistence: { documentId: id as string } })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
    },
    [size.width, size.height, documentId] as const
  )
  const box = (await page.locator("canvas").boundingBox())!
  for (const fraction of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const before = await page.evaluate(() => window.engine.historyUsage().steps)
    const y = box.y + size.height * fraction
    await page.mouse.move(box.x + 10, y)
    await page.mouse.down()
    await page.mouse.move(box.x + size.width - 10, y, { steps: 5 })
    await page.mouse.up()
    await page.waitForFunction(
      (steps) => window.engine.historyUsage().steps > steps,
      before,
      { timeout: 20_000 }
    )
  }
  await page.evaluate(() => window.engine.save())
  const saved = await page.evaluate((id) => window.tileCountFor(id), documentId)
  expect(saved).toBeGreaterThan(25)
  const layers = await page.evaluate(
    (id) => window.layerCountFor(id),
    documentId
  )

  // Hold background reads so "ready while loading" is a controlled state,
  // rather than a race between local I/O and GPU initialization on CI.
  const blockedReads = await page.evaluate(
    async ([width, height, id]) => {
      const blobs = window.createLocalBlobStore()
      let releaseReads!: () => void
      const pendingReads = new Promise<void>((resolve) => {
        releaseReads = resolve
      })
      let blocked = 0
      const gated = {
        ...blobs,
        async get(key: string) {
          if (key.startsWith("tiles/") && window.engine.getSnapshot().loading) {
            blocked++
            await pendingReads
          }
          return blobs.get(key)
        },
      }
      window.remountEngine({
        persistence: { documentId: id as string, blobs: gated },
      })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      const snapshot = window.engine.getSnapshot()
      if (snapshot.status !== "ready" || !snapshot.loading || blocked === 0) {
        releaseReads()
        throw new Error(
          "The fixture must be ready with background tile reads pending."
        )
      }
      // Change the document and leave while those reads are pending. Disposal
      // must save the new structure and retain every tile it has not loaded.
      await window.engine.dispatch({ type: "addLayer" })
      window.engine.dispose()
      releaseReads()
      return blocked
    },
    [SMALL.width, SMALL.height, documentId] as const
  )
  expect(blockedReads).toBeGreaterThan(0)
  await page.waitForFunction(
    async ({ id, layers }) => (await window.layerCountFor(id)) === layers + 1,
    { id: documentId, layers }
  )

  expect(await page.evaluate((id) => window.tileCountFor(id), documentId)).toBe(
    saved
  )
  expect(
    await page.evaluate((id) => window.layerCountFor(id), documentId)
  ).toBe(layers + 1)
})

test("a painting fitted as it opens is loaded whole before it can be painted on", async ({
  page,
}) => {
  const size = { width: 1536, height: 1280 }
  await page.setViewportSize(size)
  const documentId = newId()
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, id]) => {
      window.remountEngine({ persistence: { documentId: id as string } })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
    },
    [size.width, size.height, documentId] as const
  )
  const box = (await page.locator("canvas").boundingBox())!
  for (const fraction of [0.1, 0.9]) {
    const before = await page.evaluate(() => window.engine.historyUsage().steps)
    const y = box.y + size.height * fraction
    await page.mouse.move(box.x + 10, y)
    await page.mouse.down()
    await page.mouse.move(box.x + size.width - 10, y, { steps: 5 })
    await page.mouse.up()
    await page.waitForFunction(
      (steps) => window.engine.historyUsage().steps > steps,
      before,
      { timeout: 20_000 }
    )
  }
  await page.evaluate(() => window.engine.save())

  const opened = await page.evaluate(
    async ([width, height, id]) => {
      let waited = false
      window.remountEngine({ persistence: { documentId: id as string } })
      window.engine.subscribe(() => {
        if (window.engine.getSnapshot().loading) waited = true
      })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize", frame: true })
      const { status, view } = window.engine.getSnapshot()
      return { status, waited, zoom: view.zoom }
    },
    [SMALL.width, SMALL.height, documentId] as const
  )
  expect(opened.status).toBe("ready")
  expect(opened.zoom).toBeLessThan(0.5)
  expect(opened.waited).toBe(false)
})

test("leaving the canvas before the idle flush still uploads the work and its preview", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 40)

  // The library link is an in-app navigation: no pagehide, no
  // visibilitychange, only the host unmounting the canvas.
  await page.evaluate(() => window.engine.dispose())

  await page.waitForFunction(() => window.fakeCloud.previewVersion() === 1)
  const meta = await page.evaluate(() => window.fakeCloud.remote.documentMeta())
  expect(meta.structure).not.toBeNull()
})

test("reopening a document the cloud has no preview of uploads one", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  // A flush whose preview never landed, as when the canvas was torn down
  // while one was in flight: the tiles are in the cloud, the picture is not.
  await page.evaluate((id) => {
    const { presignPreviewUpload, commitPreview, ...remote } =
      window.fakeCloud.remote
    void presignPreviewUpload
    void commitPreview
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote, idleMs: 60_000 },
    })
  }, documentId)
  await page.evaluate(async () => {
    await window.engine.dispatch({
      type: "resize",
      width: 200,
      height: 120,
      devicePixelRatio: 1,
    })
    await window.engine.dispatch({ type: "initialize" })
    await window.engine.dispatch({ type: "setStabilization", strength: 0 })
  })
  await paint(page, origin, 40)
  await page.evaluate(() => window.engine.save())
  expect(await page.evaluate(() => window.fakeCloud.previewVersion())).toBe(
    undefined
  )

  await page.evaluate(async (id) => {
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
    })
    await window.engine.dispatch({
      type: "resize",
      width: 200,
      height: 120,
      devicePixelRatio: 1,
    })
    await window.engine.dispatch({ type: "initialize" })
  }, documentId)

  await page.waitForFunction(() => window.fakeCloud.previewVersion() === 1)
})

test("leaving mid-flush still lands its preview and reports the sync as over", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await page.evaluate((id) => {
    const statuses: string[] = []
    ;(window as unknown as { statuses: string[] }).statuses = statuses
    window.remountEngine({
      persistence: { documentId: id },
      cloud: {
        remote: window.fakeCloud.remote,
        idleMs: 60_000,
        onSyncStatus: (status) => statuses.push(status),
      },
    })
  }, documentId)
  await page.evaluate(async () => {
    await window.engine.dispatch({
      type: "resize",
      width: 200,
      height: 120,
      devicePixelRatio: 1,
    })
    await window.engine.dispatch({ type: "initialize" })
    await window.engine.dispatch({ type: "setStabilization", strength: 0 })
  })
  await paint(page, origin, 40)

  await page.evaluate(async () => {
    window.fakeCloud.setCommitDelay(300)
    // A flush already under way — the idle one, or a reopen's repair — when
    // the artist heads back to the library.
    void window.engine.save()
    await new Promise((resolve) => setTimeout(resolve, 50))
    window.engine.dispose()
  })

  await page.waitForFunction(() => window.fakeCloud.previewVersion() === 1)
  await page.waitForFunction(
    () =>
      (window as unknown as { statuses: string[] }).statuses.at(-1) !==
      "syncing"
  )
})

test("leaving while a reopen's repair is in flight still finishes it", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await page.evaluate((id) => {
    const { presignPreviewUpload, commitPreview, ...remote } =
      window.fakeCloud.remote
    void presignPreviewUpload
    void commitPreview
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote, idleMs: 60_000 },
    })
  }, documentId)
  await page.evaluate(async () => {
    await window.engine.dispatch({
      type: "resize",
      width: 200,
      height: 120,
      devicePixelRatio: 1,
    })
    await window.engine.dispatch({ type: "initialize" })
    await window.engine.dispatch({ type: "setStabilization", strength: 0 })
  })
  await paint(page, origin, 40)
  await page.evaluate(() => window.engine.save())

  await page.evaluate(async (id) => {
    const statuses: string[] = []
    ;(window as unknown as { statuses: string[] }).statuses = statuses
    window.fakeCloud.setCommitDelay(300)
    window.remountEngine({
      persistence: { documentId: id },
      cloud: {
        remote: window.fakeCloud.remote,
        idleMs: 60_000,
        onSyncStatus: (status) => statuses.push(status),
      },
    })
    await window.engine.dispatch({
      type: "resize",
      width: 200,
      height: 120,
      devicePixelRatio: 1,
    })
    await window.engine.dispatch({ type: "initialize" })
    // The repair starts once everything has loaded; leave while it runs.
    const deadline = Date.now() + 2_000
    while (!statuses.includes("syncing") && Date.now() < deadline)
      await new Promise((resolve) => setTimeout(resolve, 10))
    window.engine.dispose()
  }, documentId)

  await page.waitForFunction(() => window.fakeCloud.previewVersion() === 1)
  await page.waitForFunction(
    () =>
      (window as unknown as { statuses: string[] }).statuses.at(-1) !==
      "syncing"
  )
})

test("reopening an untouched, synced document uploads nothing", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 40)
  await page.evaluate(() => window.engine.save())
  const versionsAfterSave = await page.evaluate(
    async () => (await window.fakeCloud.remote.listVersions()).length
  )

  // The first reopen finds the cloud's flush newer than the local save and
  // reads it back; the second must then see the two as in step.
  for (let open = 0; open < 2; open++) {
    await page.evaluate(async (id) => {
      window.remountEngine({
        persistence: { documentId: id },
        cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
      })
      await window.engine.dispatch({
        type: "resize",
        width: 200,
        height: 120,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      // Long enough for a repair flush to have landed, were one started.
      await new Promise((resolve) => setTimeout(resolve, 500))
    }, documentId)
    expect(await syncStatus(page)).toBe("fully-synced")
  }

  expect(
    await page.evaluate(
      async () => (await window.fakeCloud.remote.listVersions()).length
    )
  ).toBe(versionsAfterSave)
})

test("opening a painting sends an original the account was never sent", async ({
  page,
}) => {
  const documentId = newId()
  await openWithCloud(page, documentId)
  const asset = await page.evaluate(async (id) => {
    const cloud = window.fakeCloud
    // As a painting carried over without its originals was: the account has
    // the tree that names one, and no file for it.
    const originals = new Set<string>()
    window.remountEngine({
      persistence: { documentId: id },
      cloud: {
        remote: {
          ...cloud.remote,
          presignAssetUploads: (ids) => {
            for (const original of ids) originals.add(original)
            return cloud.remote.presignAssetUploads(ids)
          },
          commitFlush: (payload) =>
            cloud.remote.commitFlush({
              ...payload,
              uploaded: payload.uploaded.filter(
                (blob) => !originals.has(blob.hash)
              ),
            }),
        },
        idleMs: 60_000,
      },
    })
    await window.engine.dispatch({
      type: "resize",
      width: 200,
      height: 120,
      devicePixelRatio: 1,
    })
    await window.engine.dispatch({ type: "initialize" })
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
    window.engine.dispose()
    return [...originals][0]!
  }, documentId)
  const unsent = () =>
    page.evaluate(
      async (id) => window.fakeCloud.remote.missingHashes([id]),
      asset
    )
  await page.waitForFunction(() => window.fakeCloud.previewVersion()! >= 1)
  expect(await unsent()).toEqual([asset])

  await page.evaluate(async (id) => {
    // The carry-over takes the manifest and leaves the files.
    const root = await navigator.storage.getDirectory()
    const dir = await root.getDirectoryHandle("velura")
    await dir.removeEntry(encodeURIComponent(`documents/${id}`))
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
    })
    await window.engine.dispatch({
      type: "resize",
      width: 200,
      height: 120,
      devicePixelRatio: 1,
    })
    await window.engine.dispatch({ type: "initialize" })
  }, documentId)

  await expect.poll(unsent).toEqual([])
})

/*
 * 60: a painting opened with part of it out of view, then panned to a stored
 * line along y = 128 whose tiles are still held back. Screen (100, 80) is
 * document (612, 128) after the pan, on that line.
 */
const PAN = 400
/** Document points: on the new mark alone, on both, and on the stored line. */
const ABOVE = { x: 612, y: 100 }
const CROSSING = { x: 612, y: 128 }
const BESIDE = { x: 700, y: 128 }

async function reopenOverStored(page: Page, documentId: string) {
  await paintWideAndSync(page, documentId)
  await reopenPartly(page, documentId)
  await page.evaluate(async (dy) => {
    await window.engine.dispatch({ type: "panView", dx: 0, dy })
    await window.engine.dispatch({ type: "setColor", hex: "#ff0000" })
  }, PAN)
  return (await page.locator("canvas").boundingBox())!
}

/** A pen drawn down the screen, not waited on. */
async function drawDown(
  page: Page,
  box: { x: number; y: number },
  x = 100,
  from = 40,
  to = 160
) {
  await page.mouse.move(box.x + x, box.y + from)
  await page.mouse.down()
  await page.mouse.move(box.x + x, box.y + to, { steps: 10 })
  await page.mouse.up()
}

/** What each document point shows: the new red, the stored black, or paper. */
const inkAt = (page: Page, points: { x: number; y: number }[]) =>
  page.evaluate(async (points) => {
    const { data, width } = await window.engine.readPixels()
    return points.map(({ x, y }) => {
      const [red, green] = data.slice((y * width + x) * 4)
      if (green! > 200) return "paper"
      return red! > 200 ? "red" : "black"
    })
  }, points)

const steps = (page: Page) =>
  page.evaluate(() => window.engine.historyUsage().steps)

/** Forgets this device's copy, so that it opens what the account was sent. */
async function reopenFromAccount(page: Page, documentId: string) {
  await page.evaluate(async (id) => {
    window.engine.dispose()
    const root = await navigator.storage.getDirectory()
    const dir = await root.getDirectoryHandle("velura")
    await dir.removeEntry(encodeURIComponent(`documents/${id}`))
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
    })
    await window.engine.dispatch({ type: "initialize" })
  }, documentId)
  await page.waitForFunction(() => !window.engine.getSnapshot().loading)
}

test("a stroke over tiles still loading is kept over what was stored, and undo leaves what was stored", async ({
  page,
}) => {
  const documentId = newId()
  const box = await reopenOverStored(page, documentId)
  await drawDown(page, box)
  // It waits for the tiles under it: landed now, they would cover it.
  await page.waitForTimeout(200)
  expect(await steps(page)).toBe(0)

  await loadTheRest(page)
  await expect.poll(() => steps(page)).toBe(1)
  expect(await inkAt(page, [ABOVE, CROSSING, BESIDE])).toEqual([
    "red",
    "red",
    "black",
  ])

  await page.evaluate(() => window.engine.dispatch({ type: "undo" }))
  await expect
    .poll(() => inkAt(page, [ABOVE, CROSSING, BESIDE]))
    .toEqual(["paper", "black", "black"])

  await page.evaluate(() => window.engine.dispatch({ type: "redo" }))
  await page.evaluate(() => window.engine.save())
  await reopenFromAccount(page, documentId)
  expect(await inkAt(page, [ABOVE, CROSSING, BESIDE])).toEqual([
    "red",
    "red",
    "black",
  ])
})

test("strokes and commands made while one waits for tiles apply in order", async ({
  page,
}) => {
  const documentId = newId()
  const box = await reopenOverStored(page, documentId)
  await drawDown(page, box)
  await drawDown(page, box, 160)
  // Rubs through the stored line and the first stroke, once both are there.
  await page.evaluate(() => {
    void window.engine.dispatch({ type: "setTool", tool: "eraser" })
    void window.engine.dispatch({ type: "setEraser", radius: 8 })
  })
  await drawDown(page, box, 100, 72, 88)

  await loadTheRest(page)
  await expect.poll(() => steps(page)).toBe(3)
  expect(
    await inkAt(page, [ABOVE, CROSSING, { x: 672, y: 100 }, BESIDE])
  ).toEqual(["red", "paper", "red", "black"])
})

/** How light a document point is: 255 is bare paper. */
const lightAt = (page: Page, { x, y }: { x: number; y: number }) =>
  page.evaluate(
    async ([x, y]) => {
      const { data, width } = await window.engine.readPixels()
      return data[(y! * width + x!) * 4 + 1]!
    },
    [x, y]
  )

test("the eraser on tiles still loading takes what is stored there", async ({
  page,
}) => {
  const documentId = newId()
  const box = await reopenOverStored(page, documentId)
  await page.evaluate(() =>
    window.engine.dispatch({ type: "setTool", tool: "eraser" })
  )
  await drawDown(page, box, 100, 80, 110)
  await loadTheRest(page)
  await expect.poll(() => steps(page)).toBe(1)
  expect(await inkAt(page, [CROSSING, BESIDE])).toEqual(["paper", "black"])

  await page.evaluate(() => window.engine.dispatch({ type: "undo" }))
  await expect.poll(() => inkAt(page, [CROSSING])).toEqual(["black"])
})

test("a smear over tiles still loading drags what is stored there", async ({
  page,
}) => {
  const documentId = newId()
  const box = await reopenOverStored(page, documentId)
  await page.evaluate(() =>
    window.engine.dispatch({ type: "setTool", tool: "smudge" })
  )
  // From the stored line down onto bare paper.
  await drawDown(page, box, 100, 80, 110)
  await loadTheRest(page)
  await expect.poll(() => steps(page)).toBe(1)
  const below = { x: 612, y: 137 }
  expect(await lightAt(page, below)).toBeLessThan(255)

  await page.evaluate(() => window.engine.dispatch({ type: "undo" }))
  await expect.poll(() => lightAt(page, below)).toBe(255)
  expect(await inkAt(page, [CROSSING, BESIDE])).toEqual(["black", "black"])
})

test("leaving while a stroke waits for tiles still keeps it", async ({
  page,
}) => {
  const documentId = newId()
  const box = await reopenOverStored(page, documentId)
  await drawDown(page, box)
  await page.evaluate(() => {
    window.engine.dispose()
    window.releaseReads()
  })

  // Saved on this device, newer than the account: the next open sends it.
  const { updatedAt } = await page.evaluate(() =>
    window.fakeCloud.remote.documentMeta()
  )
  await expect
    .poll(() => page.evaluate((id) => window.savedAtFor(id), documentId))
    .toBeGreaterThan(updatedAt)
  await page.evaluate(async (id) => {
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
    })
    await window.engine.dispatch({ type: "initialize" })
  }, documentId)
  await page.waitForFunction(() => !window.engine.getSnapshot().loading)
  expect(await inkAt(page, [ABOVE, CROSSING, BESIDE])).toEqual([
    "red",
    "red",
    "black",
  ])
})

/*
 * 61: the same painting, both of its stored lines still held back. Points on
 * them, near and far from the window.
 */
const LINES = [BESIDE, { x: 100, y: 128 }, { x: 1400, y: 1152 }]
const BLACK = ["black", "black", "black"]
const BARE = ["paper", "paper", "paper"]

const activeLayerId = (page: Page) =>
  page.evaluate(() => window.engine.getSnapshot().activeLayerId)

/** Sends commands without waiting on them, in the order given. */
const send = (page: Page, ...commands: Parameters<Engine["dispatch"]>[0][]) =>
  page.evaluate((commands) => {
    for (const command of commands) void window.engine.dispatch(command)
  }, commands)

const undo = (page: Page) =>
  page.evaluate(() => window.engine.dispatch({ type: "undo" }))

test("a layer cleared while its tiles load stays cleared, and undo brings all of it back", async ({
  page,
}) => {
  const documentId = newId()
  const box = await reopenOverStored(page, documentId)
  const id = await activeLayerId(page)
  await send(page, { type: "clearLayer", id })
  // Made after the clear, so it lands on the cleared layer.
  await drawDown(page, box)
  await page.waitForTimeout(200)
  expect(await steps(page)).toBe(0)

  await loadTheRest(page)
  await expect.poll(() => steps(page)).toBe(2)
  expect(await inkAt(page, [ABOVE, ...LINES])).toEqual(["red", ...BARE])

  await page.evaluate(() => window.engine.save())
  await reopenFromAccount(page, documentId)
  expect(await inkAt(page, [ABOVE, ...LINES])).toEqual(["red", ...BARE])
})

test("undoing a clear made while loading brings the whole layer back", async ({
  page,
}) => {
  await reopenOverStored(page, newId())
  await send(page, { type: "clearLayer", id: await activeLayerId(page) })
  await loadTheRest(page)
  await expect.poll(() => inkAt(page, LINES)).toEqual(BARE)
  await undo(page)
  await expect.poll(() => inkAt(page, LINES)).toEqual(BLACK)
})

for (const [name, commands] of [
  ["duplicated", (id: string) => [{ type: "duplicateLayer" as const, id }]],
  [
    "copied to a new layer",
    () => [
      { type: "selectAll" as const },
      { type: "copySelectionToLayer" as const },
    ],
  ],
] as const)
  test(`a layer ${name} while its tiles load holds all of them`, async ({
    page,
  }) => {
    await reopenOverStored(page, newId())
    const id = await activeLayerId(page)
    await send(page, ...commands(id))
    await loadTheRest(page)
    await expect.poll(() => activeLayerId(page)).not.toBe(id)
    // Only the copy is left to see.
    await page.evaluate(
      (id) => window.engine.dispatch({ type: "setLayer", id, visible: false }),
      id
    )
    await expect.poll(() => inkAt(page, LINES)).toEqual(BLACK)
  })

test("a group deleted while its tiles load is brought back whole by undo", async ({
  page,
}) => {
  const documentId = newId()
  await reopenOverStored(page, documentId)
  const id = await activeLayerId(page)
  await send(
    page,
    // Another layer, so that the group is not all there is.
    { type: "addLayer" },
    { type: "addGroup", ids: [id] }
  )
  const group = await page.evaluate(
    () =>
      window.engine.getSnapshot().layers.find((node) => node.kind === "group")!
        .id
  )
  await send(page, { type: "removeLayer", id: group })
  await loadTheRest(page)
  await expect.poll(() => inkAt(page, LINES)).toEqual(BARE)

  await undo(page)
  await expect.poll(() => inkAt(page, LINES)).toEqual(BLACK)
  await page.evaluate(() => window.engine.save())
  await reopenFromAccount(page, documentId)
  expect(await inkAt(page, LINES)).toEqual(BLACK)
})

test("a layer deleted while its tiles load does not come back on the next open", async ({
  page,
}) => {
  const documentId = newId()
  await reopenOverStored(page, documentId)
  const id = await activeLayerId(page)
  await send(page, { type: "addLayer" }, { type: "removeLayer", id })
  await loadTheRest(page)
  await expect.poll(() => inkAt(page, LINES)).toEqual(BARE)
  await page.evaluate(() => window.engine.save())

  // A tile read after its layer had gone would be saved with no layer to name
  // it, and opening gives such tiles one.
  await page.evaluate(async (id) => {
    window.engine.dispose()
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
    })
    await window.engine.dispatch({ type: "initialize" })
  }, documentId)
  await page.waitForFunction(() => !window.engine.getSnapshot().loading)
  expect(
    await page.evaluate(() => window.engine.getSnapshot().layers.length)
  ).toBe(1)
  expect(await inkAt(page, LINES)).toEqual(BARE)
})

/** Where the two lines lie once the layer is moved down to the canvas's foot. */
const MOVED = [
  { x: 612, y: 250 },
  { x: 100, y: 250 },
  { x: 1400, y: 1274 },
]

test("a layer aligned while its tiles load moves whole, and undo puts all of it back", async ({
  page,
}) => {
  await reopenOverStored(page, newId())
  await send(page, {
    type: "alignLayer",
    id: await activeLayerId(page),
    anchor: "bottom",
    to: "canvas",
  })
  await loadTheRest(page)
  await expect.poll(() => inkAt(page, MOVED)).toEqual(BLACK)
  expect(await inkAt(page, LINES)).toEqual(BARE)

  await undo(page)
  await expect.poll(() => inkAt(page, LINES)).toEqual(BLACK)
  expect(await inkAt(page, MOVED)).toEqual(BARE)
})

test("a layer picked up while its tiles load is picked up whole", async ({
  page,
}) => {
  await reopenOverStored(page, newId())
  await send(page, {
    type: "beginLayerTransform",
    id: await activeLayerId(page),
  })
  await loadTheRest(page)
  await page.waitForFunction(() => !!window.engine.getSnapshot().layerTransform)
  const source = await page.evaluate(
    () => window.engine.getSnapshot().layerTransform!.source
  )
  // From one line to the other, and along the length of both.
  expect(source.width).toBeGreaterThan(1500)
  expect(source.height).toBeGreaterThan(1020)
})

test("a mask removed while its tiles load is brought back whole by undo", async ({
  page,
}) => {
  const documentId = newId()
  const HIDDEN = { x: 1400, y: 1152 }
  // A mask that hides a stretch of the lower line, far from the window.
  await paintWideAndSync(page, documentId, async (box) => {
    const id = await activeLayerId(page)
    await send(
      page,
      { type: "addMask", id },
      { type: "selectMask", id },
      { type: "setBrush", radius: 20 }
    )
    const before = await steps(page)
    await page.mouse.move(box.x + HIDDEN.x, box.y + HIDDEN.y - 40)
    await page.mouse.down()
    await page.mouse.move(box.x + HIDDEN.x, box.y + HIDDEN.y + 40, {
      steps: 5,
    })
    await page.mouse.up()
    await expect.poll(() => steps(page)).toBe(before + 1)
    expect(await inkAt(page, [HIDDEN])).toEqual(["paper"])
  })
  await reopenPartly(page, documentId)
  await send(page, { type: "removeMask", id: await activeLayerId(page) })
  await loadTheRest(page)
  await expect.poll(() => inkAt(page, [HIDDEN])).toEqual(["black"])

  await undo(page)
  await expect.poll(() => inkAt(page, [HIDDEN])).toEqual(["paper"])
})

test("a canvas restarted while its tiles load stays blank", async ({
  page,
}) => {
  const documentId = newId()
  await reopenOverStored(page, documentId)
  await send(page, { type: "clearDocument" })
  await loadTheRest(page)
  await expect.poll(() => inkAt(page, LINES)).toEqual(BARE)
  // No tile that was still loading is left in the painting, or sent with it.
  await page.evaluate(() => window.engine.save())
  expect((await account(page)).tiles).toEqual([])
})

test("leaving while a clear waits for tiles still keeps it", async ({
  page,
}) => {
  const documentId = newId()
  await reopenOverStored(page, documentId)
  await send(page, { type: "clearLayer", id: await activeLayerId(page) })
  await page.evaluate(() => {
    window.engine.dispose()
    window.releaseReads()
  })
  const { updatedAt } = await page.evaluate(() =>
    window.fakeCloud.remote.documentMeta()
  )
  await expect
    .poll(() => page.evaluate((id) => window.savedAtFor(id), documentId))
    .toBeGreaterThan(updatedAt)
  await page.evaluate(async (id) => {
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
    })
    await window.engine.dispatch({ type: "initialize" })
  }, documentId)
  await page.waitForFunction(() => !window.engine.getSnapshot().loading)
  expect(await inkAt(page, LINES)).toEqual(BARE)
})

/*
 * 62: the magic wand on the same painting. The upper line runs on far past the
 * window, over tiles still held back, so what is selected shows whether all of
 * it was read.
 */
const selectedWidth = (page: Page) =>
  page.evaluate(() => window.engine.getSnapshot().selection?.bounds.width ?? 0)

/** How selected each document point is: 255 wholly, 0 not at all. */
const selectedAt = (page: Page, points: { x: number; y: number }[]) =>
  page.evaluate(async (points) => {
    const { data, width } = (await window.engine.readSelection())!
    return points.map(({ x, y }) => data[y * width + x]!)
  }, points)

const wandAt = ({ x, y }: { x: number; y: number }) => ({
  type: "selectWand" as const,
  x,
  y,
})

const wandTool = (page: Page) =>
  send(page, { type: "setTool", tool: "magicWand" })

/** A click on the upper stored line, where its tiles are still held back. */
const clickLine = (page: Page, box: { x: number; y: number }) =>
  page.mouse.click(box.x + 188, box.y + 80)

/** Far along the upper line, well outside the window. */
const FAR = { x: 1400, y: 128 }

test("a magic wand command while its tiles load selects by all of them", async ({
  page,
}) => {
  await reopenOverStored(page, newId())
  await send(page, wandAt(BESIDE))
  await page.waitForTimeout(200)
  expect(await selectedWidth(page)).toBe(0)

  await loadTheRest(page)
  await expect.poll(() => selectedWidth(page)).toBeGreaterThan(1500)
  expect(await selectedAt(page, [BESIDE, FAR, ABOVE])).toEqual([255, 255, 0])
})

test("a magic wand click while its tiles load selects by all of them", async ({
  page,
}) => {
  const box = await reopenOverStored(page, newId())
  await wandTool(page)
  await clickLine(page, box)
  await page.waitForTimeout(200)
  expect(await selectedWidth(page)).toBe(0)
  expect(
    await page.evaluate(() => window.engine.getSnapshot().selectionDue)
  ).toBe(true)

  await loadTheRest(page)
  await expect.poll(() => selectedWidth(page)).toBeGreaterThan(1500)
  expect(
    await page.evaluate(() => window.engine.getSnapshot().selectionDue)
  ).toBe(false)
})

test("a magic wand sampling all layers waits for the tiles of every layer", async ({
  page,
}) => {
  const box = await reopenOverStored(page, newId())
  // The layer the wand is on has nothing to wait for; what it sees does.
  await send(
    page,
    { type: "addLayer" },
    { type: "setWandOptions", sample: "composite" }
  )
  await wandTool(page)
  await clickLine(page, box)
  await page.waitForTimeout(200)
  expect(await selectedWidth(page)).toBe(0)

  await loadTheRest(page)
  await expect.poll(() => selectedWidth(page)).toBeGreaterThan(1500)
  expect(await selectedAt(page, [BESIDE, FAR, ABOVE])).toEqual([255, 255, 0])
})

test("a magic wand click that waits keeps the key held as it was made", async ({
  page,
}) => {
  const box = await reopenOverStored(page, newId())
  await send(page, { type: "selectAll" })
  await wandTool(page)
  await page.keyboard.down("Alt")
  await clickLine(page, box)
  await page.keyboard.up("Alt")
  await page.mouse.move(box.x + 300, box.y + 200)

  await loadTheRest(page)
  await expect
    .poll(() => selectedAt(page, [BESIDE, FAR, ABOVE]))
    .toEqual([0, 0, 255])
})

test("what follows a magic wand click that waits applies after it", async ({
  page,
}) => {
  const documentId = newId()
  const box = await reopenOverStored(page, documentId)
  await wandTool(page)
  await clickLine(page, box)
  await send(page, { type: "setTool", tool: "brush" })
  // Clipped to the line the click selects, so only where they cross is inked.
  await drawDown(page, box)
  await page.waitForTimeout(200)
  expect(await steps(page)).toBe(0)

  await loadTheRest(page)
  // The selection, then the stroke.
  await expect.poll(() => steps(page)).toBe(2)
  expect(await inkAt(page, [ABOVE, CROSSING, BESIDE])).toEqual([
    "paper",
    "red",
    "black",
  ])

  // And a clear takes only what was selected: not the lower line.
  await page.evaluate(
    async (id) => window.engine.dispatch({ type: "clearLayer", id }),
    await activeLayerId(page)
  )
  await expect
    .poll(() => inkAt(page, LINES))
    .toEqual(["paper", "paper", "black"])
})

/**
 * Leaves with a clear still waiting, or in the same turn as it sends `sent`,
 * and opens what was saved.
 */
async function leaveAndReopen(
  page: Page,
  documentId: string,
  sent: Parameters<Engine["dispatch"]>[0][] = []
) {
  const tiles = () =>
    page.evaluate((id) => window.savedTilesFor(id), documentId)
  const before = await tiles()
  await page.evaluate((commands) => {
    for (const command of commands) void window.engine.dispatch(command)
    window.engine.dispose()
    window.releaseReads()
  }, sent)
  // A selection is saved too, ahead of the clear and newer than the account,
  // so it is the clear reaching the tiles that says all of it has been done.
  // A manifest read while it is being written names no tiles: not that either.
  await expect
    .poll(async () => ["", before].includes(await tiles()))
    .toBe(false)
  await page.evaluate(async (id) => {
    window.remountEngine({
      persistence: { documentId: id },
      cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 },
    })
    await window.engine.dispatch({ type: "initialize" })
  }, documentId)
  await page.waitForFunction(() => !window.engine.getSnapshot().loading)
}

for (const [made, click] of [
  ["pressed", clickLine],
  ["sent", (page: Page) => send(page, wandAt(BESIDE))],
] as const)
  test(`leaving while a wand click ${made} and a clear wait clears only what it selects`, async ({
    page,
  }) => {
    const documentId = newId()
    const box = await reopenOverStored(page, documentId)
    if (made === "pressed") await wandTool(page)
    await click(page, box)
    await send(page, { type: "clearLayer", id: await activeLayerId(page) })
    await leaveAndReopen(page, documentId)
    expect(await inkAt(page, LINES)).toEqual(["paper", "paper", "black"])
  })

test("leaving while a clear of a selection waits for tiles clears no more", async ({
  page,
}) => {
  const documentId = newId()
  await reopenOverStored(page, documentId)
  // A box around the left end of the upper line.
  await send(
    page,
    {
      type: "selectLasso",
      points: [
        { x: 0, y: 100 },
        { x: 200, y: 100 },
        { x: 200, y: 150 },
        { x: 0, y: 150 },
      ],
    },
    { type: "clearLayer", id: await activeLayerId(page) }
  )
  await leaveAndReopen(page, documentId)
  expect(await inkAt(page, LINES)).toEqual(["black", "paper", "black"])
})

/* 63: what is sent behind a click the wand has not finished with. */

test("leaving while a click is still reading keeps a clear sent behind it to what it selects", async ({
  page,
}) => {
  const documentId = newId()
  await reopenOverStored(page, documentId)
  await loadTheRest(page)
  await leaveAndReopen(page, documentId, [
    wandAt(BESIDE),
    { type: "clearLayer", id: await activeLayerId(page) },
  ])
  // The upper line was selected, and the lower one was not.
  expect(await inkAt(page, LINES)).toEqual(["paper", "paper", "black"])
})

for (const by of ["command", "pen"] as const)
  test(`a clear behind a ${by} click that loading drops is dropped with it`, async ({
    page,
  }) => {
    const box = await reopenOverStored(page, newId())
    // A layer with nothing to wait for, under a wand that reads every layer.
    await send(page, { type: "addLayer" })
    await drawDown(page, box)
    await expect.poll(() => inkAt(page, [ABOVE])).toEqual(["red"])
    await send(page, { type: "setWandOptions", sample: "composite" })
    const clear = {
      type: "clearLayer" as const,
      id: await activeLayerId(page),
    }
    if (by === "pen") {
      await wandTool(page)
      await clickLine(page, box)
      await send(page, clear)
    } else await send(page, wandAt(BESIDE), clear)

    await page.evaluate(() =>
      window.releaseReads(Promise.reject(new Error("The tile is gone.")))
    )
    await expect
      .poll(() => page.evaluate(() => window.engine.getSnapshot().selectionDue))
      .toBe(false)
    expect(await inkAt(page, [ABOVE])).toEqual(["red"])
  })

/* 66: what was done just before leaving. */

/** Waits for the engine that was left to have let go of everything. */
const gone = (page: Page) =>
  expect
    .poll(
      () =>
        page.workers().filter((worker) => worker.url().includes("tile-worker"))
          .length
    )
    .toBe(0)

/** Opens the 200 by 120 document again, with the canvas sized to show it. */
async function reopenSized(page: Page, documentId: string, account: boolean) {
  await page.evaluate(
    async ([id, account, width, height]) => {
      window.remountEngine({
        persistence: { documentId: id as string },
        ...(account
          ? { cloud: { remote: window.fakeCloud.remote, idleMs: 60_000 } }
          : {}),
      })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
    },
    [documentId, account, WIDTH, HEIGHT] as const
  )
  await page.waitForFunction(() => !window.engine.getSnapshot().loading)
}

/**
 * What a point shows on reopening: first what this device saved, then what
 * the account was sent, with this device's own copy forgotten.
 */
async function reopenedInk(
  page: Page,
  documentId: string,
  point: { x: number; y: number }
) {
  await reopenSized(page, documentId, false)
  const [here] = await inkAt(page, [point])
  await page.evaluate(() => window.engine.dispose())
  await gone(page)
  await page.evaluate(async (id) => {
    const root = await navigator.storage.getDirectory()
    const dir = await root.getDirectoryHandle("velura")
    await dir.removeEntry(encodeURIComponent(`documents/${id}`))
  }, documentId)
  await reopenSized(page, documentId, true)
  const [sent] = await inkAt(page, [point])
  return [here, sent]
}

/**
 * Leaves in the turn the pen next lifts: heard after the engine, and before
 * the frame that would have landed what was drawn.
 */
const leaveAsThePenLifts = (page: Page) =>
  page.evaluate(() => {
    document
      .querySelector("canvas")!
      .addEventListener("pointerup", () => window.engine.dispose(), {
        once: true,
      })
  })

async function dragThenLeave(page: Page, origin: { x: number; y: number }) {
  await page.mouse.move(origin.x + 10, origin.y + 40)
  await page.mouse.down()
  await page.mouse.move(origin.x + 60, origin.y + 80, { steps: 20 })
  await leaveAsThePenLifts(page)
  await page.mouse.up()
  await gone(page)
}

test("a stroke lifted just before leaving is saved and sent", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await dragThenLeave(page, origin)

  expect(await reopenedInk(page, documentId, { x: 35, y: 60 })).toEqual([
    "black",
    "black",
  ])
})

test("a shape let go just before leaving is saved and sent", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await page.evaluate(async () => {
    await window.engine.dispatch({ type: "addVectorLayer" })
    await window.engine.dispatch({ type: "setTool", tool: "rectangle" })
  })
  await dragThenLeave(page, origin)

  // Inside the box, and off its diagonal, so it is no stroke.
  expect(await reopenedInk(page, documentId, { x: 50, y: 50 })).toEqual([
    "black",
    "black",
  ])
})

test("a clear followed at once by leaving is saved and sent", async ({
  page,
}) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 40)
  await page.evaluate(() => window.engine.save())
  expect((await account(page)).tiles).not.toEqual([])
  const painted = { x: 20, y: 40 }
  expect(await inkAt(page, [painted])).toEqual(["black"])

  await page.evaluate(
    (id) => {
      void window.engine.dispatch({ type: "clearLayer", id })
      window.engine.dispose()
    },
    await activeLayerId(page)
  )
  await gone(page)

  expect(errors).toEqual([])
  expect(await reopenedInk(page, documentId, painted)).toEqual([
    "paper",
    "paper",
  ])
})

test("a picture placed just before leaving is saved and sent", async ({
  page,
}) => {
  const documentId = newId()
  await openWithCloud(page, documentId)
  await page.evaluate(() => {
    const red = new Uint8ClampedArray(20 * 20 * 4)
    for (let at = 0; at < red.length; at += 4) red.set([255, 0, 0, 255], at)
    // Encoded into a file before it is recorded, which is a wait of its own.
    void window.engine.dispatch({
      type: "placeImage",
      image: { width: 20, height: 20, pixels: red },
    })
    window.engine.dispose()
  })
  await gone(page)

  expect(await reopenedInk(page, documentId, { x: 100, y: 60 })).toEqual([
    "red",
    "red",
  ])
})

test("a clear behind a reading wand click reaches the account as the canvas is left", async ({
  page,
}) => {
  const documentId = newId()
  await reopenOverStored(page, documentId)
  await loadTheRest(page)
  // Nothing else is owed to the account.
  expect(await syncStatus(page)).toBe("fully-synced")
  const before = (await account(page)).tiles

  await page.evaluate(
    (commands) => {
      for (const command of commands) void window.engine.dispatch(command)
      window.engine.dispose()
    },
    [
      wandAt(BESIDE),
      { type: "clearLayer" as const, id: await activeLayerId(page) },
    ]
  )
  await gone(page)

  expect((await account(page)).tiles).not.toEqual(before)
})

/* 67: what is only being previewed as the canvas is left. */

/**
 * A red square at (90..110, 50..70) in the account, with a stroke along y = 20
 * still owed to it, and every preview the account is sent kept.
 */
async function placedAndOwed(page: Page, documentId: string) {
  const origin = await openWithCloud(page, documentId)
  await page.evaluate(
    async ([id, width, height]) => {
      window.engine.dispose()
      window.remountEngine({
        persistence: { documentId: id as string },
        cloud: {
          remote: window.fakeCloud.remote,
          idleMs: 60_000,
          onPreview: ({ bytes }) => (window.sentPreview = bytes),
        },
      })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
      const red = new Uint8ClampedArray(20 * 20 * 4)
      for (let at = 0; at < red.length; at += 4) red.set([255, 0, 0, 255], at)
      await window.engine.dispatch({
        type: "placeImage",
        image: { width: 20, height: 20, pixels: red },
      })
      await window.engine.save()
    },
    [documentId, WIDTH, HEIGHT] as const
  )
  const imageId = await activeLayerId(page)
  await page.evaluate(() => window.engine.dispatch({ type: "addLayer" }))
  await paint(page, origin, 20)
  return { imageId, paintId: await activeLayerId(page) }
}

/** What the preview the account was last sent shows at each point. */
const previewInk = (page: Page, points: { x: number; y: number }[]) =>
  page.evaluate(async (points) => {
    const picture = await createImageBitmap(
      new Blob([window.sentPreview!.slice()])
    )
    const context = new OffscreenCanvas(
      picture.width,
      picture.height
    ).getContext("2d")!
    context.drawImage(picture, 0, 0)
    return points.map(({ x, y }) => {
      const [red, green] = context.getImageData(x, y, 1, 1).data
      if (green! > 200) return "paper"
      return red! > 200 ? "red" : "black"
    })
  }, points)

/** Where the account says the placed picture is. */
const sentPlacement = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const { structure } = await window.fakeCloud.remote.documentMeta()
    return structure!.layers.find((layer) => layer.id === id)!.placed!.placement
  }, id)

/** Picks the picture up and moves it 50 px right, without putting it down. */
const moveImage = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    await window.engine.dispatch({ type: "beginImageTransform", id })
    const from = window.engine.getSnapshot().imageTransform!.placement
    await window.engine.dispatch({
      type: "adjustImageTransform",
      placement: { ...from, x: from.x + 50 },
    })
  }, id)

/** Where the square was placed, and where the move takes it. */
const PUT = { x: 100, y: 60 }
const TAKEN = { x: 150, y: 60 }

test("an image being moved as the canvas is left is sent where it was picked up", async ({
  page,
}) => {
  const documentId = newId()
  const { imageId } = await placedAndOwed(page, documentId)
  await moveImage(page, imageId)
  await page.evaluate(() => window.engine.dispose())
  await gone(page)

  expect(await sentPlacement(page, imageId)).toMatchObject(PUT)
  expect(await previewInk(page, [PUT, TAKEN])).toEqual(["red", "paper"])
  expect(await reopenedInk(page, documentId, PUT)).toEqual(["red", "red"])
})

test("an image put down behind a reading wand as the canvas is left stays put down", async ({
  page,
}) => {
  const documentId = newId()
  const { imageId } = await placedAndOwed(page, documentId)
  await moveImage(page, imageId)
  await page.evaluate(
    (commands) => {
      for (const command of commands) void window.engine.dispatch(command)
      window.engine.dispose()
    },
    [wandAt({ x: 5, y: 110 }), { type: "commitImageTransform" as const }]
  )
  await gone(page)

  expect(await sentPlacement(page, imageId)).toMatchObject(TAKEN)
  expect(await previewInk(page, [PUT, TAKEN])).toEqual(["paper", "red"])
  expect(await reopenedInk(page, documentId, TAKEN)).toEqual(["red", "red"])
})

test("a painted layer being moved as the canvas is left is pictured where it was", async ({
  page,
}) => {
  const documentId = newId()
  const { paintId } = await placedAndOwed(page, documentId)
  await page.evaluate(async (id) => {
    await window.engine.dispatch({ type: "beginLayerTransform", id })
    const from = window.engine.getSnapshot().layerTransform!.placement
    await window.engine.dispatch({
      type: "adjustLayerTransform",
      placement: { ...from, x: from.x + 100 },
    })
  }, paintId)
  await page.evaluate(() => window.engine.dispose())
  await gone(page)

  const points = [
    { x: 20, y: 20 },
    { x: 120, y: 20 },
  ]
  expect(await previewInk(page, points)).toEqual(["black", "paper"])
})

test("a filter still open as the canvas is left is not in the picture sent", async ({
  page,
}) => {
  const documentId = newId()
  const { paintId } = await placedAndOwed(page, documentId)
  await page.evaluate(async (id) => {
    await window.engine.dispatch({ type: "beginFilter", id, kind: "hsl" })
    await window.engine.dispatch({
      type: "previewFilter",
      filter: { kind: "hsl", hue: 0, saturation: 0, lightness: 100 },
    })
  }, paintId)
  await page.evaluate(() => window.engine.dispose())
  await gone(page)

  expect(await previewInk(page, [{ x: 20, y: 20 }])).toEqual(["black"])
})

test("an image being moved when the graphics device is lost is let go", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const request = GPUAdapter.prototype.requestDevice
    GPUAdapter.prototype.requestDevice = async function (...args) {
      const device = await request.apply(this, args)
      Object.assign(window, { loseDevice: () => device.destroy() })
      return device
    }
  })
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  const documentId = newId()
  const { imageId } = await placedAndOwed(page, documentId)
  await moveImage(page, imageId)

  await page.evaluate(() =>
    (window as unknown as { loseDevice(): void }).loseDevice()
  )
  await expect
    .poll(() =>
      page.evaluate(() => window.engine.getSnapshot().imageTransform === null)
    )
    .toBe(true)
  await page.evaluate(() => window.engine.dispose())
  await gone(page)

  expect(errors).toEqual([])
  // This device kept the picture where it was picked up.
  await reopenSized(page, documentId, false)
  expect(await inkAt(page, [PUT, TAKEN])).toEqual(["red", "paper"])
})

/* 68: a save while something is only being previewed, on a canvas left open. */

type Previewed = Awaited<ReturnType<typeof placedAndOwed>> & {
  page: Page
  origin: { x: number; y: number }
}

/** Moves what was picked up 100 px right, without putting it down. */
const moveLayer = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    await window.engine.dispatch({ type: "beginLayerTransform", id })
    const from = window.engine.getSnapshot().layerTransform!.placement
    await window.engine.dispatch({
      type: "adjustLayerTransform",
      placement: { ...from, x: from.x + 100 },
    })
  }, id)

const previews: {
  name: string
  start: (previewed: Previewed) => Promise<unknown>
  cancel:
    | "cancelImageTransform"
    | "cancelLayerTransform"
    | "cancelFilter"
    | "cancelVectorTransform"
  points: { x: number; y: number }[]
  /** What the painting holds at each point, and what the canvas shows. */
  painted: string[]
  shown: string[]
}[] = [
  {
    name: "an image being moved",
    start: ({ page, imageId }) => moveImage(page, imageId),
    cancel: "cancelImageTransform",
    points: [PUT, TAKEN],
    painted: ["red", "paper"],
    shown: ["paper", "red"],
  },
  {
    name: "a painted layer being moved",
    start: ({ page, paintId }) => moveLayer(page, paintId),
    cancel: "cancelLayerTransform",
    points: [
      { x: 20, y: 20 },
      { x: 120, y: 20 },
    ],
    painted: ["black", "paper"],
    shown: ["paper", "black"],
  },
  {
    name: "what a selection lifted being moved",
    start: async ({ page, paintId }) => {
      await page.evaluate(() =>
        window.engine.dispatch({
          type: "selectShape",
          shape: "rect",
          x: 0,
          y: 0,
          width: 40,
          height: 40,
        })
      )
      await moveLayer(page, paintId)
    },
    cancel: "cancelLayerTransform",
    points: [
      { x: 20, y: 20 },
      { x: 120, y: 20 },
    ],
    painted: ["black", "paper"],
    shown: ["paper", "black"],
  },
  {
    name: "an open filter",
    start: ({ page, paintId }) =>
      page.evaluate(async (id) => {
        await window.engine.dispatch({ type: "beginFilter", id, kind: "hsl" })
        await window.engine.dispatch({
          type: "previewFilter",
          filter: { kind: "hsl", hue: 0, saturation: 0, lightness: 100 },
        })
      }, paintId),
    cancel: "cancelFilter",
    points: [{ x: 20, y: 20 }],
    painted: ["black"],
    shown: ["paper"],
  },
  {
    name: "shapes being moved",
    start: async ({ page, origin }) => {
      await page.evaluate(async () => {
        await window.engine.dispatch({ type: "addVectorLayer" })
        await window.engine.dispatch({ type: "setTool", tool: "rectangle" })
      })
      const before = await steps(page)
      await page.mouse.move(origin.x + 10, origin.y + 40)
      await page.mouse.down()
      await page.mouse.move(origin.x + 60, origin.y + 80, { steps: 20 })
      await page.mouse.up()
      await expect.poll(() => steps(page)).toBeGreaterThan(before)
      await page.evaluate(async () => {
        await window.engine.dispatch({
          type: "selectVectorRegion",
          region: { x: 50, y: 50 },
        })
        await window.engine.dispatch({ type: "beginVectorTransform" })
        await window.engine.dispatch({
          type: "adjustVectorTransform",
          matrix: [1, 0, 0, 1, 100, 0],
          snap: false,
        })
      })
    },
    cancel: "cancelVectorTransform",
    points: [
      { x: 50, y: 50 },
      { x: 150, y: 50 },
    ],
    painted: ["black", "paper"],
    shown: ["paper", "black"],
  },
]

for (const { name, start, cancel, points, painted, shown } of previews)
  test(`a save during ${name} pictures the painting without it`, async ({
    page,
  }) => {
    const documentId = newId()
    const layers = await placedAndOwed(page, documentId)
    const box = (await page.locator("canvas").boundingBox())!
    await start({ page, origin: { x: box.x, y: box.y }, ...layers })
    await expect.poll(() => inkAt(page, points)).toEqual(shown)
    const canvas = () =>
      page.evaluate(async () =>
        Array.from((await window.engine.readPixels()).data)
      )
    const before = await canvas()

    await page.evaluate(() => window.engine.save())
    expect(await syncStatus(page)).toBe("fully-synced")
    expect(await previewInk(page, points)).toEqual(painted)
    // What is being previewed is on the canvas as it was, to the texel.
    expect(await canvas()).toEqual(before)

    await page.evaluate((type) => window.engine.dispatch({ type }), cancel)
    expect(await inkAt(page, points)).toEqual(painted)
  })
