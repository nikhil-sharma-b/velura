/** Numbers to a sample, in the order `SampleBuffer.push` takes them. */
export const SAMPLE_FIELDS = 6

/** A press the pen has made that cannot be drawn yet, with what it sent. */
export interface HeldPress<Down> {
  down: Down
  /** What came after the press itself, `SAMPLE_FIELDS` to a sample. */
  samples: number[]
  lifted: boolean
}

/** A command in its place in the queue: run there, or told it was dropped. */
export type HeldCommand = (drop?: boolean) => unknown

/** What waits: a press to be made, or a command to be run in its place. */
export type HeldTurn<Down> = HeldPress<Down> | HeldCommand

/**
 * The presses and commands waiting their turn, oldest first. Only the newest
 * press can still have the pen down, so that is the one input goes to.
 */
export function createHeldPresses<Down>() {
  const turns: HeldTurn<Down>[] = []
  /** Where the press the pen is down on is, or -1. */
  const open = () => {
    for (let at = turns.length - 1; at >= 0; at--) {
      const turn = turns[at]!
      if (typeof turn !== "function") return turn.lifted ? -1 : at
    }
    return -1
  }
  const press = () => turns[open()] as HeldPress<Down> | undefined
  return {
    hold(down: Down) {
      turns.push({ down, samples: [], lifted: false })
    },
    after(command: HeldCommand) {
      turns.push(command)
    },
    /** Takes a sample for the press the pen is down on, if one is held. */
    record(sample: readonly number[]): boolean {
      const held = press()
      held?.samples.push(...sample)
      return !!held
    },
    /** The pen lifted. False where it was not a held press it was down on. */
    lift(): boolean {
      const held = press()
      if (held) held.lifted = true
      return !!held
    },
    /** Takes back the press the pen is down on, if one is held. */
    cancel(): boolean {
      const at = open()
      if (at >= 0) turns.splice(at, 1)
      return at >= 0
    },
    first: (): HeldTurn<Down> | undefined => turns[0],
    shift: (): HeldTurn<Down> | undefined => turns.shift(),
  }
}
