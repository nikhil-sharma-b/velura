import type { Page, WebSocketRoute } from "@playwright/test"
import { ConvexError } from "convex/values"

/**
 * An account made up in the browser, which answers for the deployment on the
 * harness's app page: nothing leaves the browser.
 */

/** Where app.html says the account is. */
const ACCOUNT = "https://account.test"

export type Args = Record<string, unknown>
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

/** What the account does when asked for a function by name. */
export type Answers = Record<string, (args: Args) => unknown>

/** What a query answers with while its result is still to come. */
export const LATER = Symbol("later")

/**
 * An account of one artist and at most one painting. It `refuses` to take one
 * from a device, and gives a test's own `answers` before its usual ones.
 */
export async function fakeAccount(
  page: Page,
  { refuses = false, answers: own = {} as Answers } = {}
) {
  const calls: { name: string; args: Args }[] = []
  let painting: Args | null = null
  let tiles: Tile[] = []
  let holding: Promise<void> | undefined
  const sockets = new Set<WebSocketRoute>()
  let cut = false
  /** Has every connection hear what the queries now say. */
  const tell = new Set<() => Promise<void>>()
  const account = {
    named: (name: string) => calls.filter((call) => call.name === name),
    /** Has the painting's last step wait until what this returns is called. */
    hold() {
      const { promise, resolve } = Promise.withResolvers<void>()
      holding = promise
      return resolve
    },
    /** Answers every query again. */
    update: () => Promise.all([...tell].map((again) => again())),
    /** Takes the connection away until what this returns is called. */
    disconnect() {
      cut = true
      for (const socket of sockets) void socket.close()
      sockets.clear()
      tell.clear()
      return () => void (cut = false)
    },
  }

  const tokens = () => ({ token: token(), refreshToken: "refresh" })
  const answers: Answers = {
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
      url: `${ACCOUNT}/preview`,
      key: "preview",
    }),
    "sessions:openElsewhere": () => false,
    "shareLinks:forDocument": () => null,
    "users:viewer": () => ({ email: "artist@example.com" }),
    "storage:usage": () => ({ bytes: 0, counted: true }),
    ...own,
  }
  /** Lists are empty, and whatever else was asked for is nothing. */
  const answer = async (name: string, args: Args) => {
    calls.push({ name, args })
    if (answers[name]) return (await answers[name](args)) ?? null
    return /:(list\w*|favourites|recent)$/.test(name) ? [] : null
  }

  // A preview's upload, and the calls that go by HTTP.
  await page.route(`${ACCOUNT}/**`, async (route) => {
    let value: unknown = null
    if (route.request().url().endsWith("/api/action")) {
      const { path, args } = route.request().postDataJSON()
      value = await answer(path, args[0] ?? {})
    }
    await route.fulfill({ json: { status: "success", value, logLines: [] } })
  })

  await page.routeWebSocket(/\/sync$/, (socket) => {
    if (cut) return void socket.close()
    sockets.add(socket)
    const queries = new Map<number, { name: string; args: Args }>()
    let version = { querySet: 0, identity: 0, ts: timestamp(0) }
    let clock = 0
    const send = (message: object) => socket.send(JSON.stringify(message))
    const move = async (to: { querySet?: number; identity?: number }) => {
      const startVersion = version
      version = { ...version, ...to, ts: timestamp(++clock) }
      const endVersion = version
      const answered = await Promise.all(
        [...queries].map(async ([queryId, { name, args }]) => {
          const said = { queryId, logLines: [], journal: null }
          try {
            const value = await answer(name, args)
            return { ...said, type: "QueryUpdated", value }
          } catch (error) {
            const errorMessage = String(error)
            // What a `ConvexError` carries reaches the page; nothing else does.
            const errorData =
              error instanceof ConvexError ? error.data : undefined
            return { ...said, type: "QueryFailed", errorMessage, errorData }
          }
        })
      )
      const modifications = answered.filter(
        (said) => !("value" in said && said.value === LATER)
      )
      send({ type: "Transition", startVersion, endVersion, modifications })
    }
    // One message at a time, as the account takes them.
    let last = Promise.resolve()
    tell.add(() => (last = last.then(() => move({}))))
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

/** Has the browser hold a session with the account, as one that signed in. */
export async function signedIn(page: Page) {
  await page.addInitScript(
    ([jwt, account]) => {
      const name = account.replace(/[^a-zA-Z0-9]/g, "")
      localStorage.setItem(`__convexAuthJWT_${name}`, jwt)
      localStorage.setItem(`__convexAuthRefreshToken_${name}`, "refresh")
    },
    [token(), ACCOUNT]
  )
}
