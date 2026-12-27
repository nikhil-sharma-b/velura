/** How wide the picker's knobs are drawn, in CSS px, rim and all. */
export const KNOB = 18

/** Where a share of a track falls for a knob that never hangs over its ends. */
export const knobTravel = (share: number) =>
  `calc(${KNOB / 2}px + (100% - ${KNOB}px) * ${share})`
