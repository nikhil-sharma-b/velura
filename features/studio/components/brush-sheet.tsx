"use client"

import { ArrowCounterClockwiseIcon, XIcon } from "@phosphor-icons/react"
import { type ReactNode, useCallback, useState } from "react"

import { Button } from "@/components/ui/button"
import { IconButton } from "@/components/ui/icon-button"
import { Kbd } from "@/components/ui/kbd"
import { TabsContent } from "@/components/ui/tabs"
import type { Brush } from "@/engine/brush/brush"
import type { VectorBrush } from "@/engine/brush/vector-brush"
import { cn } from "@/lib/utils"

import { BrushPreview } from "./brush-preview"

/**
 * What the two brush editors are both made of (D32): a sheet with the name
 * over the stroke it draws, tabs that scroll between those and the footer,
 * and Save.
 */

/**
 * Whose the brush is. Only the artist's own can be saved over: one that came
 * with the app, or has since been deleted, has nothing to write to. A `new`
 * one was made from shapes and has not been saved at all.
 */
export type BrushOrigin = "builtin" | "own" | "gone" | "new"

/** A Save that is off, as the editor's frames fill it. */
const UNSAVABLE = "aria-disabled:bg-ink/6"

/** Why there is nothing to save or to reset. */
const UNCHANGED = "Nothing has changed yet"

/** The sheet and its header. */
export function BrushSheet({
  name,
  origin,
  edited,
  onClose,
  onEscape,
  children,
}: {
  name: string
  origin: BrushOrigin
  /** Not what was saved. */
  edited: boolean
  /** Dismisses the editor; Escape inside it does the same. */
  onClose(): void
  /** Escape, pressed in the editor: something in front of it may go first. */
  onEscape(): void
  children: ReactNode
}) {
  return (
    <section
      aria-label="Brush editor"
      className="flex min-h-0 flex-1 flex-col px-5 pt-5 pb-4"
      onKeyDown={(event) => {
        // Only a key pressed in the editor itself: a select's list is portaled
        // out of it and dismisses itself on Escape without closing the editor.
        if (
          event.key !== "Escape" ||
          !event.currentTarget.contains(event.target as Node)
        )
          return
        event.preventDefault()
        onEscape()
      }}
    >
      <header className="flex h-7 shrink-0 items-center gap-2 text-body">
        <h2 className="truncate font-medium">{name}</h2>
        <span
          role="status"
          data-testid="brush-standing"
          className="shrink-0 text-ink-2"
        >
          {origin === "new"
            ? "New"
            : [origin === "builtin" && "Built-in", edited && "Edited"]
                .filter(Boolean)
                .join(" · ")}
        </span>
        <IconButton
          label="Close brush editor"
          shortcut={<Kbd>Esc</Kbd>}
          side="left"
          size="icon-sm"
          onClick={onClose}
          className="ml-auto"
        >
          <XIcon className="size-5" />
        </IconButton>
      </header>
      {children}
    </section>
  )
}

/** The stroke the brush draws, over the tabs. */
export function SheetPreview({
  brush,
  waiting,
}: {
  brush: Brush | VectorBrush
  waiting?: boolean
}) {
  return (
    <div className="mt-4 h-24 shrink-0 rounded-lg border border-hairline bg-paper px-3.5 py-[11px] text-ink">
      <BrushPreview brush={brush} waiting={waiting} className="size-full" />
    </div>
  )
}

/**
 * What is under the tabs, scrolling on its own between them and the footer. It
 * runs to the sheet's edge, so that its scrollbar is there and the ring round
 * a control in it is never cut off. The rows are 20 apart to the eye: a slider's
 * is 2 higher than the words in it, and is moved up by that.
 *
 * While there is more of it below, the foot fades, and what the keyboard goes
 * to is brought clear of that.
 */
