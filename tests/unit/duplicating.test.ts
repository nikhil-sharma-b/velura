import { describe, expect, test } from "bun:test"

import type { Doc, Id } from "@/convex/_generated/dataModel"
import { isCopying, withCopy } from "@/features/library/lib/duplicating"

const document = (id: string, name: string): Doc<"documents"> => ({
  _id: id as Id<"documents">,
  _creationTime: 1,
  ownerId: "artist" as Id<"users">,
  name,
  width: 1920,
  height: 1080,
  createdAt: 1,
  updatedAt: 1,
  previewVersion: 3,
})
const DOCUMENTS = [document("a", "Koi"), document("b", "Lake")]
const LAKE = "b" as Id<"documents">

describe("a document being copied", () => {
  test("has its copy first, at its size, under the name it will have", () => {
    const [copy, ...rest] = withCopy(DOCUMENTS, LAKE, 9)
    expect(copy).toMatchObject({
      name: "Lake copy",
      width: 1920,
      height: 1080,
      updatedAt: 9,
    })
    expect(isCopying(copy!)).toBe(true)
    // There is no picture of it yet.
    expect(copy!.previewVersion).toBeUndefined()
    expect(rest).toEqual(DOCUMENTS)
    expect(rest.some(isCopying)).toBe(false)
  })

  test("keeps two copies of it apart", () => {
    const twice = withCopy(withCopy(DOCUMENTS, LAKE, 9), LAKE, 10)
    expect(twice.map(({ name }) => name)).toEqual([
      "Lake copy 2",
      "Lake copy",
      "Koi",
      "Lake",
    ])
    expect(new Set(twice.map(({ _id }) => _id)).size).toBe(4)
  })

  test("shows none of a document that is not there", () => {
    expect(withCopy(DOCUMENTS, "gone" as Id<"documents">, 9)).toBe(DOCUMENTS)
  })
})
