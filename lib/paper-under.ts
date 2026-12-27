/** How finely what a box covers is looked at, across and down. */
const ACROSS = 12
const DOWN = 4

/** What lies over the whole page under a dialog, while one is open. */
const OVERLAY = '[data-slot$="-overlay"]:not([data-state="closed"])'

/** Whether the page is dimmed, which the filter card's clear overlay leaves. */
const isDimmed = () =>
  [...document.querySelectorAll(OVERLAY)].some(
    (overlay) =>
      getComputedStyle(overlay).backgroundColor !== "rgba(0, 0, 0, 0)"
  )

/**
 * The painting's paper, `light` or `dark`, where a box lies mostly on the
 * painting; nothing where it is mostly over a card, a menu or a dialog, which
 * follow the theme, or where there is no painting.
 */
export function paperUnder(box: DOMRect): string | undefined {
  const painting = document.querySelector<HTMLElement>("main[data-paper]")
  if (!painting || isDimmed()) return
  const cards = [...document.querySelectorAll(".raised")]
    // An edge that is hidden still lays out the sheet in it.
    .filter((card) => card.checkVisibility({ opacityProperty: true }))
    .map((card) => card.getBoundingClientRect())
  let onCards = 0
  for (let i = 0; i < ACROSS; i++)
    for (let j = 0; j < DOWN; j++) {
      const x = box.left + ((i + 0.5) / ACROSS) * box.width
      const y = box.top + ((j + 0.5) / DOWN) * box.height
      if (
        cards.some(
          ({ left, right, top, bottom }) =>
            x > left && x < right && y > top && y < bottom
        )
      )
        onCards++
    }
  return onCards * 2 > ACROSS * DOWN ? undefined : painting.dataset.paper
}
