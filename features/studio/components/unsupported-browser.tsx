"use client"

import { CheckCircleIcon, CopyIcon } from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { toast } from "@/lib/toast"

import { UnsupportedIllustration } from "./unsupported-illustration"

/** How long the button says the link is copied. */
const COPIED_MS = 2000

/**
 * The page for a browser that can't paint, without WebGPU or a graphics
 * adapter (app redesign 15): what is missing, where it works, and the link to
 * take there.
 */
export function UnsupportedBrowser() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
    } catch {
      toast.error("Couldn't copy the link. Copy it from the address bar.")
    }
  }

  return (
    <div className="absolute inset-0 overflow-y-auto bg-paper">
      <Logo className="absolute top-16 left-8 text-[1.25rem] leading-6 md:left-20" />
      <div className="absolute inset-x-0 top-[max(8.5rem,calc(50%-230px))] flex flex-col items-center px-7 pb-7 text-center">
        <UnsupportedIllustration />
        <h1 className="mt-7 text-body leading-4.5 font-medium">
          This browser can&apos;t run Velura&apos;s brushes.
        </h1>
        <div className="mt-2 flex max-w-150 flex-col gap-2 text-label leading-4 text-ink-2">
          <p>
            Velura paints on the graphics card through WebGPU, and this browser
            doesn&apos;t have it.
          </p>
          <p>
            It works in Chrome or Edge 113 and later, Safari 26 and later, and
            Firefox 141 and later.
          </p>
          <p>
            Copy the link and open it in one of those to pick up where you left
            off.
          </p>
        </div>
        <Button
          variant="outline"
          className="mt-8 w-[123px] pl-3"
          onClick={() => void copy()}
        >
          {copied ? <CheckCircleIcon className="text-ink-2" /> : <CopyIcon />}
          <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
        </Button>
      </div>
    </div>
  )
}
