/** How long and on what curve an element's own classes say to move. */
function timingOf(element: Element) {
  const { transitionDuration, transitionTimingFunction } =
    getComputedStyle(element)
  return {
    duration: parseFloat(transitionDuration) * 1000,
    easing: transitionTimingFunction,
  }
}

/** How a control says that it is the one picked. */
const PICKED =
  ':is([aria-checked="true"], [aria-pressed="true"], [aria-selected="true"])'

/**
 * The fill of the one picked in each group. Kept here because Radix lets go of
 * its refs and takes them up again on every render, the one that picks another
 * among them.
 */
const fills = new WeakMap<HTMLElement, HTMLElement | null>()

/** Whether two labels differ, once neither is on its way to its own colour. */
function recoloured(last: HTMLElement, next: HTMLElement) {
  const [was, is] = [last, next].map((item) => {
    for (const animation of item.getAnimations())
      if (
        !(animation instanceof CSSTransition) ||
        animation.transitionProperty === "color"
      )
        animation.cancel()
    return getComputedStyle(item).color
  })
  return was !== is
}

/**
 * A ref for a group in which one thing at a time is picked, each holding a
 * `PickedFill`. When another is picked its fill comes over from the last one's
 * place, so the eye is led to it. Picked again on the way, it goes on from
 * where it had got to. A label that is another colour on the fill changes as
 * the fill passes its middle, as it could not be read before or after.
 */
