"use client"

import { useRef, useState } from "react"

import { normaliseDocumentName } from "@/convex/lib/documents"

export type Rename = Readonly<{
  /** What the field holds: the name being typed, or else the one it has. */
  text: string
  /** Something has been typed that is not saved yet. */
  typing: boolean
  /** It could not be saved, and is still in the field. */
  failed: boolean
  edit(text: string): void
  /**
   * Saves what was typed. Null when there is nothing new to say: nothing was
   * typed, it is being saved already, or more has been typed since.
   */
  commit(): Promise<"saved" | "failed" | null>
  /** Puts the name it has back. */
  cancel(): void
}>

/**
 * A new name for the document, from the first key to the save (app redesign
 * 38). The name itself changes only once it is saved, so what shows it does
 * not move meanwhile; one that cannot be saved stays here to try again.
 */
export function useRename(
  name: string,
  save: (name: string) => Promise<unknown>
): Rename {
  const [draft, setDraft] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  // As the state, but current within one event: Enter saves, and the field
  // losing the focus right after it is not to save the same again.
  const typed = useRef<string | null>(null)
  const saving = useRef<string | null>(null)

  function edit(text: string | null) {
    typed.current = text
    setDraft(text)
    setFailed(false)
  }

  return {
    text: draft ?? name,
    typing: draft !== null,
    failed,
    edit,
    cancel: () => edit(null),
    async commit() {
      const entry = typed.current
      if (entry === null || saving.current === entry) return null
      const next = normaliseDocumentName(entry)
      if (next === name) {
        edit(null)
        return "saved"
      }
      saving.current = entry
      setFailed(false)
      try {
        await save(next)
        // Typed on meanwhile, that is a name of its own to save.
        if (typed.current !== entry) return null
        edit(null)
        return "saved"
      } catch {
        if (typed.current !== entry) return null
        setFailed(true)
        return "failed"
      } finally {
        if (saving.current === entry) saving.current = null
      }
    },
  }
}