export function SheetBody({
  tab,
  children,
}: {
  tab: string
  children: ReactNode
}) {
  const [more, setMore] = useState(false)
  /** Watches the last of it, which is only there while the tab is open. */
  const watch = useCallback((last: HTMLDivElement | null) => {
    if (!last) return
    const seen = new IntersectionObserver(
      (entries) => setMore(!entries.at(-1)!.isIntersecting),
      { root: last.parentElement }
    )
    seen.observe(last)
    return () => seen.disconnect()
  }, [])
  return (
    <TabsContent value={tab} className="relative -mx-5 mt-4 min-h-0">
      <div className="scroll-rounded scroll-slim h-full scroll-pb-8 overflow-y-auto overscroll-contain py-1 pr-2.5 pl-5 [scrollbar-gutter:stable]">
        {/* A slider that does nothing is a bare rail with its knob (20m). */}
        <div className="space-y-5 [&_[data-slot=slider-range][data-disabled]]:hidden [&_[data-slot=slider-setting]]:-mt-0.5 [&_[data-slot=slider-thumb][data-disabled]]:bg-paper">
          {children}
        </div>
        <div ref={watch} aria-hidden className="-mt-px h-px" />
      </div>
      <div
        aria-hidden
        data-testid="more-below"
        className={cn(
          "pointer-events-none absolute right-2.5 bottom-0 left-0 h-8 bg-linear-to-b from-paper-raised/0 to-paper-raised transition-opacity duration-tooltip ease-appear",
          !more && "opacity-0"
        )}
      />
    </TabsContent>
  )
}

/** What says how a tab's settings work, in one line where it is `short`. */
export function Hint({
  short,
  children,
}: {
  short?: boolean
  children: ReactNode
}) {
  return (
    <p
      className={cn(
        "text-meta text-ink-2",
        short ? "leading-[15px]" : "leading-normal"
      )}
    >
      {children}
    </p>
  )
}

/**
 * Edits are already on the brush in the hand; what Save changes is the brush
 * they are measured against, and Reset is the way back to it. All are off
 * until the working brush has moved, and hold on to the focus, so that Escape
 * still closes the editor from them. A new brush has Save alone, there from
 * the start.
 */
export function SheetFooter({
  origin,
  edited,
  onReset,
  onSave,
  onSaveAsNew,
}: {
  origin: BrushOrigin
  edited: boolean
  onReset(): void
  /** Writes the working brush. Settles once it is done with. */
  onSave(): Promise<unknown>
  onSaveAsNew(): Promise<unknown>
}) {
  const [saving, setSaving] = useState<"over" | "new" | null>(null)
  const keep = (how: "over" | "new") => {
    setSaving(how)
    void (how === "over" ? onSave() : onSaveAsNew()).finally(() =>
      setSaving(null)
    )
  }
  /** For either Save, which keeps its focus once there is nothing to save. */
  const saveButton = (how: "over" | "new") => ({
    busy: saving === how && "Saving…",
    // While the other is at work it is held back without a word: the brush did
    // change, and the wait is a short one.
    "aria-disabled": saving !== null,
    disabled: !edited && origin !== "new",
    reason: UNCHANGED,
    onClick: () => keep(how),
  })
  const over = origin === "own" || origin === "new"
  return (
    <footer className="mt-4 flex shrink-0 items-center gap-2 border-t border-hairline pt-3.5">
      <IconButton
        label="Reset to saved"
        disabled={!edited || saving !== null}
        reason={!edited && UNCHANGED}
        onClick={onReset}
        className="mr-auto"
      >
        <ArrowCounterClockwiseIcon />
      </IconButton>
      {origin !== "new" && (
        <Button
          variant={over ? "outline" : "default"}
          className={cn(over ? "px-3" : "px-[11px]", !over && UNSAVABLE)}
          {...saveButton("new")}
        >
          Save as new
        </Button>
      )}
      {over && (
        <Button className={cn("px-[13px]", UNSAVABLE)} {...saveButton("over")}>
          Save
        </Button>
      )}
    </footer>
  )
}
