"use client"

import {
  ArrowsClockwiseIcon,
  CloudCheckIcon,
  CloudSlashIcon,
  XIcon,
} from "@phosphor-icons/react"
import { Tabs } from "radix-ui"
import { useState } from "react"

import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { IconButton } from "@/components/ui/icon-button"
import { Kbd } from "@/components/ui/kbd"
import { WarningIcon } from "@/components/ui/warning-icon"
import type { Registry } from "@/features/commands/lib/registry"
import {
  type SettingsSync,
  useSettingsSync,
} from "@/features/commands/lib/settings-sync"
import type { PenSettingsStore } from "@/features/studio/lib/local-pen-settings"
import { cn } from "@/lib/utils"

import { SETTINGS_SECTIONS, type SettingsSection } from "../lib/sections"
import { PenSection } from "./pen-section"
import { CanvasSection, GeneralSection, ToolsSection } from "./sections"
import { ShortcutsSection } from "./shortcuts-section"

const SECTIONS = Object.entries(SETTINGS_SECTIONS) as [
  SettingsSection,
  string,
][]

/**
 * Every setting that belongs to the app and not to a painting, a section for
 * each kind. Each applies at once; the foot of the column says how those that
 * go with the account stand with it.
 */
export function SettingsDialog<Context>({
  section,
  onSectionChange,
  commands,
  pen,
}: {
  /** The section it is open at, or null for closed. */
  section: SettingsSection | null
  onSectionChange(section: SettingsSection | null): void
  /** The commands whose keys can be changed, with the keys they come with. */
  commands: Registry<Context>
  pen: PenSettingsStore
}) {
  // Kept as it closes, for the dialog to fade out with what it showed.
  const [shown, setShown] = useState<SettingsSection>(section ?? "general")
  if (section && section !== shown) setShown(section)

  return (
    <Dialog
      open={section !== null}
      onOpenChange={(open) => !open && onSectionChange(null)}
    >
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        // As drawn, the painting stays in full view: a switch thrown here
        // shows at its edge.
        overlayClassName="bg-transparent"
        className="block h-140 max-h-[calc(100dvh-2rem)] overflow-hidden p-0 sm:max-w-[min(45rem,calc(100%-2rem))]"
      >
        <Tabs.Root
          orientation="vertical"
          value={shown}
          onValueChange={(next) => onSectionChange(next as SettingsSection)}
          className="flex h-full max-sm:flex-col"
        >
          <div className="flex shrink-0 flex-col border-hairline bg-paper px-3 pt-5 pb-4 max-sm:border-b max-sm:pb-3 sm:w-50 sm:border-r">
            <DialogTitle className="px-2.5 pb-3 text-[15px] leading-[18px] font-medium">
              Settings
            </DialogTitle>
            <Tabs.List
              aria-label="Sections"
              className="mt-0.5 flex gap-0.5 max-sm:-m-1 max-sm:overflow-x-auto max-sm:p-1 sm:flex-col"
            >
              {SECTIONS.map(([id, name]) => (
                <Tabs.Trigger
                  key={id}
                  value={id}
                  className="flex h-8 shrink-0 items-center rounded-sm px-2.5 text-label whitespace-nowrap transition-colors duration-tooltip hover:bg-ink/6 active:bg-ink/10 data-active:bg-ink/6 data-active:font-medium"
                >
                  {name}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
            <SyncLine />
          </div>
          <Tabs.Content
            value={shown}
            tabIndex={-1}
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 pt-5 pr-5 pb-6 pl-7 outline-none"
          >
            <div className="flex shrink-0 items-center pb-1">
              <h2 className="flex-1 text-dialog-title">
                {SETTINGS_SECTIONS[shown]}
              </h2>
              <DialogClose asChild>
                <IconButton label="Close" shortcut={<Kbd>Esc</Kbd>}>
                  <XIcon className="size-5" />
                </IconButton>
              </DialogClose>
            </div>
            <SyncProblem />
            {shown === "shortcuts" ? (
              <ShortcutsSection defaults={commands} />
            ) : (
              <div className="scroll-rounded -mr-3 -ml-2 min-h-0 flex-1 overflow-y-auto pl-2 [--scroll-inset:0px]">
                <div className="max-w-[462px] max-sm:pr-3">
                  {shown === "general" && <GeneralSection />}
                  {shown === "tools" && <ToolsSection />}
                  {shown === "pen" && <PenSection pen={pen} />}
                  {shown === "canvas" && <CanvasSection />}
                </div>
              </div>
            )}
          </Tabs.Content>
        </Tabs.Root>
      </DialogContent>
    </Dialog>
  )
}

const SYNC: Record<
  Exclude<SettingsSync, "device">,
  { Icon: typeof CloudCheckIcon; says: string; failed?: true }
> = {
  loading: { Icon: ArrowsClockwiseIcon, says: "Getting your settings…" },
  saving: { Icon: ArrowsClockwiseIcon, says: "Saving to your account…" },
  synced: { Icon: CloudCheckIcon, says: "Synced to your account" },
  failed: { Icon: CloudSlashIcon, says: "Not synced", failed: true },
}

/** How the settings stand with the account, at the foot of the sections. */
function SyncLine() {
  const { sync } = useSettingsSync()
  const { Icon, says, failed } =
    sync === "device"
      ? { says: "On this device. Sign in to keep them everywhere." }
      : SYNC[sync]
  return (
    <p
      role="status"
      className={cn(
        "mt-auto flex items-center gap-1.5 px-2.5 pt-2 text-meta text-ink-2",
        // One line in the frames, and whole: it may use the column's padding.
        Icon && "-mr-2 whitespace-nowrap",
        failed && "text-vermilion-ink"
      )}
    >
      {Icon && (
        <Icon
          aria-hidden
          className={cn("size-4 shrink-0 text-ink", !failed && "opacity-70")}
        />
      )}
      {says}
    </p>
  )
}

/** Says that a change has not reached the account, and sends it again. */
function SyncProblem() {
  const { sync, tryAgain } = useSettingsSync()
  // It stays while it is tried again, so nothing under it moves for that.
  const [trying, setTrying] = useState(false)
  const [last, setLast] = useState(sync)
  if (sync !== last) {
    setLast(sync)
    if (sync !== "saving") setTrying(false)
  }
  if (sync !== "failed" && !trying) return null
  return (
    <Alert
      variant="destructive"
      className="my-2 flex shrink-0 items-center gap-2.5 py-2.5 pr-2.5 pl-3 has-[>svg]:gap-x-2.5"
    >
      <WarningIcon className="text-ink" />
      <p className="flex-1 leading-5">
        Your settings couldn’t reach your account. They work on this device and
        sync when the connection is back.
      </p>
      <Button
        size="sm"
        variant="outline"
        busy={trying}
        className="bg-paper-raised px-3 font-medium not-aria-disabled:hover:border-ink-3 not-aria-disabled:hover:bg-paper"
        onClick={() => {
          setTrying(true)
          tryAgain()
        }}
      >
        Try again
      </Button>
    </Alert>
  )
}
