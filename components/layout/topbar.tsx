"use client"

import { Logo } from "@/components/logo"
import { ActionButtons } from "@/features/topbar/components/action-buttons"

export function Topbar() {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-border/80 bg-topbar px-4 py-3 shadow-[0_1px_12px_rgb(0_0_0/0.14)]">
      <Logo className="text-[20px]" />

      <ActionButtons />
    </header>
  )
}
