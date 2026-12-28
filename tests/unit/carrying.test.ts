import { afterEach, describe, expect, test } from "bun:test"

import {
  arrived,
  carriedDrawings,
  carryingFailed,
  forgetCarried,
  showCarriedPicture,
  startCarrying,
  subscribeCarried,
} from "../../features/library/lib/carrying"

const drawing = (id: string) => ({ id, name: id, width: 8, height: 8 })
const ids = () => carriedDrawings().map(({ id }) => id)

afterEach(forgetCarried)

describe("drawings on their way to the account", () => {
  test("each is listed until it arrives, and marked if it does not", () => {
    startCarrying([drawing("local-one"), drawing("local-two")])
    showCarriedPicture("local-one", new Uint8Array([137]))
    expect(carriedDrawings()[0]?.picture).toStartWith("blob:")

    arrived("local-one")
    carryingFailed("local-two")
    expect(carriedDrawings()).toEqual([
      { ...drawing("local-two"), failed: true },
    ])
  })

  test("a second try starts them as on their way again", () => {
    startCarrying([drawing("local-one")])
    carryingFailed("local-one")
    startCarrying([drawing("local-one")])
    expect(carriedDrawings()[0]?.failed).toBe(false)
  })

  test("says when the list changes, and only then", () => {
    let said = 0
    const stop = subscribeCarried(() => said++)
    startCarrying([drawing("local-one")])
    arrived("local-gone")
    carryingFailed("local-gone")
    showCarriedPicture("local-gone", new Uint8Array([137]))
    expect(said).toBe(1)
    forgetCarried()
    expect(said).toBe(2)
    expect(ids()).toEqual([])
    stop()
  })
})
