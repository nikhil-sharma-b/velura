import { expect, test, type Page } from "@playwright/test"

declare global {
  interface Window {
    fakeCloud: ReturnType<Window["createFakeCloud"]>
  }
}

/**
 * 20: version restore points, driven through the same seams the panel uses —
 * `engine.restorePoints()` and `engine.restoreVersion()` over the faked
 * `RemoteIndex` in `tests/harness/fake-cloud.ts`.
 *
 * These are browser tests because a restore is a GPU write before it is
 * anything else: what it puts back has to be visible in `readPixels`, not
 * merely present in the tile index.
 */

const WIDTH = 200
const HEIGHT = 120
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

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
      await window.engine.dispatch({ type: "setBrush", radius: 8 })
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
  await page.mouse.move(origin.x + 60, origin.y + y, { steps: 20 })
  await page.mouse.up()
  await page.waitForFunction(
    (steps) => window.engine.historyUsage().steps > steps,
    before
  )
}

/**
 * Is there ink at this canvas pixel? The harness paints white on a dark
 * ground, so a marked pixel is bright in every channel (as in history.spec).
 */
async function painted(page: Page, x: number, y: number) {
  // The mark is composited on the next frame and read back after that.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  )
  const pixel = await page.evaluate(
    async ([px, py]) => {
      const pixels = await window.engine.readPixels()
      const offset = (py! * pixels.width + px!) * 4
      return Array.from(pixels.data.slice(offset, offset + 4))
    },
    [x, y] as const
  )
  return pixel[0]! < 128 && pixel[2]! < 128
}

const restorePoints = (page: Page) =>
  page.evaluate(() => window.engine.restorePoints())

/** A stroke at 30 synced, and one at 90 on top of it; the first one's point. */
async function twoFlushes(page: Page, origin: { x: number; y: number }) {
  await paint(page, origin, 30)
  await page.evaluate(() => window.engine.save())
  const [earlier] = await restorePoints(page)
  await paint(page, origin, 90)
  await page.evaluate(() => window.engine.save())
  return earlier!
}

test("a flush writes a restore point, and restoring one brings back the earlier state", async ({
  page,
}) => {
  const origin = await openWithCloud(page, newId())

  // The state worth going back to: one stroke, flushed.
  await paint(page, origin, 30)
  await page.evaluate(() => window.engine.save())
  const [earlier] = await restorePoints(page)
  expect(earlier).toBeDefined()

  // A later session paints over it — the work undo cannot reach once closed.
  await paint(page, origin, 90)
  expect(await painted(page, 30, 90)).toBe(true)

  const restored = await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier!.id
  )
  expect(restored).toBe(true)

  // Back to the flushed state: the first stroke is there, the second is not.
  expect(await painted(page, 30, 30)).toBe(true)
  expect(await painted(page, 30, 90)).toBe(false)
})

test("looking at a version leaves undo and redo as they were", async ({
  page,
}) => {
  const origin = await openWithCloud(page, newId())
  await paint(page, origin, 30)
  await page.evaluate(() => window.engine.save())
  const [earlier] = await restorePoints(page)
  await paint(page, origin, 60)
  await paint(page, origin, 90)
  const dispatch = (type: "undo" | "redo") =>
    page.evaluate((type) => window.engine.dispatch({ type }), type)
  await dispatch("undo")
  await dispatch("undo")

  const history = () =>
    page.evaluate(() => {
      const { canUndo, canRedo } = window.engine.getSnapshot()
      return { canUndo, canRedo, steps: window.engine.historyUsage().steps }
    })
  const before = await history()
  expect(before).toMatchObject({ canRedo: true })

  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier!.id
  )
  expect(await history()).toEqual({
    canUndo: false,
    canRedo: false,
    steps: before.steps,
  })
  // Back to now.
  await revert(page)
  await expect.poll(history).toEqual(before)

  await dispatch("redo")
  expect(await painted(page, 30, 60)).toBe(true)
  await dispatch("redo")
  expect(await painted(page, 30, 90)).toBe(true)
  // Those steps and nothing else: the version is not one of them.
  expect(await history()).toMatchObject({ canRedo: false })
  await dispatch("redo")
  expect(await painted(page, 30, 90)).toBe(true)
})

