"use client"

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

import type { PaletteRecord } from "../lib/palette-store"

/** Asks before a palette is deleted: there is no undo for it. */
export function DeletePaletteDialog({
  palette,
  open,
  onOpenChange,
  onConfirm,
  onCloseAutoFocus,
}: {
  /** The one asked about, which it goes on naming as it fades. */
  palette: PaletteRecord | null
  open: boolean
  onOpenChange(open: boolean): void
  onConfirm(palette: PaletteRecord): void
  onCloseAutoFocus(event: Event): void
}) {
  if (!palette) return null
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {palette.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {goesWithIt(palette.colors.length)}This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => onConfirm(palette)}
          >
            Delete palette
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function goesWithIt(colors: number) {
  if (colors === 0) return ""
  return colors === 1
    ? "Its colour goes with it. "
    : `Its ${colors} colours go with it. `
}
