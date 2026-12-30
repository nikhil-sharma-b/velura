import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

import { SettingLabel, SHEET_SELECT } from "./setting-label"

export type Choice<T extends string> = Readonly<{
  value: T
  label: string
  /** What choosing it does, under its name in the list. */
  detail?: string
}>

/**
 * The list of a select in the brush editor: each choice over what it does, the
 * chosen one filled rather than ticked. It hangs from the select's right end.
 */
export function ChoiceList<T extends string>({
  choices,
  className,
}: {
  choices: readonly Choice<T>[]
  className?: string
}) {
  return (
    <SelectContent
      align="end"
      sideOffset={2}
      className={cn("p-1.5", className)}
    >
      {choices.map((choice) => (
        <SelectItem
          key={choice.value}
          value={choice.value}
          className={cn(
            "px-2.5 data-[state=checked]:bg-ink/4 [&>span:first-child]:hidden",
            choice.detail && "mb-0.5 min-h-[49px] py-2 last:mb-0"
          )}
        >
          <span className="flex flex-col gap-0.5">
            <span className="leading-4">{choice.label}</span>
            {choice.detail && (
              <span className="text-meta leading-[15px] text-ink-2">
                {choice.detail}
              </span>
            )}
          </span>
        </SelectItem>
      ))}
    </SelectContent>
  )
}

/** A setting that is one of a few named things. */
export function ChoiceSetting<T extends string>({
  label,
  name = label,
  value,
  choices,
  changed,
  disabled,
  problem,
  brief,
  onChange,
}: {
  label: string
  /** What it is called where the label says too little. */
  name?: string
  value: T
  choices: readonly Choice<T>[]
  changed: boolean
  disabled?: boolean
  /** Why the last choice was not taken. */
  problem?: string | null
  /** The closed select says the name alone, not what it does too. */
  brief?: boolean
  onChange(value: T): void
}) {
  const chosen = choices.find((choice) => choice.value === value)
  return (
    <div className="space-y-2">
      <SettingLabel
        label={label}
        changed={changed}
        disabled={disabled}
        problem={problem}
      />
      <Select
        disabled={disabled}
        value={value}
        onValueChange={(next) => onChange(next as T)}
      >
        <SelectTrigger
          className={SHEET_SELECT}
          aria-label={name}
          aria-invalid={!!problem}
        >
          <SelectValue>
            {brief || !chosen?.detail
              ? chosen?.label
              : // Run on after the name, it starts no sentence of its own.
                `${chosen.label} — ${chosen.detail[0].toLowerCase()}${chosen.detail.slice(1)}`}
          </SelectValue>
        </SelectTrigger>
        <ChoiceList choices={choices} className="w-80" />
      </Select>
    </div>
  )
}