test("an undone layer and its shape are redone after a version that had them", async ({
  page,
}) => {
  const origin = await openWithCloud(page, newId())
  await paint(page, origin, 30)
  const steps = () => page.evaluate(() => window.engine.historyUsage().steps)
  const layers = () =>
    page.evaluate(() => window.engine.getSnapshot().layers.length)
  const dispatch = (type: "undo" | "redo") =>
    page.evaluate((type) => window.engine.dispatch({ type }), type)
  const before = await layers()
  const paintLayer = await page.evaluate(
    () => window.engine.getSnapshot().activeLayerId
  )

  const id = await page.evaluate(async () => {
    await window.engine.dispatch({ type: "addVectorLayer" })
    return window.engine.getSnapshot().activeLayerId
  })
  await page.evaluate(
    (id) =>
      window.engine.dispatch({
        type: "editVectorLayer",
        id,
        commands: [
          {
            type: "add",
            object: {
              id: "square",
              geometry: {
                kind: "rect",
                x: 20,
                y: 70,
                width: 40,
                height: 30,
              },
              transform: [1, 0, 0, 1, 0, 0],
              style: {
                fill: { color: "#000000", opacity: 1, rule: "nonzero" },
                stroke: null,
              },
            },
          },
        ],
      }),
    id
  )
  await expect.poll(steps).toBe(3)
  await page.evaluate(
    (id) => window.engine.dispatch({ type: "selectLayer", id }),
    paintLayer
  )
  await paint(page, origin, 50)
  await page.evaluate(() => window.engine.save())
  const [withShape] = await restorePoints(page)
  await dispatch("undo")
  await dispatch("undo")
  await dispatch("undo")
  expect(await layers()).toBe(before)

  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    withShape!.id
  )
  expect(await painted(page, 40, 85)).toBe(true)
  expect(await revert(page)).toBe(true)
  expect(await layers()).toBe(before)
  expect(await painted(page, 40, 85)).toBe(false)

  // Step by step: the version itself would bring the last stroke at once.
  await dispatch("redo")
  await dispatch("redo")
  expect(await layers()).toBe(before + 1)
  expect(await painted(page, 40, 85)).toBe(true)
  expect(await painted(page, 30, 50)).toBe(false)
  await dispatch("redo")
  expect(await painted(page, 30, 50)).toBe(true)
  expect(await painted(page, 30, 30)).toBe(true)
})

test("looking at the painting as it is takes nothing back with it", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  const current = await flushedPoint(page, origin)
  const steps = () => page.evaluate(() => window.engine.historyUsage().steps)
  const before = await steps()

  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    current.id
  )
  expect(await canRevert(page)).toBe(true)
  expect(await revert(page)).toBe(true)

  expect(await steps()).toBe(before)
  expect(await painted(page, 30, 30)).toBe(true)

  // Nor with nothing drawn since it was opened, when there is no step at all.
  await reopen(page, documentId)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    current.id
  )
  expect(
    await page.evaluate(() => window.engine.getSnapshot().previewingVersion)
  ).toBe(true)
  expect(await revert(page)).toBe(true)
  expect(await painted(page, 30, 30)).toBe(true)
})

