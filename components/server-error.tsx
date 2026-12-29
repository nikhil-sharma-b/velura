"use client"

import { ArrowRightIcon, ArrowsClockwiseIcon } from "@phosphor-icons/react"
import { useEffect, useTransition } from "react"

import { ServerErrorIllustration } from "@/components/error-illustrations"
import { ErrorPage } from "@/components/error-page"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { APP_NAME } from "@/lib/constants"

/**
 * Whether Try again has been pressed since the app last showed. It is kept
 * outside the page: a retry that fails can put a new page up, and `retry`
 * returns nothing to say how it went.
 */
let retried = false

/** Stands in the root layout: an app that shows has nothing left to retry. */
export function AppShown() {
  useEffect(() => {
    // A turn later, so an app that throws as it starts is not one that showed.
    const shown = setTimeout(() => (retried = false))
    return () => clearTimeout(shown)
  }, [])
  return null
}

/**
 * The page for one that failed to render (app redesign 16, 16e–j): Try again in
 * place, and Reload page once that did not work. It says nothing of the error.
 */
export function ServerError({ retry }: { retry(): void }) {
  const [trying, startTrying] = useTransition()
  const stillFailing = retried && !trying
  return (
    <ErrorPage
      picture={<ServerErrorIllustration />}
      title={
        stillFailing
          ? "Still not working."
          : "Something went wrong on our side."
      }
      body={
        stillFailing
          ? "Your paintings are safe. Reload the page, or come back in a few minutes."
          : "Your paintings are safe. Try again in a moment."
      }
    >
      {/* One button throughout, so the keyboard stays on it and the change of
          words moves nothing. */}
      <Button
        variant="outline"
        // Held back only while it is at work, which is drawn in ink-2.
        className="w-32 pl-3 aria-disabled:text-ink-2"
        aria-disabled={trying || undefined}
        aria-busy={trying || undefined}
        onClick={() => {
          if (stillFailing) return window.location.reload()
          retried = true
          startTrying(() => retry())
        }}
      >
        {trying ? <Spinner aria-hidden arc /> : <ArrowsClockwiseIcon />}
        {trying ? "Trying…" : stillFailing ? "Reload page" : "Try again"}
      </Button>
      <Button
        asChild
        variant="ghost"
        className="px-[11px] focus-visible:text-ink"
      >
        {/* A whole load: what is here has already failed once. */}
        {/* oxlint-disable-next-line next/no-html-link-for-pages */}
        <a href="/">
          Open {APP_NAME}
          <ArrowRightIcon />
        </a>
      </Button>
    </ErrorPage>
  )
}
