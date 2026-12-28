import type { Page } from "@playwright/test"

import { expect, test } from "./studio-test"

/**
 * From the studio's Share link tab to a code by email and back (app redesign
 * code 15), on the app itself. Nothing leaves the browser: an account made up
 * here answers in place of the deployment.
 */

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL

test.skip(!convexUrl, "needs NEXT_PUBLIC_CONVEX_URL")
test.use({ viewport: { width: 1440, height: 900 } })

type Args = Record<string, unknown>
type Tile = { surfaceId: string; x: number; y: number; hash: string }

/** A session's token, as far as a browser reads one. */
function token() {
  const now = Math.floor(Date.now() / 1000)
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url")
  return [
    part({ alg: "RS256", typ: "JWT" }),
    part({ sub: "artist", iat: now, exp: now + 3600 }),
    "signature",
  ].join(".")
}

/** The account's clock, as its messages carry it. */
function timestamp(at: number) {
  const bytes = Buffer.alloc(8)
  bytes.writeBigUInt64LE(BigInt(at))
  return bytes.toString("base64")
}

/** An account of one artist and at most one painting. */
async function fakeAccount(page: Page, { refuses = false } = {}) {
  const calls: { name: string; args: Args }[] = []
  let painting: Args | null = null
  let tiles: Tile[] = []
  let holding: Promise<void> | undefined
  const account = {
    named: (name: string) => calls.filter((call) => call.name === name),
    /** Has the painting's last step wait until what this returns is called. */
    hold() {
      const { promise, resolve } = Promise.withResolvers<void>()
      holding = promise
      return resolve
    },
  }

  const tokens = () => ({ token: token(), refreshToken: "refresh" })
  const answers: Record<string, (args: Args) => unknown> = {
    "auth:signIn": ({ params }) =>
      (params as Args | undefined)?.email && !(params as Args).code
        ? { started: true }
        : { tokens: tokens() },
    "documents:claimAnonymous": ({ name, width, height }) => {
      if (refuses) throw new Error("The account is out of reach.")
      painting ??= {
        _id: "painting-1",
        _creationTime: 1,
        ownerId: "artist",
        name,
        width,
        height,
        createdAt: 1,
        updatedAt: 1,
      }
      return "painting-1"
    },
    "documents:get": () => painting,
    "documents:list": () => (painting ? [painting] : []),
    "tiles:missingHashes": () => [],
    "tiles:forDocument": () => tiles,
    "tiles:commitFlush": async (args) => {
      await holding
      tiles = args.tiles as Tile[]
      const updatedAt = Date.now()
      painting = { ...painting, structure: args.structure, updatedAt }
      return updatedAt
    },
    "tilesActions:presignImmutablePreviewUpload": () => ({
      url: `${convexUrl}/preview`,
      key: "preview",
    }),
    "sessions:openElsewhere": () => false,
    "shareLinks:forDocument": () => null,
    "users:viewer": () => ({ email: "artist@example.com" }),
  }
  /** Lists are empty, and whatever else was asked for is nothing. */
  const answer = async (name: string, args: Args) => {
    calls.push({ name, args })
    if (answers[name]) return (await answers[name](args)) ?? null
    return /:(list\w*|favourites|recent)$/.test(name) ? [] : null
  }

  // A preview's upload, and the calls that go by HTTP.
  await page.route(`${convexUrl}/**`, async (route) => {
    let value: unknown = null
    if (route.request().url().endsWith("/api/action")) {
      const { path, args } = route.request().postDataJSON()
      value = await answer(path, args[0] ?? {})
    }
    await route.fulfill({ json: { status: "success", value, logLines: [] } })
  })

  await page.routeWebSocket(/\/sync$/, (socket) => {
    const queries = new Map<number, { name: string; args: Args }>()
    let version = { querySet: 0, identity: 0, ts: timestamp(0) }
    let clock = 0
    const send = (message: object) => socket.send(JSON.stringify(message))
    const move = async (to: { querySet?: number; identity?: number }) => {
      const startVersion = version
      version = { ...version, ...to, ts: timestamp(++clock) }
      const endVersion = version
      const modifications = await Promise.all(
        [...queries].map(async ([queryId, { name, args }]) => ({
          type: "QueryUpdated",
          queryId,
          value: await answer(name, args),
          logLines: [],
          journal: null,
        }))
      )
      send({ type: "Transition", startVersion, endVersion, modifications })
    }
    // One message at a time, as the account takes them.
    let last = Promise.resolve()
    socket.onMessage((raw) => {
      const message = JSON.parse(String(raw))
      const { type, requestId, udfPath, args } = message
      const run = async () => {
        if (type === "Authenticate")
          await move({ identity: message.baseVersion + 1 })
        if (type === "ModifyQuerySet") {
          for (const change of message.modifications)
            if (change.type === "Add")
              queries.set(change.queryId, {
                name: change.udfPath,
                args: change.args[0] ?? {},
              })
            else queries.delete(change.queryId)
          await move({ querySet: message.newVersion })
        }
        if (type !== "Mutation" && type !== "Action") return
        const response = { type: `${type}Response`, requestId, logLines: [] }
        try {
          const result = await answer(udfPath, args[0] ?? {})
          send({
            ...response,
            success: true,
            result,
            ...(type === "Mutation" ? { ts: timestamp(clock + 1) } : {}),
          })
        } catch (error) {
          send({ ...response, success: false, result: String(error) })
        }
        if (type === "Mutation") await move({})
      }
      last = last.then(run)
    })
  })
  return account
}