test("a restore point is a set of tile hashes, not a copy of the pixels", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 30)
  await page.evaluate(() => window.engine.save())

  // Flushing the same document again with nothing painted between writes a
  // second restore point whose tiles are the *same* hashes: history costs
  // rows, not storage.
  await page.evaluate(() => window.engine.save())
  const points = await restorePoints(page)
  expect(points.length).toBeGreaterThanOrEqual(1)

  const snapshots = await page.evaluate(
    async (ids) =>
      await Promise.all(
        (ids as string[]).map((id) =>
          window.fakeCloud.remote.versionSnapshot(id)
        )
      ),
    points.map((point) => point.id)
  )
  const hashesOf = (snapshot: (typeof snapshots)[number]) =>
    snapshot.tiles.map((tile) => tile.hash).sort()
  for (const snapshot of snapshots)
    expect(hashesOf(snapshot)).toEqual(hashesOf(snapshots[0]!))
})

test("restore points decay: frequent for the last day, sparse for the week", async ({
  page,
}) => {
  const origin = await openWithCloud(page, newId())

  // A fortnight, one flush per simulated hour. Only some hours paint: what
  // is under test here is the ladder the flushes leave behind, and 336
  // strokes through the pen would spend the test's time on the renderer.
  // Pixel-level restore is covered by the tests above; the decay rule itself
  // by tests/unit/version-retention.test.ts.
  for (let hour = 0; hour < 14 * 24; hour++) {
    if (hour % 24 === 0) await paint(page, origin, 20 + (hour % 80))
    await page.evaluate(() => window.engine.save())
    await page.evaluate((by) => window.fakeCloud.ageVersions(by), HOUR)
  }
  await page.evaluate(() => window.engine.save())

  const points = await restorePoints(page)
  const newest = points[0]!.createdAt
  // Bounded, and none of it older than the week the decay retains.
  expect(points.length).toBeLessThan(40)
  for (const point of points)
    expect(newest - point.createdAt).toBeLessThan(8 * DAY)
  // Both bands are represented: today at hourly resolution, and days behind it.
  expect(
    points.filter((p) => newest - p.createdAt < DAY).length
  ).toBeGreaterThan(5)
  expect(points.some((p) => newest - p.createdAt >= DAY)).toBe(true)
})

/**
 * Reverting a preview. The panel offers "Cancel" on a previewed restore, and
 * what stands behind that button is `revertRestore` — which must refuse
 * rather than undo the wrong step once the artist has painted over the
 * preview (see `engine.canRevertRestore`).
 */

const canRevert = (page: Page) =>
  page.evaluate(() => window.engine.canRevertRestore())

const revert = (page: Page) =>
  page.evaluate(() => window.engine.revertRestore())

/** Paints a stroke, flushes it, and hands back that flush's restore point. */
async function flushedPoint(page: Page, origin: { x: number; y: number }) {
  await paint(page, origin, 30)
  await page.evaluate(() => window.engine.save())
  const [point] = await restorePoints(page)
  return point!
}

test("reverting a preview puts the artist back where they started", async ({
  page,
}) => {
  const origin = await openWithCloud(page, newId())
  const earlier = await flushedPoint(page, origin)
  await paint(page, origin, 90)

  expect(await canRevert(page)).toBe(false)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier.id
  )
  expect(await canRevert(page)).toBe(true)
  expect(await painted(page, 30, 90)).toBe(false)

  expect(await revert(page)).toBe(true)

  // The work the preview covered is back, and the preview is not.
  expect(await painted(page, 30, 90)).toBe(true)
  expect(await painted(page, 30, 30)).toBe(true)
  // Nothing left to revert: a second Cancel must not eat the stroke beneath.
  expect(await canRevert(page)).toBe(false)
  expect(await revert(page)).toBe(false)
})

