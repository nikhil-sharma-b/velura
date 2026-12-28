"use client"

import { useRef, useState } from "react"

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
import { cn } from "@/lib/utils"

/**
 * Asks before a document goes for good (12e). One that could not be deleted is
 * still there, and the same dialog says so and offers to try again (28l).
 */
export function DeleteDocumentDialog({
  name,
  open,
  onClose,
  onDelete,
  onCloseAutoFocus,
}: {
  name: string
  open: boolean
  onClose(): void
  onDelete(): Promise<unknown>
  onCloseAutoFocus(event: Event): void
}) {
  const [step, setStep] = useState<"asked" | "deleting" | "failed">("asked")
  // Kept while a second try is under way, so that nothing in it moves.
  const [failed, setFailed] = useState(false)
  const keep = useRef<HTMLButtonElement>(null)
  const deleting = step === "deleting"

  async function remove() {
    setStep("deleting")
    try {
      await onDelete()
      onClose()
    } catch {
      setStep("failed")
      setFailed(true)
      keep.current?.focus()
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !deleting) onClose()
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          setStep("asked")
          setFailed(false)
          onCloseAutoFocus(event)
        }}
      >
        <AlertDialogHeader>
          {/* Lines of 18 and 20, as drawn: the box is 172 high, on whole pixels. */}
          <AlertDialogTitle className="leading-4.5 wrap-anywhere">
            {failed ? "Could not delete document" : `Delete ${name}?`}
          </AlertDialogTitle>
          <AlertDialogDescription
            className={cn(
              "leading-5",
              failed && "wrap-anywhere text-vermilion-ink"
            )}
          >
            {failed ? (
              <>
                “{name}” is still in your library.
                <br />
                Try deleting it again?
              </>
            ) : (
              "The document and everything in it goes. This cannot be undone."
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            ref={keep}
            aria-disabled={deleting}
            className="sm:w-[73px] sm:px-0"
          >
            {failed ? "Cancel" : "Keep it"}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            busy={deleting}
            className="sm:w-17 sm:px-0"
            onClick={(event) => {
              event.preventDefault()
              void remove()
            }}
          >
            {failed ? "Retry" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
