import { restorePointDay, restorePointTime } from "./restore-point-label"

/**
 * The painting's unlisted link, on the account that keeps the painting. A
 * studio with no account behind it has none.
 */
export type ShareLink = {
  /** Null while it is not shared, undefined until the account has said. */
  current:
    | {
        token: string
        createdAt: number
        /** The link still serves the small preview. */
        needsPicture?: boolean
      }
    | null
    | undefined
  /** Makes the link, or rejects when it could not be. */
  create(): Promise<unknown>
  /** Ends it for everyone who has it, or rejects when it could not be. */
  revoke(): Promise<unknown>
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const DATED = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
})

/** When it was shared, as the card's foot says it. */
export function sharedLabel(createdAt: number, now: number): string {
  // A link lives for as long as it is wanted, unlike a restore point, so a
  // day of the month alone may be of another year.
  const anotherYear =
    new Date(createdAt).getFullYear() !== new Date(now).getFullYear()
  if (anotherYear && now - createdAt > WEEK_MS)
    return `Shared ${DATED.format(createdAt)}`
  const day = restorePointDay(createdAt, now)
  const said = day === "Today" || day === "Yesterday" ? day.toLowerCase() : day
  return `Shared ${said} ${restorePointTime(createdAt)}`
}