const studio = (page: Page) => page.getByRole("main")

async function ready(page: Page) {
  await expect(studio(page)).toHaveAttribute("data-engine-status", "ready", {
    timeout: 20_000,
  })
}

const card = (page: Page) =>
  page.getByRole("dialog", { name: "Share & export", exact: true })

async function openLinkTab(page: Page) {
  await page
    .getByRole("button", { name: "Share & export", exact: true })
    .click()
  await card(page).getByRole("tab", { name: "Share link" }).click()
}

/** A stroke across the middle, kept on this device. */
async function paint(page: Page) {
  await page.mouse.move(500, 450)
  await page.mouse.down()
  await page.mouse.move(900, 450, { steps: 8 })
  await page.mouse.up()
  await expect(
    page.getByRole("button", { name: "Undo", exact: true })
  ).toBeEnabled()
}

/** What is on the canvas, clear of the edges and of the cursor. */
async function canvasOf(page: Page) {
  await page.mouse.move(700, 250)
  return await page.screenshot({
    clip: { x: 480, y: 400, width: 440, height: 100 },
  })
}

async function signIn(page: Page) {
  await page.getByRole("textbox", { name: "Email" }).fill("artist@example.com")
  await page.getByRole("button", { name: "Send me a code" }).click()
  await page.getByRole("textbox", { name: "Code" }).fill("12345678")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
}

test("signing in to share comes back to the same painting", async ({
  page,
}) => {
  const account = await fakeAccount(page)
  await page.goto("/")
  await ready(page)
  const blank = await canvasOf(page)
  await paint(page)
  await openLinkTab(page)
  const link = card(page).getByRole("link", { name: "Sign in" })
  await expect(link).toHaveAttribute("href", /^\/signin\?painting=local-/)
  await page.keyboard.press("Escape")
  const before = await canvasOf(page)
  expect(before.equals(blank)).toBe(false)

  await openLinkTab(page)
  await link.click()
  const letGo = account.hold()
  await signIn(page)
  await expect(page.getByText("Moving from this device…")).toBeVisible()
  await expect(page).toHaveURL(/\/signin\?painting=/)
  letGo()

  await expect(
    page.getByText("Your local drawing is now in your library.")
  ).toBeVisible()
  // As long as `ready` gives it: a dev server compiles the page only now.
  await expect(page).toHaveURL(/\/d\/painting-1$/, { timeout: 20_000 })
  await ready(page)
  expect(account.named("documents:claimAnonymous")).toHaveLength(1)
  await expect
    .poll(async () => (await canvasOf(page)).equals(before))
    .toBe(true)

  // And there is an account to keep a link on now.
  await openLinkTab(page)
  await expect(card(page)).toContainText("Not shared")
  await expect(
    card(page).getByRole("button", { name: "Create link" })
  ).toBeEnabled()
})

test("a painting that cannot be moved leads to the library, which says so once", async ({
  page,
}) => {
  await fakeAccount(page, { refuses: true })
  await page.goto("/")
  await ready(page)
  await paint(page)
  await openLinkTab(page)
  await card(page).getByRole("link", { name: "Sign in" }).click()
  await signIn(page)
  await expect(page).toHaveURL(/\/library$/, { timeout: 20_000 })
  await expect(page.locator("[data-sonner-toast][data-type=error]")).toHaveText(
    "Some local drawings could not be uploaded. They are safe on this device and will retry next time."
  )
})

test("signing in from anywhere else ends in the library", async ({ page }) => {
  await fakeAccount(page)
  await page.goto("/")
  await ready(page)
  await paint(page)
  await page
    .getByRole("link", { name: "Documents: sign in to keep this painting" })
    .click()
  await signIn(page)
  await expect(page).toHaveURL(/\/library$/, { timeout: 20_000 })
  await expect(
    page.getByText("Your local drawing is now in your library.")
  ).toBeVisible()
})
