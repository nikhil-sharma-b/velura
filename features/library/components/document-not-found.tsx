"use client"

import { useAuthActions } from "@convex-dev/auth/react"
import { useQuery } from "convex/react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { DocumentMissingIllustration } from "@/components/error-illustrations"
import { ErrorPage } from "@/components/error-page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/convex/_generated/api"
import { forgetAccountHere } from "@/features/library/lib/forget-account"
import { signInToOpen } from "@/features/library/lib/sign-in-return"
import { useHeld } from "@/features/library/lib/use-held"

/**
 * A document that is deleted or someone else's (app redesign 16, 16m–q): both
 * read the same, so a stranger learns nothing. It names who is signed in, for
 * someone with two accounts.
 */
export function DocumentNotFound({ documentId }: { documentId: string }) {
  const { signOut } = useAuthActions()
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)
  // The address stays where it is while the session it names is ended.
  const email = useHeld(useQuery(api.users.viewer)?.email, leaving)

  async function switchAccount() {
    if (leaving) return
    setLeaving(true)
    router.prefetch("/signin")
    await signOut()
    forgetAccountHere()
    router.replace(signInToOpen(documentId))
  }

  return (
    <ErrorPage
      picture={<DocumentMissingIllustration />}
      title="This document isn't here."
      body="It may have been deleted, or it belongs to another account."
      detail={
        <div className="mt-2 flex min-h-4 items-center justify-center text-label leading-4 text-ink-2 max-md:mt-0 max-md:min-h-6 max-md:leading-6">
          {email ? (
            <p className="wrap-anywhere">You&apos;re signed in as {email}.</p>
          ) : (
            <Skeleton
              data-testid="address-loading"
              className="h-2.5 w-45 rounded-full"
            />
          )}
        </div>
      }
    >
      <Button asChild variant="outline">
        <Link href="/library">Back to library</Link>
      </Button>
      <Button
        variant="ghost"
        className="px-[11px] focus-visible:text-ink"
        onClick={() => void switchAccount()}
      >
        Use a different account
      </Button>
    </ErrorPage>
  )
}
