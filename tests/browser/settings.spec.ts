import type { Locator, Page } from "@playwright/test"

import {
  type Answers,
  type Args,
  fakeAccount,
  LATER,
  signedIn,
} from "./fake-account"
import { openSettings } from "./open-settings"
import { expect, test } from "./studio-test"

/**
 * The Settings dialog (32): its sections, the switches that are the edges'
 * pins, how the pen is read, and how it all stands with the account.
 */

const APP = "http://127.0.0.1:3101"

async function ready(page: Page) {
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready",
    { timeout: 20_000 }
  )
}

async function openStudio(page: Page) {
  await page.goto("/")
  await ready(page)
}

const tab = (dialog: Locator, name: string) => dialog.getByRole("tab", { name })
const edge = (dialog: Locator, name: string) =>
  dialog.getByRole("switch", { name: `${name} edge` })

test("has a section for each kind of setting, one Tab stop between them", async ({
  page,
}) => {
  await openStudio(page)
  const dialog = await openSettings(page)
  await expect(dialog.getByRole("tab")).toHaveText([
    "General",
    "Tools",
    "Pen",
    "Canvas",
    "Keyboard shortcuts",
  ])
  const box = await dialog.boundingBox()
  expect(box!.width).toBeCloseTo(720)
  expect(box!.height).toBeCloseTo(560)

  await tab(dialog, "General").focus()
  await page.keyboard.press("ArrowDown")
  await expect(tab(dialog, "Tools")).toBeFocused()
  await expect(
    dialog.getByRole("heading", { name: "Tools", exact: true })
  ).toBeVisible()
  await page.keyboard.press("Tab")
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()

  await openSettings(page)
  await dialog.getByRole("button", { name: "Close" }).click()
  await expect(dialog).toBeHidden()
})

test("an edge's switch and its pin are one setting", async ({ page }) => {
  await openStudio(page)
  const pin = (name: RegExp) => page.getByRole("button", { name })
  let dialog = await openSettings(page, "Tools")
  for (const name of ["Left", "Top", "Right", "Bottom"])
    await expect(edge(dialog, name)).toBeChecked()
  await edge(dialog, "Left").click()
  await expect(edge(dialog, "Left")).not.toBeChecked()
  await expect(dialog.getByRole("status")).toHaveText(
    "On this device. Sign in to keep them everywhere."
  )
  await page.keyboard.press("Escape")

  await expect(pin(/^Unpin tools on the left/)).toHaveCount(0)
  await pin(/^Unpin tools on the right/).click()
  dialog = await openSettings(page, "Tools")
  await expect(edge(dialog, "Right")).not.toBeChecked()
  await expect(edge(dialog, "Top")).toBeChecked()
  expect(await page.evaluate(() => localStorage.getItem("velura.edges"))).toBe(
    '["top","bottom"]'
  )
})

