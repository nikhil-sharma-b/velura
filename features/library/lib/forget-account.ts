import { keybindPreference } from "@/features/commands/hooks/use-keybind-overrides"
import { forgetCarried } from "@/features/library/lib/carrying"
import { rulerPreference } from "@/features/studio/lib/ruler-preference"
import { edgePreference } from "@/features/studio/lib/studio-edges"

/** Drops what this browser keeps of an account beyond its session. */
export function forgetAccountHere(): void {
  keybindPreference.forget()
  rulerPreference.forget()
  edgePreference.forget()
  forgetCarried()
}
