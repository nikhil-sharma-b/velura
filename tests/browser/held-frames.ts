import type { Page } from "@playwright/test"

/**
 * Holds every frame asked for from here until the returned function lets them
 * run, so that what is done in between is sure to beat the next one. Without
 * it, whether a key or a pen gets in before a frame is a race.
 */
export async function holdFrames(page: Page) {
  const release = await page.evaluateHandle(async () => {
    const request = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    const held = new Map<number, FrameRequestCallback>()
    // Far above the browser's own, which a frame asked for earlier still has.
    let next = 1e9
    window.requestAnimationFrame = (callback) => {
      held.set(++next, callback)
      return next
    }
    window.cancelAnimationFrame = (id) => {
      held.delete(id)
      cancel(id)
    }
    // A stroke in hand has a frame on its way already: once it has run, the
    // one it asks for is held too.
    await new Promise((resolve) => request(() => request(resolve)))
    return () => {
      window.requestAnimationFrame = request
      window.cancelAnimationFrame = cancel
      for (const callback of held.values()) request(callback)
    }
  })
  return async () => {
    await release.evaluate(async (letGo) => {
      letGo()
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      )
    })
    await release.dispose()
  }
}
