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
    const { transitionDuration, transitionTimingFunction } =
      getComputedStyle(next)
    const timing = {
      duration: parseFloat(transitionDuration) * 1000,
      easing: transitionTimingFunction,
    }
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

/** What finds or fills in the panel itself, which its picture is not. */
const OWN = ["id", "name", "data-testid", "data-takes-pointer"]

/** A panel as it looks now, which nothing can reach. */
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
