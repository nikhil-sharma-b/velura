import { isStorageFull, STORAGE_LIMIT_BYTES } from "@/convex/lib/storage"

/** How the meter looks and what it says to do, by how much room is left. */
export type StorageLevel = "normal" | "nearly-full" | "full"

export function storageLevel(bytes: number): StorageLevel {
  if (isStorageFull(bytes)) return "full"
  return bytes >= 0.9 * STORAGE_LIMIT_BYTES ? "nearly-full" : "normal"
}

/** Rounded down, so that nothing reads as full before it is. */
function amount(bytes: number): string {
  if (bytes >= 1e9) return `${Math.floor(bytes / 1e8) / 10} GB`
  if (bytes >= 1e6) return `${Math.floor(bytes / 1e6)} MB`
  return "Less than 1 MB"
}

/** What the meter says (12a, 12f, 12m, 12n). */
export function storageLabel(bytes: number): string {
  const limit = amount(STORAGE_LIMIT_BYTES)
  if (bytes <= 0) return `Nothing stored yet · ${limit} free`
  const level = storageLevel(bytes)
  if (level === "full")
    return `Storage full: ${limit} of ${limit}. Delete a document to make room.`
  const used = `${amount(bytes)} of ${limit} used`
  return level === "normal"
    ? used
    : `${used}. Delete or export what you no longer need.`
}