test("a preview takes no paint, and nothing else that changes the document", async ({
  page,
}) => {
  const origin = await openWithCloud(page, newId())
  const earlier = await flushedPoint(page, origin)
  await paint(page, origin, 90)
  const previewing = () =>
    page.evaluate(() => window.engine.getSnapshot().previewingVersion)
  expect(await previewing()).toBe(false)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier.id
  )
  expect(await previewing()).toBe(true)
  const steps = () => page.evaluate(() => window.engine.historyUsage().steps)
  const before = await steps()

  await page.mouse.move(origin.x + 10, origin.y + 60)
  await page.mouse.down()
  await page.mouse.move(origin.x + 60, origin.y + 60, { steps: 20 })
  await page.mouse.up()
  await page.evaluate(() => window.engine.dispatch({ type: "addLayer" }))
  await page.evaluate(() => window.engine.dispatch({ type: "clearDocument" }))
  expect(await painted(page, 30, 60)).toBe(false)
  expect(await painted(page, 30, 30)).toBe(true)
  expect(await steps()).toBe(before)

  // So there is always one thing to take back, and it is the preview.
  expect(await revert(page)).toBe(true)
  expect(await previewing()).toBe(false)
  expect(await painted(page, 30, 90)).toBe(true)
  await paint(page, origin, 60)
  expect(await painted(page, 30, 60)).toBe(true)
})

test("previewing a second point leaves one to take back, not two", async ({
  page,
}) => {
  const origin = await openWithCloud(page, newId())
  const first = await flushedPoint(page, origin)
  await paint(page, origin, 60)
  await page.evaluate(() => window.engine.save())
  const points = await restorePoints(page)
  const second = points.find((point) => point.id !== first.id)!
  await paint(page, origin, 90)
  const own = await page.evaluate(() => window.engine.historyUsage().steps)

  // Picked in the panel while the first is still on the canvas.
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    first.id
  )
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    second.id
  )

  expect(await page.evaluate(() => window.engine.historyUsage().steps)).toBe(
    own
  )
  expect(await painted(page, 30, 60)).toBe(true)

  // One that will not open leaves the one that is there.
  await page.evaluate(() => window.fakeCloud.dropVersions())
  expect(
    await page.evaluate(
      (versionId) =>
        window.engine.restoreVersion(versionId as string).catch(() => "failed"),
      first.id
    )
  ).toBe("failed")
  expect(await canRevert(page)).toBe(true)
  expect(await painted(page, 30, 60)).toBe(true)
  expect(await painted(page, 30, 90)).toBe(false)

  // One revert is enough to get the whole session's work back.
  expect(await revert(page)).toBe(true)
  expect(await painted(page, 30, 90)).toBe(true)
})

/** Opens the same document again against the same fake cloud, as a reload would. */
async function reopen(page: Page, documentId: string) {
  await page.evaluate(
    async ([width, height, id]) => {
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
}

test("a preview that is never kept is not saved, so a reload comes back to now", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 30)
  await page.evaluate(() => window.engine.save())
  const [earlier] = await restorePoints(page)
  await paint(page, origin, 90)
  await page.evaluate(() => window.engine.save())
  const versionsBefore = (await restorePoints(page)).length

  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier!.id
  )
  expect(await painted(page, 30, 90)).toBe(false)
  // What a hidden or closing tab asks for — and what an idle flush would do.
  await page.evaluate(() => window.engine.save())

  // The tab goes without the preview being taken back: nothing reverts it.
  await reopen(page, documentId)

  expect(await painted(page, 30, 90)).toBe(true)
  expect((await restorePoints(page)).length).toBe(versionsBefore)
})

test("keeping a preview saves it, locally and to the cloud", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  await paint(page, origin, 30)
  await page.evaluate(() => window.engine.save())
  const [earlier] = await restorePoints(page)
  await paint(page, origin, 90)
  await page.evaluate(() => window.engine.save())

  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier!.id
  )
  await page.evaluate(() => window.engine.keepRestore())
  expect(await page.evaluate(() => window.engine.canRevertRestore())).toBe(
    false
  )

  await reopen(page, documentId)
  expect(await painted(page, 30, 90)).toBe(false)
  expect(await painted(page, 30, 30)).toBe(true)
})

