"use client"

import { ArrowsClockwiseIcon, CheckIcon } from "@phosphor-icons/react"
import { ConvexError } from "convex/values"
import { type ReactNode, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { signInFrom } from "@/features/library/lib/sign-in-return"
import { lastInputWasPointer } from "@/lib/input-modality"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"

import { type ShareLink, sharedLabel } from "../lib/share-link"

/** How long Copy says that it has. */
const COPIED_MS = 2000

/**
 * How far ending the link has got: it is asked about in place first. The card
 * keeps this, as the question has the first Escape.
 */
export type Revoking = "no" | "asked" | "sending" | "failed"

/** What the account said, where it was a reason and not a fault. */
const refusal = (error: unknown) =>
  error instanceof ConvexError && typeof error.data === "string"
    ? error.data
    : "The link could not be created."

/** The painting's unlisted link: making it, copying it and ending it. */
export function ShareLinkTab({
  documentId,
  painting,
  share,
  online,
  revoking,
  onRevoking,
}: {
  /** What the painting is kept under, to come back to from signing in. */
  documentId?: string
  painting: string
  /** Without one, there is no account to keep a link on. */
  share?: ShareLink
  online: boolean
  revoking: Revoking
  onRevoking(step: Revoking): void
}) {
  const link = share?.current
  const [now] = useState(() => Date.now())
  const [creating, setCreating] = useState(false)
  /** Why the link was not made, or not copied. */
  const [fault, setFault] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])
  const button = useRef<HTMLButtonElement>(null)
  const revokeButton = useRef<HTMLButtonElement>(null)
  /** Whether the tab is there still, for what ends after it was left. */
  const here = useRef(false)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
    }
  }, [])

  const asking = !!link && revoking !== "no"
  const wasAsking = useRef(false)
  useEffect(() => {
    // The question's buttons have gone, and the keyboard was on one of them.
    if (wasAsking.current && !asking && !lastInputWasPointer())
      (link ? revokeButton : button).current?.focus()
    wasAsking.current = asking
  }, [asking, link])

  async function create() {
    if (!share) return
    setFault(null)
    setCreating(true)
    try {
      await share.create()
    } catch (error) {
      setFault(refusal(error))
      if (!here.current) toast.error(refusal(error), { id: "share-link" })
    } finally {
      setCreating(false)
    }
  }

  async function copy(url: string) {
    setFault(null)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setFault("The link could not be copied.")
    }
  }

  async function revoke() {
    if (!share) return
    onRevoking("sending")
    try {
      await share.revoke()
      onRevoking("no")
    } catch {
      onRevoking("failed")
      if (!here.current)
        toast.error("Not revoked. The link still works.", { id: "share-link" })
    }
  }

  const url = link ? `${window.location.origin}/s/${link.token}` : null
  /** What is wrong and what to do about it, for what can't be pressed. */
  const why = !share
    ? (["Signed out", "sign in to share"] as const)
    : !online
      ? ([
          "You’re offline",
          `connect to ${link ? "revoke the" : "create a"} link`,
        ] as const)
      : null
  // Without an account at hand, that comes before whatever failed last.
  const problem = why ? null : fault
  const reason = why && (
    <>
      {why[0]}
      <span className="in-data-[slot=tooltip-content]:text-ink-3">
        {why[1]}
      </span>
    </>
  )

  return (
    <div className="flex flex-col gap-3">
      <p className="text-label leading-5 wrap-anywhere text-ink-2">
        Make an unlisted link to {painting}. Anyone with it sees the latest
        synced picture, never your layers, and can’t change anything.
      </p>
      <div className="flex gap-2">
        <LinkField url={url} creating={creating} />
        {/* One button all along, so the focus stays on it as the link comes. */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              ref={button}
              variant={url ? "outline" : "default"}
              aria-disabled={!url && (!!why || link === undefined || creating)}
              aria-busy={creating || undefined}
              onClick={() => void (url ? copy(url) : create())}
              className={url ? "font-medium" : "px-[13px]"}
            >
              {url ? (
                copied ? (
                  // Drawn, as the web's cut of Inter has no tick.
                  <span className="flex items-center gap-1">
                    Copied
                    <CheckIcon aria-hidden weight="bold" className="size-3" />
                  </span>
                ) : (
                  "Copy"
                )
              ) : creating ? (
                // The words that were there keep its width.
                <span className="grid justify-items-center *:[grid-area:1/1]">
                  <span className="invisible">Create link</span>
                  <span>Creating…</span>
                </span>
              ) : problem ? (
                "Try again"
              ) : (
                "Create link"
              )}
            </Button>
          </TooltipTrigger>
          {!url && reason && (
            <TooltipContent side="left">{reason}</TooltipContent>
          )}
        </Tooltip>
      </div>
      <div className="flex min-h-10.25 items-center gap-2 border-t border-hairline pt-3 text-meta leading-[15px]">
        {asking ? (
          <RevokeQuestion
            step={revoking}
            onKeep={() => onRevoking("no")}
            onRevoke={() => void revoke()}
          />
        ) : (
          <>
            <Status problem={problem}>
              {!share
                ? "Signed out. Links belong to your account."
                : !online
                  ? "Offline. Links need a connection."
                  : link
                    ? sharedLabel(link.createdAt, now)
                    : link === null && "Not shared"}
            </Status>
            {share ? (
              <Button
                ref={revokeButton}
                variant="ghost"
                size="sm"
                disabled={!link || !online}
                reason={link && reason}
                onClick={() => onRevoking("asked")}
                className="px-[7px] font-medium text-vermilion-ink not-aria-disabled:hover:text-vermilion-ink"
              >
                Revoke link
              </Button>
            ) : (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="px-[7px] font-medium text-ink"
              >
                {/* A full navigation, as from the documents button: where the
                    painting is only in memory, the browser asks first. */}
                <a href={signInFrom(documentId)}>Sign in</a>
              </Button>
            )}
          </>
        )}
      </div>
      <p role="status" className="sr-only">
        {creating && "Creating link…"}
        {copied && "Copied"}
      </p>
    </div>
  )
}

