"use client"

import type { ComponentProps } from "react"

import { IconButton as SharedIconButton } from "@/components/ui/icon-button"
import { KeybindHint } from "@/features/commands/components/keybind-hint"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"

import { studioCommands } from "../lib/studio-commands"

/**
 * An icon button that runs a studio command, or could: it names the command,
 * and its tooltip shows the keybind as the registry has it. One that goes with
 * two keys, as a size does with its down and up, names both commands. What no
 * command's key says goes in `shortcut` instead.
 */
export function IconButton({
  command,
  shortcut,
  ...props
}: ComponentProps<typeof SharedIconButton> & {
  command?: string | readonly string[]
}) {
  const commands = useBoundRegistry(studioCommands)
  return (
    <SharedIconButton
      {...props}
      shortcut={
        typeof command === "string" ? (
          <KeybindHint registry={commands} id={command} />
        ) : command ? (
          <span className="flex gap-1 empty:hidden">
            {command.map((id) => (
              <KeybindHint key={id} registry={commands} id={id} />
            ))}
          </span>
        ) : (
          shortcut
        )
      }
    />
  )
}
