/** How wide the picker's knobs are drawn, in CSS px, rim and all. */
export const KNOB = 18

/** Where a share of a track falls for a knob that never hangs over its ends. */
export const knobTravel = (share: number) =>
  `calc(${KNOB / 2}px + (100% - ${KNOB}px) * ${share})`

/**
 * What goes under the focus ring of a knob, which stands on colour and may
 * stand on the ring's own: paper in the ring's 2px gap, and 1px of it round
 * the outside.
 */
export const KNOB_FOCUS = "focus-visible:shadow-[0_0_0_5px_var(--paper-raised)]"
