"use client"

import { ExportIcon } from "@phosphor-icons/react"
import { useRef, useState } from "react"

import { Popover } from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Engine, EngineSnapshot } from "@/engine"

import {
  type ExportChoice,
  FIRST_CHOICE,
  fitsCanvas,
  sizeAt,
} from "../lib/export-file"
import type { ShareLink } from "../lib/share-link"
import { useExport } from "../lib/use-export"
import { ExportTab } from "./export-tab"
import { IconButton } from "./icon-button"
import { type Revoking, ShareLinkTab } from "./share-link-tab"

/**
 * The painting out of the studio, from one button at the top right (app
 * redesign 11): as a file, or as a link anyone can open. What was chosen is
 * kept for as long as the studio is open.
 */
export function ShareExport({
  engine,
  documentId,
  size,
  painting,
  share,
  online,
  open,
  onOpenChange,
  whyNot,
}: {
  engine: Engine
  documentId?: string
  size: Pick<EngineSnapshot, "width" | "height">
  /** What the painting is called. */
  painting: string
  share?: ShareLink
  online: boolean
  open: boolean
  onOpenChange(open: boolean): void
  /** Why the card cannot be opened right now, if it cannot. */
  whyNot?: string
}) {
  const content = useRef<HTMLDivElement>(null)
  const [choice, setChoice] = useState(FIRST_CHOICE)
  const file = useExport(engine, open)
  const [revoking, setRevoking] = useState<Revoking>("no")

  // Opened again, the card says nothing of the last time.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      file.settle()
      if (revoking !== "sending") setRevoking("no")
    }
  }

  // A backup taken in can be of a larger painting than the scale was for.
  const chosen: ExportChoice = fitsCanvas(sizeAt(size, choice.scale))
    ? choice
    : { ...choice, scale: "1×" }
  const locked = file.state.is === "running"

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>
        <IconButton
          label="Share & export"
          command="document.shareExport"
          side="bottom"
          align="end"
          size="icon-lg"
          hushed={open}
          disabled={!!whyNot}
          reason={whyNot}
        >
          <ExportIcon />
        </IconButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          ref={content}
          side="bottom"
          align="end"
          sideOffset={8}
          alignOffset={2}
          aria-label="Share & export"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            content.current?.focus()
          }}
          // A question in it has the first Escape, and the card the next.
          onEscapeKeyDown={(event) => {
            if (revoking !== "asked" && revoking !== "failed") return
            event.preventDefault()
            setRevoking("no")
          }}
          className="scroll-rounded max-h-[var(--radix-popover-content-available-height)] w-85 overflow-y-auto p-4"
        >
          <Tabs defaultValue="export" className="gap-3.5">
            <TabsList
              inert={locked}
              aria-label="Share & export"
              className="w-full inert:opacity-45"
            >
              <TabsTrigger value="export">Export</TabsTrigger>
              <TabsTrigger value="share">Share link</TabsTrigger>
            </TabsList>
            <TabsContent value="export" className="flex flex-col gap-3.5">
              <ExportTab
                engine={engine}
                size={size}
                painting={painting}
                choice={chosen}
                onChoose={(change) => {
                  file.settle()
                  setChoice({ ...chosen, ...change })
                }}
                state={file.state}
                onExport={() => void file.start(painting, chosen)}
                onCancel={file.cancel}
              />
            </TabsContent>
            <TabsContent value="share">
              <ShareLinkTab
                documentId={documentId}
                painting={painting}
                share={share}
                online={online}
                revoking={revoking}
                onRevoking={setRevoking}
              />
            </TabsContent>
          </Tabs>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
