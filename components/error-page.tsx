"use client"

import { ArrowRightIcon } from "@phosphor-icons/react"
import Link from "next/link"
import type { ReactNode } from "react"

import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { APP_NAME } from "@/lib/constants"

/**
 * A page with nothing to show but what happened (app redesign 16): the logo,
 * a picture, what happened, what it means and what to do, the last four one
 * stack whose middle is 32 above the page's.
 */
export function ErrorPage({
  picture,
  title,
  body,
  detail,
  children,
}: {
  picture: ReactNode
  title: string
  body: string
  /** A second line under the body. */
  detail?: ReactNode
  /** The buttons. */
  children: ReactNode
}) {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center bg-paper px-4 pt-24 pb-40 text-center text-ink">
      <Logo className="absolute top-6 left-4 text-[1.25rem] leading-6 md:top-16 md:left-20" />
      {picture}
      <h1 className="mt-7 text-body leading-4.5 font-medium">{title}</h1>
      <p className="mt-2 max-w-150 text-label leading-4 text-ink-2 max-md:mt-1 max-md:leading-6">
        {body}
      </p>
      {detail}
      <div className="mt-8 flex justify-center gap-2 max-md:mt-9">
        {children}
      </div>
    </main>
  )
}

/** The way out: the library for someone signed in, else a fresh canvas. */
export function OpenVelura() {
  return (
    <Button asChild variant="outline" className="pr-3">
      <Link href="/">
        Open {APP_NAME}
        <ArrowRightIcon />
      </Link>
    </Button>
  )
}
