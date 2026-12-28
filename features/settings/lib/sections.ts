/** The sections of the Settings dialog, in the order its column lists them. */
export const SETTINGS_SECTIONS = {
  general: "General",
  tools: "Tools",
  pen: "Pen",
  canvas: "Canvas",
  shortcuts: "Keyboard shortcuts",
} as const

export type SettingsSection = keyof typeof SETTINGS_SECTIONS
