"use client"

import {
  type ComponentProps,
  type ComponentType,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Popover } from "@/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  decodeVeluraFile,
  type Engine,
  type ImportedVeluraFile,
} from "@/engine"
import { lastInputWasPointer } from "@/lib/input-modality"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"

import { useRename } from "../lib/use-rename"
import { DocumentCard, type DocumentCardProps } from "./document-card"

/** What starts another piece in the library, for a studio that has one. */
export type NewDocumentDialog = ComponentType<{
  open: boolean
  onOpenChange(open: boolean): void
  /** It has no trigger of its own to give the focus back to. */
  onCloseAutoFocus(event: Event): void
}>

const says = (error: unknown) =>
  error instanceof Error ? error.message : "That file could not be read."

/**
 * What the document is called, in the top edge, and the card it opens. The
 * card gives way to what it asks: another piece, or a backup in this one's
 * place.
 */
export function DocumentName({
  engine,
  name,
  onRename,
  newDocumentDialog: NewDocument,
  open,
  onOpenChange,
  disabled,
  ...card
}: Pick<DocumentCardProps, "snapshot" | "runCommand"> & {
  engine: Pick<Engine, "dispatch" | "importDocument">
  name: string
  /** Saves a new name, and rejects when it could not be. */
  onRename(name: string): Promise<unknown>
  /** Without one, there is no library, and a new artwork clears this one. */
  newDocumentDialog?: NewDocumentDialog
  open: boolean
  onOpenChange(open: boolean): void
  disabled: boolean
}) {
  const rename = useRename(name, onRename)
  /** What the card has asked, and stands back for. */
  const [asking, setAsking] = useState<"new" | "import" | null>(null)
  /** The backup asked about, and its file's name, which outlasts the asking. */
  const backup = useRef<ImportedVeluraFile | null>(null)
  const [fileName, setFileName] = useState("")
  const [reading, setReading] = useState(false)
  const [replacing, setReplacing] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  /** Whether the card is there still, for what ends after it was closed. */
  const isOpen = useRef(open)
  useEffect(() => {
    isOpen.current = open
  }, [open])

  /** Out of the field, whose keys are the studio's again. */
  function leaveField() {
    if (document.activeElement === field.current) content.current?.focus()
  }

  async function commitName() {
    if (!rename.typing) return leaveField()
    const outcome = await rename.commit()
    if (outcome === "saved") leaveField()
    else if (outcome === "failed" && !isOpen.current)
      // Closed over it, the card has it still, and cannot say so.
      toast.error("Could not save this name. Try again.", { id: "rename" })
  }

  /** The card closes for the question, and nothing is left of both. */
  function ask(next: "new" | "import") {
    onOpenChange(false)
    setAsking(next)
  }

  /** A question closed by a key: the row that asked it has gone. */
  function backToName() {
    if (!lastInputWasPointer() && !isOpen.current) button.current?.focus()
  }

  /** Read before it is asked about: one that can't be is no question. */
  async function read(file: File) {
    setProblem(null)
    setReading(true)
    try {
      const decoded = await decodeVeluraFile(
        new Uint8Array(await file.arrayBuffer())
      )
      // Whoever closed the card has gone back to painting.
      if (!isOpen.current) return
      backup.current = decoded
      setFileName(file.name)
      ask("import")
    } catch (error) {
      setProblem(`${says(error)} ${name} is unchanged.`)
    } finally {
      setReading(false)
    }
  }

  function closeQuestion() {
    backup.current = null
    setAsking(null)
  }

  async function replace() {
    if (!backup.current) return
    setReplacing(true)
    try {
      await engine.importDocument(backup.current)
    } catch (error) {
      setProblem(`${says(error)} ${name} is unchanged.`)
      onOpenChange(true)
    } finally {
      setReplacing(false)
      closeQuestion()
    }
  }

  return (
    <>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          if (next) setProblem(null)
          onOpenChange(next)
        }}
      >
        <Popover.Trigger asChild>
          <NameButton
            ref={button}
            aria-disabled={disabled}
            inUse={open || !!asking}
          >
            {name}
          </NameButton>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            ref={content}
            side="bottom"
            align="start"
            sideOffset={8}
            alignOffset={-4}
            aria-label="Document"
            // The card itself, not its first field, which would keep every
            // key to itself.
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              content.current?.focus()
            }}
            // A name being typed has the first Escape, and the card the next.
            onEscapeKeyDown={(event) => {
              if (document.activeElement !== field.current) return
              if (event.isComposing) event.preventDefault()
              else if (rename.typing) {
                event.preventDefault()
                rename.cancel()
                leaveField()
              }
            }}
            className="scroll-rounded flex max-h-[var(--radix-popover-content-available-height)] w-80 flex-col gap-4 overflow-y-auto p-4 pb-2"
          >
            <DocumentCard
              {...card}
              engine={engine}
              rename={rename}
              nameRef={field}
              onCommitName={() => void commitName()}
              onNewArtwork={() => ask("new")}
              onImport={() => picker.current?.click()}
              reading={reading}
              problem={problem}
            />
            <input
              ref={picker}
              type="file"
              hidden
              aria-label="Velura backup"
              accept=".velura,application/x-velura,application/zip"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ""
                if (file) void read(file)
              }}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {NewDocument && (
        <NewDocument
          open={asking === "new"}
          onOpenChange={(open) => !open && closeQuestion()}
          onCloseAutoFocus={backToName}
        />
      )}
      <Question
        open={asking === "new" && !NewDocument}
        onClose={closeQuestion}
        onCloseAutoFocus={backToName}
        title="Start a new artwork?"
        keep="Keep artwork"
        go="Clear canvas"
        onGo={() => {
          void engine.dispatch({ type: "clearDocument", asNew: true })
          closeQuestion()
        }}
      >
        This removes every layer and mark from this canvas. Its size stays the
        same, ready for a new piece. Export a backup first to keep this one.
      </Question>
      <Question
        open={asking === "import"}
        // Half way in, there is no painting to keep.
        onClose={() => !replacing && closeQuestion()}
        onCloseAutoFocus={backToName}
        title={`Replace ${name}?`}
        keep="Keep it"
        go="Replace"
        busy={replacing && "Replacing…"}
        onGo={() => void replace()}
      >
        {fileName} takes this painting’s place, and undo can’t bring it back.
        Export a backup first to keep it.
      </Question>
    </>
  )
}

