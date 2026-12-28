/** Follows a file as it is made, and can give it up. */
export type ExportWatch = {
  /** Once it aborts, the file is dropped at the next step and rejects. */
  signal?: AbortSignal
  /** How much of the file is done, from 0 to 1. */
  onProgress?(share: number): void
}

/** Called after each of `total` steps: says how far it is, or stops there. */
export function countSteps(
  total: number,
  { signal, onProgress }: ExportWatch = {}
): () => void {
  let done = 0
  return () => {
    signal?.throwIfAborted()
    onProgress?.(++done / total)
  }
}
