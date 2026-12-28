"use client"

import { useTheme } from "next-themes"
import { useId } from "react"

import { Segmented } from "@/components/ui/segmented"
import { Switch } from "@/components/ui/switch"
import type { RasterMagnification } from "@/engine/view/magnification"
import { useSettingsSync } from "@/features/commands/lib/settings-sync"
import {
  useRasterMagnification,
  writeRasterMagnification,
} from "@/features/studio/lib/magnification-preference"
import {
  type Edge,
  EDGES,
  edgePreference,
  pinEdge,
  usePinnedEdges,
} from "@/features/studio/lib/studio-edges"

import { GroupLabel, SectionText, SettingRow } from "./setting-row"

/** As wide as their words, not all as wide as the widest. */
const CHOICES = "shrink-0 auto-cols-auto"

/** A row whose control is one of a few choices, all in sight. */
function ChoiceRow<T extends string>({
  label,
  hint,
  ...choice
}: {
  label: string
  hint: string
  value: T
  options: readonly (readonly [T, string])[]
  onChange(value: T): void
}) {
  const id = useId()
  return (
    <SettingRow
      line
      label={label}
      hint={hint}
      labelId={`${id}-label`}
      hintId={`${id}-hint`}
    >
      <Segmented
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
        className={CHOICES}
        {...choice}
      />
    </SettingRow>
  )
}

const THEMES = [
  ["system", "Match system"],
  ["light", "Light"],
  ["dark", "Dark"],
] as const

export function GeneralSection() {
  // The same choice D toggles, kept by next-themes on this device.
  const { theme, setTheme } = useTheme()
  return (
    <>
      <SectionText>
        How Velura looks on this device. D switches between light and dark from
        anywhere.
      </SectionText>
      <GroupLabel>Appearance</GroupLabel>
      <ChoiceRow
        label="Theme"
        hint="Match system follows your device’s light or dark setting"
        value={(theme ?? "system") as (typeof THEMES)[number][0]}
        options={THEMES}
        onChange={setTheme}
      />
    </>
  )
}

const MAGNIFICATIONS: readonly (readonly [RasterMagnification, string])[] = [
  ["pixels", "Pixels when zoomed in"],
  ["smooth", "Smooth"],
]

export function CanvasSection() {
  return (
    <>
      <SectionText>
        How the painting is drawn on this screen. Exports and thumbnails are
        never changed by it.
      </SectionText>
      <GroupLabel>Magnification</GroupLabel>
      <ChoiceRow
        label="Raster layers when magnified"
        hint="Past 200%, Pixels shows each pixel as a square; Smooth blends them"
        value={useRasterMagnification()}
        options={MAGNIFICATIONS}
        onChange={writeRasterMagnification}
      />
    </>
  )
}

const EDGE_WORDS: Record<Edge, readonly [label: string, hint: string]> = {
  left: ["Left edge", "Brush, eraser, smudge, selection and the other tools"],
  top: ["Top edge", "Library, document name, undo, redo and export"],
  right: ["Right edge", "Layers"],
  bottom: ["Bottom edge", "Brush, colours, size and zoom"],
}

export function ToolsSection() {
  const id = useId()
  const pinned = usePinnedEdges()
  const stored = edgePreference.useStored()
  const { sync } = useSettingsSync()
  return (
    <>
      <SectionText>
        Tools fade into the paper while you paint and return when the pen nears
        their edge. Keep an edge’s tools out all the time here, or with the pin
        on that edge.
      </SectionText>
      <GroupLabel id={id}>Keep tools visible</GroupLabel>
      <div role="group" aria-labelledby={id}>
        {EDGES.map((edge) => {
          const [label, hint] = EDGE_WORDS[edge]
          return (
            <SettingRow
              key={edge}
              label={label}
              hint={hint}
              labelId={`${id}-${edge}`}
              hintId={`${id}-${edge}-hint`}
              line={edge !== "bottom"}
            >
              <Switch
                aria-labelledby={`${id}-${edge}`}
                aria-describedby={`${id}-${edge}-hint`}
                // The account may have some pinned; with no copy of its choice
                // here, on or off would be a guess.
                loading={sync === "loading" && !stored}
                checked={pinned.includes(edge)}
                onCheckedChange={(on) => pinEdge(edge, on)}
              />
            </SettingRow>
          )
        })}
      </div>
    </>
  )
}
