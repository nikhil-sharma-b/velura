import { ChangedDot } from "@/components/ui/changed-dot"

/**
 * The line over a select in the brush editor: its name, a dot once it is not
 * what was saved, and in the name's place what is wrong with it. One line
 * whatever it says, so nothing under it moves.
 */
export function SettingLabel({
  label,
  changed,
  problem,
  disabled,
}: {
  label: string
  changed: boolean
  problem?: string | null
  /** The control under it does nothing for now. */
  disabled?: boolean
}) {
  return (
    <div
      data-disabled={disabled || undefined}
      className="flex h-4 items-center gap-1.5 text-label leading-4 text-ink-2 data-disabled:text-ink-3"
    >
      {problem ? (
        <span
          role="alert"
          title={problem}
          className="truncate text-vermilion-ink"
        >
          {label} · {problem}
        </span>
      ) : (
        label
      )}
      {changed && <ChangedDot label={`${label} changed`} />}
    </div>
  )
}

/** A select as wide as the sheet, over the sheet's own paper. */
export const SHEET_SELECT =
  "w-full rounded-md bg-transparent pr-2.5 pl-2 data-[size=default]:h-10 [&>svg]:size-5"
