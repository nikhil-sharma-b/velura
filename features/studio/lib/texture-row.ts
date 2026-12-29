import type { Doc } from "@/convex/_generated/dataModel"

import type { StoredTexture } from "./brush-store"

/** A texture as the account holds it, in the shape a brush library reads. */
export function textureFromRow(row: Doc<"brushTextures">): StoredTexture {
  return {
    id: row._id,
    name: row.name,
    texture: {
      width: row.width,
      height: row.height,
      ...(row.frameCount === undefined ? {} : { frameCount: row.frameCount }),
      data: new Uint8Array(row.data),
    },
  }
}
