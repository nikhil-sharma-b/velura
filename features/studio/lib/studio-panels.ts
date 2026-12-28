"use client"

import { useCallback, useState } from "react"

/**
 * The studio's panels, and whether each is open as the studio appears. A lone
 * setting's popover keeps its own state, as nothing else opens or closes it,
 * and so does a menu. Dialogs are not here either: they cover the studio until
 * they are answered, so none of them ever belongs to an edge of it.
 */
const OPEN_AT_FIRST = {
  layers: false,
  brushEditor: false,
  color: false,
  history: false,
  documentCard: false,
  shareExport: false,
  brushPicker: false,
  brushCard: false,
  penSettings: false,
}

export type StudioPanel = keyof typeof OPEN_AT_FIRST

/**
 * What the bottom edge opens: gone when the edge goes, or a stroke begins. They
 * stand in the same place over it, so opening one closes the others.
 */
export const BOTTOM_EDGE_PANELS = [
  "brushCard",
  "brushPicker",
  "color",
] as const satisfies readonly StudioPanel[]

/** The top edge's cards, which go with it and with a stroke as those do. */
export const TOP_EDGE_CARDS = [
  "documentCard",
  "shareExport",
] as const satisfies readonly StudioPanel[]

const givingWay = (panel: StudioPanel) =>
  BOTTOM_EDGE_PANELS.some((each) => each === panel)
    ? Object.fromEntries(BOTTOM_EDGE_PANELS.map((each) => [each, false]))
    : {}

export type OpenPanels = Readonly<Record<StudioPanel, boolean>>

/** Opens or closes a panel; a component is given only the ones it may. */
export type SetPanelOpen<Panel extends StudioPanel = StudioPanel> = (
  panel: Panel,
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
        if (value === panels[panel]) return panels
        return { ...panels, ...(value && givingWay(panel)), [panel]: value }
      }),
    []
  )
  return { open, setOpen }
}