test("a kept version is painted on and undone like any other work", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  const earlier = await twoFlushes(page, origin)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier.id
  )
  await page.evaluate(() => window.engine.keepRestore())
  await paint(page, origin, 60)
  await page.evaluate(() => window.engine.save())
  await reopen(page, documentId)
  expect(await painted(page, 30, 60)).toBe(true)
  expect(await painted(page, 30, 90)).toBe(false)
})

test("a kept version is one undo step from what it replaced", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  const earlier = await twoFlushes(page, origin)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier.id
  )
  await page.evaluate(() => window.engine.keepRestore())
  // It is no longer the preview's to take back, and undo has it instead.
  expect(await revert(page)).toBe(false)
  expect(await painted(page, 30, 90)).toBe(false)
  await page.evaluate(() => window.engine.dispatch({ type: "undo" }))
  expect(await painted(page, 30, 90)).toBe(true)
})

test("keeping a preview first saves what it replaces as a version to come back to", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  const earlier = await twoFlushes(page, origin)
  // Not yet sent anywhere, and so in no version.
  await paint(page, origin, 60)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier.id
  )
  expect(await page.evaluate(() => window.engine.keepRestore())).toEqual({
    synced: true,
  })

  const [restored, saved] = await page.evaluate(async () =>
    (await window.engine.restorePoints()).map((point) => ({
      id: point.id,
      beforeRestore: !!point.beforeRestore,
      pictured: (point.picture?.byteLength ?? 0) > 0,
    }))
  )
  expect(restored).toMatchObject({ beforeRestore: false, pictured: true })
  expect(saved).toMatchObject({ beforeRestore: true, pictured: true })

  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    saved!.id
  )
  for (const y of [30, 60, 90]) expect(await painted(page, 30, y)).toBe(true)
})

test("undo waits out a preview on trial, and comes back once it is kept", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  const earlier = await twoFlushes(page, origin)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier.id
  )
  const canUndo = () => page.evaluate(() => window.engine.getSnapshot().canUndo)
  expect(await canUndo()).toBe(false)
  // "Back to now" is the way out; an undo slipping past it is refused.
  await page.evaluate(() => window.engine.dispatch({ type: "undo" }))
  expect(await canRevert(page)).toBe(true)
  expect(await painted(page, 30, 90)).toBe(false)

  await page.evaluate(() => window.engine.keepRestore())
  expect(await canUndo()).toBe(true)
  expect(await canRevert(page)).toBe(false)
})

test("a preview is not kept while the cloud cannot take what it replaces", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  const earlier = await twoFlushes(page, origin)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier.id
  )
  await page.evaluate(() => window.fakeCloud.setFailing(true))
  const kept = () =>
    page.evaluate(() => window.engine.keepRestore().catch(() => "failed"))
  expect(await kept()).toBe("failed")

  // Still only looked at, with the way back open, and to be tried again.
  expect(await canRevert(page)).toBe(true)
  expect(await painted(page, 30, 90)).toBe(false)
  await page.evaluate(() => window.fakeCloud.setFailing(false))
  expect(await kept()).toEqual({ synced: true })
  expect(await painted(page, 30, 90)).toBe(false)
})

test("keeping a preview says when it reached this device but not the cloud", async ({
  page,
}) => {
  const documentId = newId()
  const origin = await openWithCloud(page, documentId)
  const earlier = await twoFlushes(page, origin)
  await page.evaluate(
    (versionId) => window.engine.restoreVersion(versionId as string),
    earlier.id
  )
  // What it replaces gets through, and the version itself does not.
  await page.evaluate(() => window.fakeCloud.setFailing(true, 1))
  const kept = await page.evaluate(() => window.engine.keepRestore())
  expect(kept.synced).toBe(false)

  // Kept all the same: it is the document on this device now.
  await page.evaluate(() => window.fakeCloud.setFailing(false))
  await reopen(page, documentId)
  expect(await painted(page, 30, 90)).toBe(false)
  expect(await painted(page, 30, 30)).toBe(true)
})
