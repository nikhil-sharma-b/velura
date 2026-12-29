import { expect, type Page, test } from "@playwright/test"

import { BUILTIN_BRUSHES } from "../../engine/brush/presets"
import { BUILTIN_VECTOR_BRUSHES } from "../../engine/brush/vector-brush"

/**
 * Brushes made signed out, on the first visit to the library after signing in
 * (app redesign code 41). The harness page is that moment on its own.
 */

const PAGE = "http://127.0.0.1:3101/tests/harness/carry-over.html"
const brush = BUILTIN_BRUSHES[0]
const nib = BUILTIN_VECTOR_BRUSHES[0]

/** One raster brush and two vector ones, the second of them starred. */
async function seed(page: Page) {
  await page.addInitScript(
    ([raster, vector]) => {
      if (localStorage.getItem("velura.brushes")) return
      localStorage.setItem("velura.brushes", raster)
      localStorage.setItem("velura.vector-brushes", vector)
    },
    [
      JSON.stringify({
        brushes: [
          { id: "a", name: "Old ink", set: "My inks", order: 0, brush },
        ],
        textures: [],
      }),
      JSON.stringify({
        brushes: [
          { id: "v", name: "Old nib", set: "My nibs", order: 0, brush: nib },
          { id: "w", name: "Reed", set: "My nibs", order: 1, brush: nib },
        ].map((row) => ({
          ...row,
          brush: { ...nib, id: row.id, name: row.name },
        })),
        favourites: ["w"],
      }),
    ] as const
  )
}

/** One raster brush on a paper this browser keeps: two texels, 10 and 200. */
const papered = JSON.stringify({
  brushes: [
    {
      id: "a",
      name: "Old ink",
      set: "My inks",
      order: 0,
      brush: {
        ...brush,
        grain: { textureId: "t", scale: 1, depth: 0.5, movement: 0 },
      },
    },
  ],
  textures: [{ id: "t", name: "Paper", width: 2, height: 1, data: "Csg=" }],
})

const sent = (page: Page) =>
  page.evaluate(() => window.accountCalls.map(({ name }) => name))

const refuse = (page: Page, names: string[]) =>
  page.addInitScript((names) => {
    window.refusedBrushes = names
  }, names)

/** The vector brushes and stars the account was given on this visit. */
const given = (page: Page) =>
  page.evaluate(() =>
    window.accountCalls.flatMap(({ name, args }) =>
      name === "vectorBrushes:save"
        ? [`${args.set}: ${(args.definition as { name: string }).name}`]
        : name === "brushes:setFavourite"
          ? [`star ${args.brushId}`]
          : []
    )
  )

const kept = (page: Page) =>
  page.evaluate(() => {
    const { brushes, favourites } = JSON.parse(
      localStorage.getItem("velura.vector-brushes")!
    ) as { brushes: { name: string }[]; favourites: string[] }
    return { brushes: brushes.map(({ name }) => name), favourites }
  })

test("vector brushes move with the raster ones, and one toast counts them", async ({
  page,
}) => {
  await seed(page)
  await page.goto(PAGE)
  await expect(
    page.getByText("3 brushes are now on your account.")
  ).toBeVisible()
  expect(await given(page)).toEqual([
    "My nibs: Old nib",
    "My nibs: Reed",
    "star row-3",
  ])
  expect(await kept(page)).toEqual({ brushes: [], favourites: [] })
})

test("a vector brush that fails is safe here, said so, and moves next time", async ({
  page,
}) => {
  await seed(page)
  await refuse(page, ["Reed"])
  await page.goto(PAGE)
  await expect(
    page.getByText("2 brushes are now on your account.")
  ).toBeVisible()
  const failed = page.locator("[data-sonner-toast][data-type=error]")
  await expect(failed).toHaveText(
    "Some brushes could not be saved to your account. They are safe on this device and will retry next time."
  )
  // One line, as 13s draws the drawings' own.
  expect((await failed.boundingBox())!.height).toBe(44)
  expect(await kept(page)).toEqual({ brushes: ["Reed"], favourites: ["w"] })

  await refuse(page, [])
  await page.reload()
  await expect(
    page.getByText("Your brush is now on your account.")
  ).toBeVisible()
  expect(await given(page)).toEqual(["My nibs: Reed", "star row-1"])
  expect(await kept(page)).toEqual({ brushes: [], favourites: [] })
})

test("a texture that went up ahead of its brush is not sent again", async ({
  page,
}) => {
  await page.addInitScript((raster) => {
    if (localStorage.getItem("velura.brushes")) return
    localStorage.setItem("velura.brushes", raster)
  }, papered)
  await refuse(page, ["Old ink"])
  await page.goto(PAGE)
  await expect(
    page.locator("[data-sonner-toast][data-type=error]")
  ).toBeVisible()
  expect(await sent(page)).toEqual(["brushes:saveTexture"])

  await refuse(page, [])
  await page.addInitScript(() => {
    window.accountTextures = [
      {
        _id: "held",
        name: "Paper",
        width: 2,
        height: 1,
        data: new Uint8Array([10, 200]).buffer,
      },
    ]
  })
  await page.reload()
  await expect(
    page.getByText("Your brush is now on your account.")
  ).toBeVisible()
  expect(await sent(page)).toEqual(["brushes:save"])
  expect(
    await page.evaluate(
      () => (window.accountCalls[0].args.definition as { grain: object }).grain
    )
  ).toMatchObject({ textureId: "held" })
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("velura.brushes")!).textures
    )
  ).toEqual([])
})

test("the library opened again mid-move waits, and moves nothing twice", async ({
  page,
  context,
}) => {
  await seed(page)
  await page.addInitScript(() => {
    window.heldBrush = "Reed"
  })
  await page.goto(PAGE)
  await expect.poll(() => given(page)).toHaveLength(2)

  const again = await context.newPage()
  await again.goto(PAGE)
  await expect
    .poll(() =>
      again.evaluate(async () => (await navigator.locks.query()).pending)
    )
    .toMatchObject([{ name: "velura:carry-brushes" }])
  expect(await given(again)).toEqual([])

  await page.evaluate(() => window.answer())
  await expect(
    page.getByText("3 brushes are now on your account.")
  ).toBeVisible()
  // The one that waited has the lock, and then is done with it.
  await expect
    .poll(() =>
      again.evaluate(async () => {
        const { held, pending } = await navigator.locks.query()
        return [...held!, ...pending!].length
      })
    )
    .toBe(0)
  expect(await given(again)).toEqual([])
  expect(await kept(page)).toEqual({ brushes: [], favourites: [] })
})