export function glides(group: HTMLElement | null) {
  if (!group) return
  const glide = () => {
    const last = fills.get(group)
    const next = group.querySelector<HTMLElement>(`${PICKED} > [data-fill]`)
    if (next === last) return
    fills.set(group, next)
    if (!last?.isConnected || !next) return
    const labels = [last.parentElement!, next.parentElement!] as const
    const recolours = recoloured(...labels)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const from = last.getBoundingClientRect()
    for (const each of [last, next])
      for (const animation of each.getAnimations()) animation.cancel()
    const to = next.getBoundingClientRect()
    if (!from.width || !to.width) return
    const timing = timingOf(next)
    next.animate(
      [
        {
          transformOrigin: "0 0",
          transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})`,
        },
        { transformOrigin: "0 0", transform: "none" },
      ],
      timing
    )
    if (!recolours) return
    // How much of the way the fill is over the middle of a label.
    const over = ({ width, height }: DOMRect) =>
      Math.min(
        1,
        width / 2 / Math.abs(from.x - to.x),
        height / 2 / Math.abs(from.y - to.y)
      )
    const [on, off] = ["var(--choice-on-selected)", "var(--choice-idle)"]
    for (const [label, before, after, offset] of [
      [labels[0], on, off, over(from)],
      [labels[1], off, on, 1 - over(to)],
    ] as const)
      label.animate(
        [
          { color: before },
          { color: before, offset },
          { color: after, offset },
          { color: after },
        ],
        timing
      )
  }
  glide()
  const observer = new MutationObserver(glide)
  observer.observe(group, {
    subtree: true,
    attributeFilter: ["aria-checked", "aria-pressed", "aria-selected"],
  })
  return () => observer.disconnect()
}

/** What tells a row's slide from whatever else moves it. */
const SLIDE = "slide"

/** How far down its list each row lies, or lay when it was last looked at. */
const places = new WeakMap<HTMLElement, number>()

/** Above whatever else is on its way. */
export const IN_HAND = 10_000

/**
 * Slides a row to its place from `top`, in CSS pixels down its list. The one
 * that goes furthest passes over the others, or the one with the highest
 * `over`.
 */
export function slideFrom(row: HTMLElement, top: number, over = 0) {
  for (const animation of row.getAnimations())
    if (animation.id === SLIDE) animation.cancel()
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const by = top - row.offsetTop
  const zIndex = Math.max(over, Math.round(Math.abs(by)))
  row.animate(
    [
      { transform: `translateY(${by}px)`, zIndex },
      { transform: "none", zIndex },
    ],
    { ...timingOf(row.parentElement!), id: SLIDE }
  )
}

/** What finds or fills in a thing itself, which its picture is not. */
const OWN = [
  "id",
  "name",
  "role",
  "data-testid",
  "data-takes-pointer",
  "data-layer-row",
  "data-row-stop",
]

/** A panel, or a row, as it looks now, which nothing can reach. */
function pictureOf(panel: HTMLElement) {
  const picture = panel.cloneNode(true) as HTMLElement
  const copies = [picture, ...picture.querySelectorAll<HTMLElement>("*")]
  const scrolled: (() => void)[] = []
  for (const [i, part] of [
    panel,
    ...panel.querySelectorAll<HTMLElement>("*"),
  ].entries()) {
    const copy = copies[i]
    for (const name of OWN) copy.removeAttribute(name)
    if (part instanceof HTMLCanvasElement && part.width && part.height)
      (copy as HTMLCanvasElement).getContext("2d")?.drawImage(part, 0, 0)
    const { scrollTop } = part
    if (scrollTop) scrolled.push(() => (copy.scrollTop = scrollTop))
  }
  picture.inert = true
  picture.ariaHidden = "true"
  picture.classList.replace("animate-in", "animate-out")
  picture.classList.replace("duration-popover-in", "duration-popover-out")
  picture.classList.add("fill-mode-forwards")
  return { picture, scrolled }
}

/**
 * A ref for a panel that comes in with `animate-in` and has to be gone the
 * moment it is closed, with its focus, its keys and what it listens for. A
 * picture of it stays in its place, to go out as its exit classes say.
 */
export function leaves(panel: HTMLElement | null) {
  if (!panel) return
  return () => {
    const parent = panel.parentElement
    // Hidden, or going with all that is around it.
    if (!parent || !panel.offsetWidth) return
    const { picture, scrolled } = pictureOf(panel)
    queueMicrotask(() => {
      // Still there, it was only its ref that was let go of.
      if (panel.isConnected || !parent.isConnected) return
      parent.append(picture)
      for (const scroll of scrolled) scroll()
      const [leaving] = picture.getAnimations()
      for (const animation of picture.getAnimations({ subtree: true }))
        if (animation !== leaving) animation.cancel()
      const remove = () => picture.remove()
      if (leaving) leaving.finished.then(remove, remove)
      else remove()
    })
  }
}

/** Leaves a picture of a row that has gone from `top`, to fade out there. */
function fadeFrom(list: HTMLElement, row: HTMLElement, top: number) {
  const { picture } = pictureOf(row)
  Object.assign(picture.style, {
    position: "absolute",
    insetInline: "0",
    top: `${top}px`,
    // The others close up over it.
    zIndex: "-1",
  })
  list.append(picture)
  const remove = () => picture.remove()
  picture
    .animate([{ opacity: 1 }, { opacity: 0 }], {
      ...timingOf(list),
      fill: "forwards",
    })
    .finished.then(remove, remove)
}

/**
 * A ref for a list whose rows come, go and change places, in a parent that
 * scrolls it. The ones that move slide there, from wherever they had got to; a
 * new one fades in, and one that has gone fades out. The list is `isolate` and
 * its rows opaque, as they pass over each other.
 */
export function slides(list: HTMLElement | null) {
  if (!list) return
  const scroller = list.parentElement!
  let scrolled = scroller.scrollTop
  const onScroll = () => {
    scrolled = scroller.scrollTop
  }
  const look = (changes: readonly MutationRecord[] = []) => {
    const rows = [
      ...list.querySelectorAll<HTMLElement>(':scope > [role="row"]'),
    ]
    const gone = changes
      .flatMap(({ removedNodes }) => [...removedNodes] as HTMLElement[])
      .filter((node) => places.has(node) && !node.isConnected)
    // None of them the same, it is another list.
    const same = rows.some((row) => places.has(row))
    // A shorter list can be scrolled back, as it now ends sooner.
    const back = gone.length ? scroller.scrollTop - scrolled : 0
    for (const row of rows) {
      const was = places.get(row)
      const is = row.offsetTop
      places.set(row, is)
      if (was === undefined) {
        if (same) row.animate([{ opacity: 0, offset: 0 }], timingOf(list))
      } else if (was + back !== is) {
        const sliding = row.getAnimations().some(({ id }) => id === SLIDE)
        const { transform, zIndex } = getComputedStyle(row)
        if (sliding)
          slideFrom(
            row,
            was + back + new DOMMatrix(transform).f,
            Number(zIndex)
          )
        else slideFrom(row, was + back)
      }
    }
    for (const row of new Set(gone)) {
      if (same) fadeFrom(list, row, places.get(row)! + back)
      places.delete(row)
    }
  }
  look()
  const observer = new MutationObserver(look)
  observer.observe(list, { childList: true })
  scroller.addEventListener("scroll", onScroll, { passive: true })
  return () => {
    observer.disconnect()
    scroller.removeEventListener("scroll", onScroll)
  }
}
