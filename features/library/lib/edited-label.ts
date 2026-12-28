import { calendarDaysBetween } from "@/features/studio/lib/restore-point-label"

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS

const DATE = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
})
const DATE_AND_YEAR = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
})

/** When a document was last worked on, as its card says it (12a). */
export function editedLabel(updatedAt: number, now: number): string {
  return `Edited ${since(updatedAt, now)}`
}

function since(at: number, now: number): string {
  const elapsed = now - at
  // The account's clock may be ahead of this device's.
  if (elapsed < MINUTE_MS) return "just now"
  if (elapsed < HOUR_MS) return ago(Math.floor(elapsed / MINUTE_MS), "minute")
  // Days as the artist counts them, from midnight to midnight.
  const days = calendarDaysBetween(at, now)
  if (days <= 0) return ago(Math.floor(elapsed / HOUR_MS), "hour")
  if (days === 1) return "yesterday"
  if (days < 7) return ago(days, "day")
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear()
  return (sameYear ? DATE : DATE_AND_YEAR).format(at)
}

function ago(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`
}
