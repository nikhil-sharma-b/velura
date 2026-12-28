"use client"

import { useState } from "react"

import { SettingsDialog } from "@/features/settings/components/settings-dialog"
import type { SettingsSection } from "@/features/settings/lib/sections"
import { createLocalPenSettingsStore } from "@/features/studio/lib/local-pen-settings"
import { studioCommands } from "@/features/studio/lib/studio-commands"

/**
 * The studio's settings, opened from the library. Its own module so the
 * command list, and the engine it names, load only when it is opened.
 */
export default function LibrarySettings({
  section,
  onSectionChange,
}: {
  section: SettingsSection | null
  onSectionChange(section: SettingsSection | null): void
}) {
  const [pen] = useState(() => createLocalPenSettingsStore())
  return (
    <SettingsDialog
      section={section}
      onSectionChange={onSectionChange}
      commands={studioCommands}
      pen={pen}
    />
  )
}