/** Where the link is, or will be. It says less than it holds: no https. */
function LinkField({
  url,
  creating,
}: {
  url: string | null
  creating: boolean
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <Input
        aria-label="Share link"
        readOnly
        disabled={!url}
        value={url?.replace(/^https?:\/\//, "") ?? ""}
        placeholder={creating ? "Creating link…" : "No link yet"}
        onFocus={(event) => event.currentTarget.select()}
        // Copied by hand and whole, it is a link all the same.
        onCopy={(event) => {
          const { selectionStart, selectionEnd, value } = event.currentTarget
          if (!url || selectionStart !== 0 || selectionEnd !== value.length)
            return
          event.clipboardData.setData("text/plain", url)
          event.preventDefault()
        }}
        className={cn(
          "peer text-ellipsis",
          url ? "bg-paper-raised" : "bg-ink/4",
          creating && !url && "pl-[34px]"
        )}
      />
      {creating && !url && (
        <ArrowsClockwiseIcon
          aria-hidden
          className="absolute top-2 left-[11px] size-4 peer-disabled:text-ink-3 motion-safe:animate-spin"
        />
      )}
    </div>
  )
}

/** The line at the foot, whatever it has to say. */
function Status({
  problem,
  children,
}: {
  problem?: string | null
  children?: ReactNode
}) {
  return (
    <p
      role={problem ? "alert" : undefined}
      className={cn(
        "min-w-0 flex-1 tabular-nums",
        problem ? "text-vermilion-ink" : "text-ink-2"
      )}
    >
      {problem ?? children}
    </p>
  )
}

/** Asked where Revoke link was pressed, with the answer that ends it first. */
function RevokeQuestion({
  step,
  onKeep,
  onRevoke,
}: {
  step: Revoking
  onKeep(): void
  onRevoke(): void
}) {
  const sending = step === "sending"
  return (
    <>
      {step === "failed" ? (
        <Status problem="Not revoked. The link still works." />
      ) : (
        <p className="min-w-0 flex-1">
          The link stops working for everyone who has it.
        </p>
      )}
      <Button
        variant="ghost"
        size="sm"
        aria-disabled={sending}
        onClick={onKeep}
        className="px-[9px] font-medium"
      >
        Keep
      </Button>
      <Button
        autoFocus
        variant="destructive"
        size="sm"
        busy={sending && "Revoking…"}
        onClick={onRevoke}
        className="px-[11px]"
      >
        {step === "failed" ? "Try again" : "Revoke"}
      </Button>
    </>
  )
}
