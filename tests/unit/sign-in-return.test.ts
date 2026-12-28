import { describe, expect, test } from "bun:test"

import {
  paintingToReturnTo,
  signInFrom,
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
