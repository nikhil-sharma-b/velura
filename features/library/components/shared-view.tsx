"use client"

import { ArrowRightIcon, ArrowsClockwiseIcon } from "@phosphor-icons/react"
import Link from "next/link"
import { useCallback, useState } from "react"

import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { APP_NAME } from "@/lib/constants"
import { cn } from "@/lib/utils"

import { FailedIllustration } from "./library-illustrations"

/**
 * A shared painting, hung on plain paper with its wall label (14a to 14p on
 * "Share — view"). The logo, the stage and the label each have their own place,
 * so no state and no shape of painting moves anything.
 *
 * The label stands beside the painting, its bottom level with the stage's, and
 * under it where the screen is too narrow for both.
 */
export function SharedView({
  name,
  width,
  height,
  src,
}: {
  name: string
  /** The painting's own size, which the preview at `src` has the shape of. */
  width: number
  height: number
  src: string
}) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<
    "loading" | "loaded" | "failed" | "trying"
  >("loading")
  const loading = state === "loading"
  const failed = state === "failed" || state === "trying"

  // The server's picture can land, or fail, before React is there to hear it.
  const settled = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete) setState(image.naturalWidth ? "loaded" : "failed")
  }, [])

  return (
    <main className="relative h-svh min-h-166 bg-paper text-ink lg:min-h-137">
      <div className="absolute top-6 left-4 text-[1.25rem] leading-6 lg:top-16 lg:left-20">
        <Logo />
      </div>

      <div className="[container-type:size] absolute top-18 right-4 bottom-63 left-4 flex items-end justify-center lg:top-32 lg:right-120 lg:bottom-20 lg:left-20 lg:justify-start">
        {/* Never past its own pixels, and never cropped. It is here while the
            error is, unseen, for Try again to load. */}
        <div
          data-testid="shared-painting"
          className={cn(
            "relative shrink-0 rounded-xs",
            loading && "bg-hairline dark:bg-[#262420]",
            state === "loaded" &&
              "after:absolute after:inset-0 after:rounded-xs after:border after:border-hairline",
            failed && "invisible absolute"
          )}
          style={{
            width: `min(100cqw, ${(100 * width) / height}cqh, ${width}px)`,
            aspectRatio: `${width} / ${height}`,
          }}
        >
          {/* oxlint-disable-next-line next/no-img-element */}
          <img
            key={attempt}
            ref={settled}
            src={attempt ? `${src}&attempt=${attempt}` : src}
            alt={name}
            onLoad={() => setState("loaded")}
            onError={() => setState("failed")}
            className={cn(
              "size-full rounded-xs object-contain",
              state !== "loaded" && "opacity-0"
            )}
          />
        </div>

        {failed && (
          // As far down the stage as drawn, or higher where it is short.
          <div className="absolute inset-x-0 top-[max(0px,min(2.375rem,100%-21.75rem))] flex flex-col items-center text-center lg:top-[max(0px,min(8.375rem,100%-21.25rem))]">
            <FailedIllustration className="h-auto max-w-full" />
            <h2 className="mt-7 text-body leading-4.5 font-medium">
              Couldn&apos;t load this painting.
            </h2>
            <p className="mt-2 text-label leading-4 text-ink-2">
              Check your connection and try again.
            </p>
            <Button
              variant="outline"
              // Held back only while it is at work, which is drawn in ink-2.
              className="mt-6 pl-3 aria-disabled:text-ink-2"
              busy={state === "trying" && "Trying…"}
              onClick={() => {
                setAttempt((last) => last + 1)
                setState("trying")
              }}
            >
              <ArrowsClockwiseIcon />
              Try again
            </Button>
          </div>
        )}
      </div>

      <div className="absolute inset-x-4 bottom-19 lg:right-20 lg:bottom-20 lg:left-auto lg:w-88">
        <div aria-hidden className="h-0.5 w-6 bg-vermilion" />
        {/* One line on a phone, where the label has no room to grow into. */}
        <h1
          className={cn(
            "mt-4 mb-3 line-clamp-1 text-[1.25rem] leading-6 font-medium wrap-break-word lg:line-clamp-2 lg:text-[2rem] lg:leading-9.75",
            loading && "sr-only"
          )}
        >
          {name}
        </h1>
        {loading ? (
          <div aria-hidden>
            <Skeleton className="mt-4 mb-3.5 h-3.5 w-35 rounded-full lg:mb-4 lg:h-5 lg:w-50" />
            <div className="flex h-4 items-center">
              <Skeleton className="h-2.5 w-35 rounded-full" />
            </div>
            <div className="mt-1 flex h-4 items-center">
              <Skeleton className="h-2.5 w-45 rounded-full" />
            </div>
          </div>
        ) : (
          <div className="text-label leading-4 text-ink-2">
            <p>Shared from {APP_NAME}</p>
            <p className="mt-1 tabular-nums">
              {width} × {height} · view only
            </p>
          </div>
        )}
        <div className="mt-5 h-px bg-hairline" />
        <Button
          asChild
          variant="ghost"
          className="mt-3.75 -ml-3 flex w-fit px-2.75"
        >
          <Link href="/">
            Open {APP_NAME}
            <ArrowRightIcon />
          </Link>
        </Button>
      </div>
    </main>
  )
}
