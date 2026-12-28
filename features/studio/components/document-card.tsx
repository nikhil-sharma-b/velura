"use client"

import { type ReactNode, type Ref, useId } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { KeyHint, KeyHints } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { Engine, EngineSnapshot } from "@/engine"

import { BESIDE_CARD } from "../lib/beside-card"
import type { Rename } from "../lib/use-rename"
import type { RunCommand } from "../lib/studio-commands"
import { BoardControl } from "./board-control"
import { PaperPicker } from "./paper-picker"

export type DocumentCardProps = {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<EngineSnapshot, "board" | "dryingPaused" | "paper" | "wet">
  rename: Rename
  nameRef: Ref<HTMLInputElement>
  /** What was typed is to be saved: Enter, or the hand going elsewhere. */
  onCommitName(): void
  onNewArtwork(): void
  onImport(): void
  /** The backup picked is being read. */
  reading: boolean
  /** Why the last backup did not come in. */
  problem: string | null
  runCommand: RunCommand
}

/**
 * What the document's name opens (app redesign 38): the name itself, what the
 * painting lies on and how wet paint dries there, and the ways to another
 * piece.
 */
export function DocumentCard({
  engine,
  snapshot,
  rename,
  nameRef,
  onCommitName,
  onNewArtwork,
  onImport,
  reading,
  problem,
  runCommand,
}: DocumentCardProps) {
  return (
    <>
      <NameField rename={rename} ref={nameRef} onCommit={onCommitName} />
      <Separator />
      <PaperPicker engine={engine} paper={snapshot.paper} />
      <Separator />
      <BoardControl engine={engine} board={snapshot.board} />
      <Separator />
      <Drying engine={engine} snapshot={snapshot} runCommand={runCommand} />
      <div className="border-t border-hairline pt-2">
        <Row onClick={onNewArtwork}>New artwork…</Row>
        <Row
          aria-disabled={reading}
          aria-busy={reading || undefined}
          onClick={onImport}
        >
          Import a Velura backup…
          {reading && <span className="text-meta text-ink-2">Reading…</span>}
        </Row>
        {problem && (
          <p
            role="alert"
            className="pb-2 text-meta leading-normal wrap-anywhere text-vermilion-ink"
          >
            {problem}
          </p>
        )}
      </div>
    </>
  )
}

/**
 * The name, in a field. The keys that save it or not, and then what went
 * wrong, take the end of the label's line, so that nothing under it moves.
 */
function NameField({
  rename,
  ref,
  onCommit,
}: {
  rename: Rename
  ref: Ref<HTMLInputElement>
  onCommit(): void
}) {
  const id = useId()
  return (
    <div className="space-y-2">
      <div className="flex h-4 items-center justify-between text-label leading-4">
        <label htmlFor={id} className="text-ink-2">
          Name
        </label>
        {rename.failed ? (
          <span
            id={`${id}-problem`}
            role="alert"
            className="text-meta text-vermilion-ink"
          >
            Could not save this name. Try again.
          </span>
        ) : (
          rename.typing && (
            <KeyHints>
              <KeyHint keys="↵">Save</KeyHint>
              <KeyHint keys="Esc">Cancel</KeyHint>
            </KeyHints>
          )
        )}
      </div>
      <Input
        ref={ref}
        id={id}
        autoComplete="off"
        value={rename.text}
        aria-invalid={rename.failed || undefined}
        aria-describedby={rename.failed ? `${id}-problem` : undefined}
        // A click is for another name, not for a letter of this one.
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => rename.edit(event.target.value)}
        onBlur={onCommit}
        onKeyDown={(event) => {
          // The Enter that settles a word being composed is not for the name.
          if (event.key === "Enter" && !event.nativeEvent.isComposing)
            onCommit()
          // No letter of a name is meant for the canvas, which listens on the
          // window; the card has its Escape from the document.
          event.stopPropagation()
        }}
        // Refused, its line says so in the ring's place.
        className="aria-invalid:outline-none"
      />
    </div>
  )
}

function Drying({
  engine,
  snapshot,
  runCommand,
}: Pick<DocumentCardProps, "engine" | "snapshot" | "runCommand">) {
  const id = useId()
  const { dryingPaused, wet } = snapshot
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-3 pb-2">
        <div className="min-w-0 flex-1 space-y-0.5">
          <label htmlFor={id} className="block text-label leading-4">
            Pause drying
          </label>
          <p id={`${id}-hint`} className="text-meta text-ink-2">
            Wet paint stays workable until you dry it
          </p>
        </div>
        <Switch
          id={id}
          aria-describedby={`${id}-hint`}
          checked={dryingPaused}
          onCheckedChange={(paused) =>
            void engine.dispatch({ type: "setDryingPaused", paused })
          }
        />
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            aria-disabled={!wet}
            onClick={() => runCommand("brush.dryNow")}
            className="w-full"
          >
            Dry now
          </Button>
        </TooltipTrigger>
        {!wet && (
          <TooltipContent {...BESIDE_CARD}>
            Nothing is wet · paint with a fluid brush first
          </TooltipContent>
        )}
      </Tooltip>
    </div>
  )
}

/** A way out of the card: words alone, with their hover 8px out past them. */
function Row({
  children,
  ...props
}: { children: ReactNode } & React.ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      {...props}
      className="-mx-2 h-9 w-[calc(100%+1rem)] justify-between px-[7px] text-ink"
    >
      {children}
    </Button>
  )
}
