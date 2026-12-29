import type { Brush } from "@/engine/brush/brush"
import type { GrayscaleTexture } from "@/engine/brush/texture"
import type { VectorBrush } from "@/engine/brush/vector-brush"

import type { StoredBrush, StoredTexture } from "./brush-store"

/**
 * Carries brushes made before signing in into the new account, the way
 * `features/color/lib/palette-migration.ts` does for palettes (22/25).
 *
 * A brush is work — often more of it than a painting — and an artist who
 * shapes one anonymously and then signs in should not find it gone. A brush
 * that fails stays on this device and is retried on the next visit to the
 * library; one that succeeded is dropped locally, so a retry cannot duplicate
 * it.
 *
 * Textures go up first and their new ids are threaded through the definitions
 * that named them. A local texture id means nothing on the account, so a brush
 * carried up unchanged would arrive pointing at a texture that does not exist
 * and draw untextured — the failure being invisible until the artist noticed
 * their paper had gone.
 *
 * A texture is sent only if the account has none like it, and leaves this
 * device once no brush still waiting here names it.
 *
 * Vector brushes go up as they are: their art is in their definition. So is
 * the brush in every stroke drawn with one, which is why a drawing does not
 * change when its brush gets another id.
 *
 * Favourites go last, once each brush has the id it is starred by up there.
 */

/** The brushes of one kind this browser keeps, and the stars among them. */
type LocalShelf<Kind, Assets = unknown> = {
  read(): {
    brushes: readonly StoredBrush<Kind>[]
    favourites: readonly string[]
  } & Assets
  /** Replaces what is kept on this device with what has not made it up yet. */
  keepOnly(
    brushes: readonly StoredBrush<Kind>[],
    favourites: readonly string[]
  ): void
}

type StarUpload = {
  setFavourite(id: string, favourite: boolean): Promise<unknown>
}

export type LocalBrushes = LocalShelf<
  Brush,
  { textures: readonly StoredTexture[] }
> & {
  /** Forgets this device's copies of textures the account has. */
  dropTextures(ids: readonly string[]): void
}

export type BrushUpload = StarUpload & {
  save(name: string, set: string, definition: Brush): Promise<string>
  /** The textures already on the account. */
  textures(): Promise<readonly StoredTexture[]>
  saveTexture(name: string, texture: GrayscaleTexture): Promise<string>
}

export type LocalVectorBrushes = LocalShelf<VectorBrush>

export type VectorBrushUpload = StarUpload & {
  save(name: string, set: string, definition: VectorBrush): Promise<string>
}

export type BrushMigrationResult = Readonly<{
  migrated: number
  remaining: number
}>

/** The textures a brush names, for its tip and its grain. */
const texturesOf = (brush: Brush) =>
  [brush.shape.tipTextureId, brush.grain?.textureId].filter(
    (id) => id !== undefined
  )

/** Whether the two are one texture under two ids: the same name and texels. */
function alike(one: StoredTexture, other: StoredTexture): boolean {
  const { width, height, frameCount, data } = one.texture
  return (
    one.name === other.name &&
    width === other.texture.width &&
    height === other.texture.height &&
    frameCount === other.texture.frameCount &&
    data.length === other.texture.data.length &&
    data.every((texel, index) => texel === other.texture.data[index])
  )
}

/** The same brush with its texture ids rewritten to what they became. */
function rehomed(brush: Brush, ids: ReadonlyMap<string, string>): Brush {
  const next = structuredClone(brush)
  const tip = next.shape.tipTextureId
  if (tip && ids.has(tip)) next.shape.tipTextureId = ids.get(tip)
  if (next.grain && ids.has(next.grain.textureId))
    next.grain = { ...next.grain, textureId: ids.get(next.grain.textureId)! }
  return next
}

/**
 * Moves a shelf up brush by brush, in its own order, so each lands in its set
 * behind the one it was behind here. What is kept on this device is rewritten
 * as each arrives, not at the end: a tab closed halfway has nothing to move
 * twice when it is next opened.
 */
async function carryShelf<Kind>(
  local: LocalShelf<Kind>,
  save: (stored: StoredBrush<Kind>) => Promise<string>,
  setFavourite: StarUpload["setFavourite"]
): Promise<BrushMigrationResult> {
  const { brushes, favourites } = local.read()
  let waiting = brushes
  let stars = favourites

  for (const stored of brushes) {
    let id: string
    try {
      id = await save(stored)
    } catch {
      continue
    }
    waiting = waiting.filter((brush) => brush !== stored)
    // Its star is by the account's id from here on, so that one that fails
    // below still finds its brush next time.
    stars = stars.map((star) => (star === stored.id ? id : star))
    local.keepOnly(waiting, stars)
  }

  const stranded = new Set(waiting.map((brush) => brush.id))
  for (const star of stars) {
    // A shipped brush has the one id everywhere, and so has one of the
    // artist's that has gone up. One still here keeps its star with it.
    if (stranded.has(star)) continue
    try {
      await setFavourite(star, true)
    } catch {
      continue
    }
    stars = stars.filter((each) => each !== star)
    local.keepOnly(waiting, stars)
  }
  return {
    migrated: brushes.length - waiting.length,
    remaining: waiting.length,
  }
}

export async function migrateLocalBrushes(options: {
  local: LocalBrushes
  remote: BrushUpload
}): Promise<BrushMigrationResult> {
  const { local, remote } = options
  const { textures } = local.read()
  const ids = new Map<string, string>()
  let held: readonly StoredTexture[] | undefined
  for (const texture of textures) {
    try {
      // The account is asked first: an earlier visit may have sent this one
      // and kept it here for a brush that could not follow.
      held ??= await remote.textures()
      ids.set(
        texture.id,
        held.find((copy) => alike(copy, texture))?.id ??
          (await remote.saveTexture(texture.name, texture.texture))
      )
    } catch {
      // Left out of `ids`, which is what strands the brushes naming it.
    }
  }

  const kept = new Set(textures.map((texture) => texture.id))
  /**
   * Whether this brush's assets all made it up. A brush whose paper stayed
   * behind would arrive on the account naming a texture that does not exist
   * there and quietly draw untextured — a loss the artist would not see until
   * they next picked it up, by which time this device may have been cleared.
   * Held back instead, and retried whole on the next visit.
   */
  const assetsArrived = (brush: Brush) =>
    texturesOf(brush).every((id) => !kept.has(id) || ids.has(id))

  const result = await carryShelf(
    local,
    async ({ name, set, brush }) => {
      if (!assetsArrived(brush))
        throw new Error("Its texture has not been carried up yet.")
      return await remote.save(name, set, rehomed(brush, ids))
    },
    remote.setFavourite
  )

  // One a waiting brush names stays, so that brush still draws as it did here.
  const named = new Set(
    local.read().brushes.flatMap(({ brush }) => texturesOf(brush))
  )
  const done = [...ids.keys()].filter((id) => !named.has(id))
  if (done.length > 0) local.dropTextures(done)
  return result
}

export async function migrateLocalVectorBrushes(options: {
  local: LocalVectorBrushes
  remote: VectorBrushUpload
}): Promise<BrushMigrationResult> {
  const { local, remote } = options
  return await carryShelf(
    local,
    ({ name, set, brush }) => remote.save(name, set, brush),
    remote.setFavourite
  )
}
