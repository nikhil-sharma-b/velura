"use client"

import { CheckCircleIcon, InfoIcon } from "@phosphor-icons/react"
import { useEffect } from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

import { buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { WarningIcon } from "@/components/ui/warning-icon"
import { TOAST_STAY_MS, dismissErrors } from "@/lib/toast"
import { cn } from "@/lib/utils"

/** The first of them starts where the message does, past the icon. */
const TOAST_BUTTON = cn(
  buttonVariants({ variant: "outline" }),
  "z-1 [[data-content]+&]:ml-6.5"
)

/**
 * Where toasts appear: centred, 28px above the bottom edge. Say one with
 * `toast` from lib/toast.ts, which knows how long each kind stays.
 *
 * sonner's own styles are off. What is left of them, how a toast is placed and
 * moved, is not in a cascade layer, so a class that differs from it needs the
 * `!`.
 */
function Toaster(props: ToasterProps) {
  useEffect(() => {
    // A dialog or a tool in the middle of something is what Escape is for
    // first, so this waits until everything else has heard the key, and acts
    // only if nothing had a use for it.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setTimeout(() => {
        if (!event.defaultPrevented) dismissErrors()
      })
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <Sonner
      position="bottom-center"
      offset={28}
      mobileOffset={{ bottom: 28, left: 16, right: 16 }}
      duration={TOAST_STAY_MS}
      // Side by side in a column rather than in a pile: each is said once.
      expand
      gap={8}
      // Below 600px sonner sets the list 16px in and still as wide as the
      // window, which is not centred.
      className="max-[600px]:w-[calc(100%-2rem)]!"
      icons={{
        success: <CheckCircleIcon className="size-4 text-ink-2" />,
        info: <InfoIcon className="size-4 text-ink-2" />,
        warning: <WarningIcon />,
        error: <WarningIcon />,
        loading: <Spinner className="text-ink-2" />,
        close: <></>,
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: "Dismiss",
        classNames: {
          toast: cn(
            // As wide as what it says. With buttons it is one width, and they
            // go on a line of their own under the message.
            "group/toast pointer-events-auto right-auto! left-1/2! flex w-max! max-w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 flex-wrap items-start gap-x-2.5 gap-y-3 rounded-xl raised py-[11px] pr-4 pl-3.5 font-sans text-label has-data-button:w-[24.875rem]! has-data-button:py-[13px]",
            // It fades where it stands: no sliding in, out or along.
            "transition-opacity! duration-toast! ease-appear! data-[removed=true]:[--y:translateY(calc(var(--lift)*var(--offset)))]!",
            "focus-visible:shadow-dialog! focus-visible:outline-2! focus-visible:outline-offset-2! focus-visible:outline-focus-ring! focus-visible:outline-solid!"
          ),
          icon: "flex h-5 shrink-0 items-center",
          content:
            "min-w-0 flex-1 group-has-data-button/toast:basis-[calc(100%-1.625rem)]",
          title: "leading-5",
          description: "leading-5 text-ink-2",
          actionButton: TOAST_BUTTON,
          cancelButton: TOAST_BUTTON,
          // An error's, which lies over the whole of it: a click anywhere on
          // the toast takes it down, and the keyboard has a button to press.
          closeButton: "absolute inset-0 rounded-xl",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
