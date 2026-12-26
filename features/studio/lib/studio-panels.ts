"use client"

import { useCallback, useState } from "react"

/**
 * Every panel that opens over the canvas, and whether it is open as the studio
 * appears. Dialogs are not here: they cover the studio until they are answered,
 * so none of them ever belongs to an edge of it.
 */
const OPEN_AT_FIRST = {
  layers: true,
  brushEditor: false,
  color: false,
  history: false,
  brushLibrary: false,
  vectorBrushes: false,
  erasers: false,
  penSettings: false,
}

export type StudioPanel = keyof typeof OPEN_AT_FIRST

export type OpenPanels = Readonly<Record<StudioPanel, boolean>>

export type SetPanelOpen = (
  panel: StudioPanel,
  open: boolean | ((was: boolean) => boolean)
) => void

/**
 * Which of the studio's panels are open, kept in one place so that where a
 * panel sits can change without moving what opens it.
 */
export function useStudioPanels(): { open: OpenPanels; setOpen: SetPanelOpen } {
  const [open, setPanels] = useState<OpenPanels>(OPEN_AT_FIRST)
  const setOpen = useCallback<SetPanelOpen>(
    (panel, next) =>
      setPanels((panels) => {
        const value = typeof next === "function" ? next(panels[panel]) : next
        return value === panels[panel] ? panels : { ...panels, [panel]: value }
      }),
    []
  )
  return { open, setOpen }
}
