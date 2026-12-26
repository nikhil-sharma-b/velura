"use client"

import type { ComponentProps } from "react"

import { IconButton as SharedIconButton } from "@/components/ui/icon-button"
import { KeybindHint } from "@/features/commands/components/keybind-hint"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"

import { studioCommands } from "../lib/studio-commands"

/**
 * An icon button that runs a studio command, or could: it names the command,
 * and its tooltip shows the keybind as the registry has it.
 */
export function IconButton({
  command,
  ...props
}: Omit<ComponentProps<typeof SharedIconButton>, "shortcut"> & {
  command?: string
}) {
  const commands = useBoundRegistry(studioCommands)
  return (
    <SharedIconButton
      {...props}
      shortcut={command && <KeybindHint registry={commands} id={command} />}
    />
  )
}
