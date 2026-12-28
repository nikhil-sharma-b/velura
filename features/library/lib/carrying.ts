/**
 * The drawings on their way from this device to the account, for the library
 * to show ahead of what is already there. One list for the tab: the move goes
 * on when the page that started it has gone.
 */

export type CarriedDrawing = Readonly<{
  /** Its id on this device, which the account knows it by too. */
  id: string
  name: string
  width: number
  height: number
  /** A URL of its picture, once one is drawn. */
  picture?: string
  /** It did not upload, and stays on this device until the next try. */
  failed: boolean
}>

const NONE: readonly CarriedDrawing[] = []
let carried = NONE
const listeners = new Set<() => void>()

function say(next: readonly CarriedDrawing[]) {
  carried = next
  for (const listener of listeners) listener()
}

export function subscribeCarried(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const carriedDrawings = () => carried
export const noCarriedDrawings = () => NONE

function forgetPicture({ picture }: CarriedDrawing) {
  if (picture) URL.revokeObjectURL(picture)
}

/** These are about to move, in place of whatever was here before. */
export function startCarrying(
  drawings: readonly Pick<CarriedDrawing, "id" | "name" | "width" | "height">[]
): void {
  carried.forEach(forgetPicture)
  say(
    drawings.map(({ id, name, width, height }) => ({
      id,
      name,
      width,
      height,
      failed: false,
    }))
  )
}

function change(id: string, patch: Partial<CarriedDrawing>) {
  if (!carried.some((drawing) => drawing.id === id)) return
  say(
    carried.map((drawing) =>
      drawing.id === id ? { ...drawing, ...patch } : drawing
    )
  )
}

export function showCarriedPicture(id: string, bytes: Uint8Array): void {
  if (!carried.some((drawing) => drawing.id === id)) return
  change(id, {
    picture: URL.createObjectURL(
      new Blob([bytes as BlobPart], { type: "image/png" })
    ),
  })
}

export const carryingFailed = (id: string) => change(id, { failed: true })

/** It is on the account, and has a card of its own there. */
export function arrived(id: string): void {
  const drawing = carried.find((each) => each.id === id)
  if (!drawing) return
  forgetPicture(drawing)
  say(carried.filter((each) => each !== drawing))
}

/** For a sign-out: the next account hears nothing of these. */
export function forgetCarried(): void {
  carried.forEach(forgetPicture)
  say(NONE)
}