test.describe("pen", () => {
  const points = (dialog: Locator) =>
    dialog.getByRole("slider", { name: /^Point / })
  const pressure = (dialog: Locator) =>
    dialog.getByRole("slider", { name: "Pressure" })
  const reset = (dialog: Locator) =>
    dialog.getByRole("button", { name: "Reset", exact: true })

  /** Where on the page a point of the curve's square is, by its shares. */
  async function onCurve(dialog: Locator, x: number, y: number) {
    const ends = await Promise.all(
      [points(dialog).first(), points(dialog).last()].map((point) =>
        point.evaluate((element) => {
          const { e, f } = (element as SVGGElement).getScreenCTM()!
          return { x: e, y: f }
        })
      )
    )
    return {
      x: ends[0].x + (ends[1].x - ends[0].x) * x,
      y: ends[0].y + (ends[1].y - ends[0].y) * y,
    }
  }

  test("is opened from the palette, and its steps go from Light to Heavy", async ({
    page,
  }) => {
    await openStudio(page)
    await page.keyboard.press("ControlOrMeta+k")
    await page
      .getByRole("combobox", { name: "Search commands" })
      .fill("pen settings")
    await page.keyboard.press("Enter")
    const dialog = page.getByRole("dialog", { name: "Settings" })
    await expect(tab(dialog, "Pen")).toHaveAttribute("aria-selected", "true")

    await expect(reset(dialog)).toBeDisabled()
    await expect(pressure(dialog)).toHaveAttribute("aria-valuetext", "Default")
    await pressure(dialog).focus()
    for (const [key, step] of [
      ["ArrowRight", "Firm"],
      ["End", "Heavy"],
      ["Home", "Light"],
    ]) {
      await page.keyboard.press(key)
      await expect(pressure(dialog)).toHaveAttribute("aria-valuetext", step)
    }
    await reset(dialog).click()
    await expect(pressure(dialog)).toHaveAttribute("aria-valuetext", "Default")
    await expect(reset(dialog)).toBeDisabled()
  })

  test("the curve takes a point, moves it by hand and by key, and lets it go", async ({
    page,
  }) => {
    await openStudio(page)
    const dialog = await openSettings(page, "Pen")
    await expect(points(dialog)).toHaveCount(3)

    // A click on the line adds a point there and puts the focus on it.
    const at = await onCurve(dialog, 0.75, 0.87)
    await page.mouse.click(at.x, at.y)
    await expect(points(dialog)).toHaveCount(4)
    const added = dialog.getByRole("slider", { name: "Point 3" })
    await expect(added).toBeFocused()
    await expect(added).toHaveAttribute("aria-valuetext", /^75% → /)
    await expect(pressure(dialog)).toHaveAttribute(
      "aria-valuetext",
      "Your own curve"
    )

    const to = await onCurve(dialog, 0.75, 0.4)
    await page.mouse.move(at.x, at.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps: 4 })
    await page.mouse.up()
    await expect(added).toHaveAttribute("aria-valuetext", "75% → 40%")
    await added.focus()
    await page.keyboard.press("ArrowUp")
    await page.keyboard.press("ArrowLeft")
    await expect(added).toHaveAttribute("aria-valuetext", "74% → 41%")
    await expect(dialog.getByText("Point 3 · 74% → 41%")).toBeVisible()

    await page.keyboard.press("Delete")
    await expect(points(dialog)).toHaveCount(3)
    // The ends stay, and stay at the ends.
    const first = dialog.getByRole("slider", { name: "Point 1" })
    await first.focus()
    await page.keyboard.press("Delete")
    await page.keyboard.press("ArrowRight")
    await expect(points(dialog)).toHaveCount(3)
    await expect(first).toHaveAttribute("aria-valuetext", "0% → 0%")
  })

  test("settings the pen already had are kept, and what changes is too", async ({
    page,
  }) => {
    await openStudio(page)
    let dialog = await openSettings(page, "Pen")
    const mid = () => dialog.getByRole("slider", { name: "Point 2" })
    await mid().focus()
    await page.keyboard.press("Shift+ArrowDown")
    const own = await mid().getAttribute("aria-valuetext")
    const tilt = () => dialog.getByRole("switch", { name: "Pen tilt" })
    await expect(tilt()).toBeChecked()
    await tilt().click()
    await expect(dialog.getByText("Every stroke draws upright")).toBeVisible()

    await openStudio(page)
    dialog = await openSettings(page, "Pen")
    await expect(mid()).toHaveAttribute("aria-valuetext", own!)
    await expect(tilt()).not.toBeChecked()
    await reset(dialog).click()
    await expect(mid()).not.toHaveAttribute("aria-valuetext", own!)
    // Reset is of the pressure alone.
    await expect(tilt()).not.toBeChecked()
  })

  test("the box starts with a stroke, takes the hand's, and clears", async ({
    page,
  }) => {
    await openStudio(page)
    const dialog = await openSettings(page, "Pen")
    const box = dialog.getByRole("img", {
      name: "Draw here to feel the pressure",
    })
    const strokes = box.locator("path")
    await expect(strokes).toHaveCount(1)
    const sample = await strokes.getAttribute("d")
    const width = async () => (await strokes.boundingBox())!.height

    await box.hover({ position: { x: 30, y: 60 } })
    await page.mouse.down()
    await box.hover({ position: { x: 150, y: 60 } })
    await page.mouse.up()
    await expect(strokes).toHaveCount(1)
    expect(await strokes.getAttribute("d")).not.toBe(sample)
    // What is drawn follows the curve as it changes.
    const before = await width()
    await pressure(dialog).focus()
    await page.keyboard.press("End")
    expect(await width()).toBeLessThan(before)

    const clear = dialog.getByRole("button", { name: "Clear" })
    await clear.click()
    await expect(strokes).toHaveCount(0)
    await expect(clear).toBeDisabled()
  })
})