/** The name as a chip, which holds the edge open while it is `inUse`. */
function NameButton({
  inUse,
  children,
  className,
  ...props
}: ComponentProps<typeof Button> & { inUse: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          {...props}
          data-state={inUse ? "open" : "closed"}
          className={cn(
            "h-9 max-w-64 min-w-0 shrink rounded-md px-[7px] text-ink max-md:h-9",
            inUse && "bg-ink/6",
            className
          )}
        >
          <span className="truncate">{children}</span>
        </Button>
      </TooltipTrigger>
      {!inUse && (
        <TooltipContent side="bottom" align="start">
          Name, paper, board and drying
        </TooltipContent>
      )}
    </Tooltip>
  )
}

/**
 * Asked before the painting goes for good. The way out that keeps it has the
 * focus, as undo cannot bring it back.
 */
function Question({
  open,
  onClose,
  onCloseAutoFocus,
  title,
  keep,
  go,
  onGo,
  busy = false,
  children,
}: {
  open: boolean
  onClose(): void
  onCloseAutoFocus(): void
  title: string
  keep: string
  go: string
  onGo(): void
  /** What is being done, while it is. */
  busy?: string | false
  children: ReactNode
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {children}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={!!busy}>{keep}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            busy={busy}
            // The one who asked closes it, once it is done.
            onClick={(event) => {
              event.preventDefault()
              onGo()
            }}
          >
            {go}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
