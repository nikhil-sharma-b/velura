"use client"

import { Authenticated, AuthLoading, Unauthenticated } from "convex/react"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"

import { Spinner } from "@/components/ui/spinner"
import { AnonymousMigration } from "@/features/library/components/anonymous-migration"
import { SignInForm } from "@/features/library/components/sign-in-form"
import {
  documentToOpen,
  paintingToReturnTo,
} from "@/features/library/lib/sign-in-return"

export function SignInPanel() {
  return (
    <main className="flex min-h-svh flex-col items-center px-6 pb-6">
      <AuthLoading>
        <Spinner className="my-auto" />
      </AuthLoading>
      <Unauthenticated>
        <SignInForm />
      </Unauthenticated>
      <Authenticated>
        <div className="my-auto">
          <Suspense fallback={<Spinner className="mx-auto" />}>
            <SignedIn />
          </Suspense>
        </div>
      </Authenticated>
    </main>
  )
}

/**
 * A session, new or left from the last visit, leads to the library. From a
 * document that was not this account's it leads back to that document. From the
 * studio's Share link tab it leads back to the painting: that one is moved to
 * the account here, and opened as soon as it is there. If it cannot be, the
 * library tries again and says how that went.
 */
function SignedIn() {
  const router = useRouter()
  const search = useSearchParams()
  const painting = paintingToReturnTo(search)
  const toOpen = documentToOpen(search)
  const [next, setNext] = useState(
    painting ? undefined : toOpen ? `/d/${toOpen}` : "/library"
  )
  useEffect(() => {
    if (next) router.replace(next)
  }, [next, router])
  return (
    <div className="flex flex-col items-center gap-3">
      <Spinner />
      {painting && (
        <>
          <p className="text-meta text-ink-2">Moving from this device…</p>
          <AnonymousMigration
            first={painting}
            onFirst={(id) => setNext(id ? `/d/${id}` : "/library")}
          />
        </>
      )}
    </div>
  )
}
