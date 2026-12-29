import { describe, expect, test } from "bun:test"

import {
  documentToOpen,
  paintingToReturnTo,
  signInFrom,
  signInToOpen,
} from "@/features/library/lib/sign-in-return"
import { anonymousDocumentIdFromUuid } from "@/lib/anonymous-document-id"

const id = anonymousDocumentIdFromUuid("8d0f4e4e-6c0b-4d0c-9f43-0f1f5a2b7c11")
const searchOf = (href: string) => new URL(href, "https://velura.test")

describe("the way back from signing in", () => {
  test("names a painting that is on this device alone, and reads it back", () => {
    const { pathname, searchParams } = searchOf(signInFrom(id))
    expect(pathname).toBe("/signin")
    expect(paintingToReturnTo(searchParams)).toBe(id)
  })

  test("a studio with no such painting signs in as anywhere else", () => {
    expect(signInFrom()).toBe("/signin")
    expect(signInFrom("k57documentofanaccount")).toBe("/signin")
  })

  test("nothing but such a painting is somewhere to go", () => {
    for (const search of ["", "?painting=", "?painting=//elsewhere.test"])
      expect(
        paintingToReturnTo(searchOf(`/signin${search}`).searchParams)
      ).toBeUndefined()
  })
})

describe("signing in with another account", () => {
  test("names the document to come back to, and reads it back", () => {
    const { pathname, searchParams } = searchOf(signInToOpen("k57adocument"))
    expect(pathname).toBe("/signin")
    expect(documentToOpen(searchParams)).toBe("k57adocument")
    expect(paintingToReturnTo(searchParams)).toBeUndefined()
  })

  test("nothing that could lead elsewhere is somewhere to go", () => {
    for (const search of [
      "",
      "?document=",
      "?document=..%2Flibrary",
      "?document=a/b",
      "?document=a%3Fb",
      "?document=%2F%2Felsewhere.test",
    ])
      expect(
        documentToOpen(searchOf(`/signin${search}`).searchParams)
      ).toBeUndefined()
  })
})
