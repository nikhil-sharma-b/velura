"use client"

import type { Ref } from "react"

import { Spinner } from "@/components/ui/spinner"

import { IconButton } from "./icon-button"

/**
 * The spinner in the sync slot while the painting loads (app redesign 15),
 * with how far it has got in its tooltip. It does nothing when pressed.
 */
export function LoadingSlot({
  says,
  ref,
}: {
  says: string
  ref?: Ref<HTMLButtonElement>
}) {
  return (
    <IconButton
      ref={ref}
      label={says}
      side="bottom"
      size="icon-lg"
      aria-disabled
      className="aria-disabled:text-ink-2"
      tip={{ sideOffset: 2, collisionPadding: 16 }}
    >
      <Spinner aria-hidden arc className="size-4!" />
    </IconButton>
  )
}
