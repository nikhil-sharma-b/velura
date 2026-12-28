"use client"

import { Authenticated, AuthLoading, Unauthenticated } from "convex/react"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"

import { Logo } from "@/components/logo"
import { Spinner } from "@/components/ui/spinner"
import { AnonymousMigration } from "@/features/library/components/anonymous-migration"
import { SignInForm } from "@/features/library/components/sign-in-form"
import { paintingToReturnTo } from "@/features/library/lib/sign-in-return"

export function SignInPanel() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <AuthLoading>
        <Spinner className="mx-auto" />
      </AuthLoading>
      <Unauthenticated>
        <div className="flex flex-col gap-2">
          <h1 className="text-page-title text-ink">
            Sign in to <Logo />
          </h1>
          <p className="text-sm text-muted-foreground">
            A code arrives by email. Nothing to remember, nothing to leak.
          </p>
        </div>
        <SignInForm />
      </Unauthenticated>
      <Authenticated>
        <Suspense fallback={<Spinner className="mx-auto" />}>
          <SignedIn />
        </Suspense>
      </Authenticated>
    </main>
  )
}

/**
 * A session, new or left from the last visit, leads to the library. From the
 * studio's Share link tab it leads back to the painting instead: that one is
 * moved to the account here, and opened as soon as it is there. If it cannot
 * be, the library tries again and says how that went.
 */
function SignedIn() {
  const router = useRouter()
  const painting = paintingToReturnTo(useSearchParams())
  const [next, setNext] = useState(painting ? undefined : "/library")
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
