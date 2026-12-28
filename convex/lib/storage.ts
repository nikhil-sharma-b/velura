/**
 * What an account may keep, shared by the functions that refuse at it and the
 * library that shows it (app redesign code 37).
 */

/** 5 GB, counted in thousands as the tile store is billed. */
export const STORAGE_LIMIT_BYTES = 5e9

/** Why nothing new can be made, to whoever asks for it. */
export const STORAGE_FULL = "Storage is full. Delete a document to make room."

export const isStorageFull = (bytes: number) => bytes >= STORAGE_LIMIT_BYTES

/** How many of these rows name each hash, `by` at a time. */
export function tally(
  rows: readonly { readonly hash: string }[],
  by = 1,
  into = new Map<string, number>()
): Map<string, number> {
  for (const { hash } of rows) into.set(hash, (into.get(hash) ?? 0) + by)
  return into
}