test.describe("with an account", () => {
  const painting = {
    _id: "painting-1",
    _creationTime: 1,
    ownerId: "artist",
    name: "Winter branch",
    width: 640,
    height: 480,
    createdAt: 1,
    updatedAt: 1,
  }

  /** An account that keeps what it is sent, from `stored` on. */
  async function studioOf(
    page: Page,
    stored: Args | null,
    { device, own = {} }: { device: string | null; own?: Answers }
  ) {
    let row = stored
    const keep = (changes: Args) =>
      void (row = {
        keybinds: {},
        rulersVisible: null,
        pinnedEdges: null,
        ...row,
        ...changes,
      })
    const account = await fakeAccount(page, {
      answers: {
        "documents:get": () => painting,
        "preferences:get": () => row,
        "preferences:setPinnedEdges": ({ edges }) =>
          keep({ pinnedEdges: edges }),
        "preferences:setKeybinds": ({ keybinds }) => keep({ keybinds }),
        "preferences:claimKeybinds": ({ keybinds }) => {
          const all = { ...(keybinds as Args), ...(row?.keybinds as Args) }
          keep({ keybinds: all })
          return all
        },
        ...own,
      },
    })
    await signedIn(page)
    // In place of the pins every studio test starts with, and once: a reload
    // finds what the page left.
    await page.addInitScript((edges) => {
      const pins = sessionStorage.getItem("pins")
      const now = pins === null ? edges : JSON.parse(pins)
      if (now === null) localStorage.removeItem("velura.edges")
      else localStorage.setItem("velura.edges", now)
      addEventListener("pagehide", () =>
        sessionStorage.setItem(
          "pins",
          JSON.stringify(localStorage.getItem("velura.edges"))
        )
      )
    }, device)
    await page.goto(`${APP}/d/painting-1`)
    await ready(page)
    return { account, stored: () => row }
  }
  const status = (dialog: Locator) => dialog.getByRole("status")

  test("the switches are the account's, and a change goes up", async ({
    page,
  }) => {
    const { stored } = await studioOf(
      page,
      { keybinds: {}, rulersVisible: null, pinnedEdges: ["left", "right"] },
      { device: '["top"]' }
    )
    const dialog = await openSettings(page, "Tools")
    await expect(status(dialog)).toHaveText("Synced to your account")
    // It had pins of its own, so they stand and this device's give way.
    await expect(edge(dialog, "Left")).toBeChecked()
    await expect(edge(dialog, "Top")).not.toBeChecked()
    await edge(dialog, "Bottom").click()
    await expect(status(dialog)).toHaveText("Synced to your account")
    await expect
      .poll(() => stored()!.pinnedEdges)
      .toEqual(["left", "right", "bottom"])
  })

  test("pins and shortcuts made signed out go with the artist who signs in", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem(
        "velura.keybinds",
        JSON.stringify({ "tool.eraser": ["x"] })
      )
    )
    const { stored } = await studioOf(page, null, { device: '["top"]' })
    await expect.poll(() => stored()?.pinnedEdges).toEqual(["top"])
    await expect
      .poll(() => stored()?.keybinds)
      .toEqual({ "tool.eraser": ["x"] })
  })

  test("with nothing here yet, the switches wait for the account's", async ({
    page,
  }) => {
    let arrived = false
    const row = { keybinds: {}, rulersVisible: null, pinnedEdges: ["left"] }
    const { account } = await studioOf(page, null, {
      device: null,
      own: { "preferences:get": () => (arrived ? row : LATER) },
    })
    const dialog = await openSettings(page, "Tools")
    await expect(status(dialog)).toHaveText("Getting your settings…")
    const switches = dialog.getByRole("switch")
    await expect(switches).toHaveCount(4)
    for (const each of await switches.all()) {
      await expect(each).toBeDisabled()
      await expect(each).toHaveAttribute("aria-busy", "true")
    }
    arrived = true
    await account.update()
    await expect(status(dialog)).toHaveText("Synced to your account")
    await expect(edge(dialog, "Left")).toBeChecked()
    await expect(edge(dialog, "Top")).toBeEnabled()
    await expect(edge(dialog, "Top")).not.toBeChecked()
  })

  test("the library opens the same settings, and signing out leaves none behind", async ({
    page,
  }) => {
    await studioOf(
      page,
      { keybinds: {}, rulersVisible: null, pinnedEdges: ["left", "right"] },
      { device: null }
    )
    await page.goto(`${APP}/library`)
    // The account menu is the address and Sign out (13t): the chord opens them.
    await expect(page.getByRole("button", { name: /^Account:/ })).toBeVisible()
    await page.keyboard.press("ControlOrMeta+Comma")
    const dialog = page.getByRole("dialog", { name: "Settings" })
    await tab(dialog, "Tools").click()
    await expect(edge(dialog, "Left")).toBeChecked()
    await expect(status(dialog)).toHaveText("Synced to your account")
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()

    await page.getByRole("button", { name: /^Account:/ }).click()
    await page.getByRole("menuitem", { name: "Sign out" }).click()
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("velura.edges")))
      .toBeNull()
  })

  test("a change on its way says so", async ({ page }) => {
    const { promise, resolve } = Promise.withResolvers<void>()
    await studioOf(page, null, {
      device: null,
      own: { "preferences:setPinnedEdges": () => promise },
    })
    const dialog = await openSettings(page, "Tools")
    await expect(status(dialog)).toHaveText("Synced to your account")
    await edge(dialog, "Top").click()
    await expect(status(dialog)).toHaveText("Saving to your account…")
    resolve()
    await expect(status(dialog)).toHaveText("Synced to your account")
  })

  test("a change the account turns away stays here, and Try again sends it", async ({
    page,
  }) => {
    let refuses = true
    const sent: unknown[] = []
    await studioOf(
      page,
      { keybinds: {}, rulersVisible: null, pinnedEdges: [] },
      {
        device: null,
        own: {
          "preferences:setPinnedEdges": ({ edges }) => {
            if (refuses) throw new Error("no")
            sent.push(edges)
          },
        },
      }
    )
    let dialog = await openSettings(page, "Tools")
    await edge(dialog, "Left").click()
    await expect(status(dialog)).toHaveText("Not synced")
    const alert = dialog.getByRole("alert")
    await expect(alert).toContainText("couldn’t reach your account")
    await expect(edge(dialog, "Left")).toBeChecked()
    // Whichever section is open, as it is about them all.
    await tab(dialog, "Canvas").click()
    await expect(alert).toBeVisible()

    // It is still to be sent after the page has gone and come back.
    await page.reload()
    await ready(page)
    dialog = await openSettings(page, "Tools")
    await expect(edge(dialog, "Left")).toBeChecked()
    await expect(status(dialog)).toHaveText("Not synced")
    refuses = false
    await dialog.getByRole("button", { name: "Try again" }).click()
    await expect(status(dialog)).toHaveText("Synced to your account")
    await expect(alert).toBeHidden()
    expect(sent).toEqual([["left"]])
  })

  test("a change with no connection says so in time, and goes once there is one", async ({
    page,
  }) => {
    const { account, stored } = await studioOf(
      page,
      { keybinds: {}, rulersVisible: null, pinnedEdges: [] },
      { device: null }
    )
    const dialog = await openSettings(page, "Tools")
    await expect(status(dialog)).toHaveText("Synced to your account")
    const connect = account.disconnect()
    await edge(dialog, "Right").click()
    await expect(status(dialog)).toHaveText("Not synced", { timeout: 20_000 })
    await expect(edge(dialog, "Right")).toBeChecked()
    connect()
    await expect(status(dialog)).toHaveText("Synced to your account", {
      timeout: 20_000,
    })
    expect(stored()!.pinnedEdges).toEqual(["right"])
  })
})
