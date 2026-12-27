"use client"

import { CheckCircleIcon, XIcon } from "@phosphor-icons/react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { IconButton } from "@/components/ui/icon-button"
import { Kbd } from "@/components/ui/kbd"
import { Spinner } from "@/components/ui/spinner"
import { WarningIcon } from "@/components/ui/warning-icon"
import { cn } from "@/lib/utils"

import type { ImportReport as Report } from "../lib/import-report"

/** The card at the foot of the library's sets, about the import under way. */
function Card({
  role,
  icon,
  title,
  onDismiss,
  children,
}: {
  /** How it is read out as it comes up, its title and all. */
  role: "alert" | "status"
  icon: ReactNode
  title: string
  onDismiss?: () => void
  children: ReactNode
}) {
  return (
    <section
      aria-label="Import report"
      className="flex max-h-75.5 min-h-0 shrink-0 flex-col rounded-lg border border-hairline bg-paper-raised py-3 text-label leading-5"
    >
      <div role={role} className="flex min-h-0 flex-col">
        <div className="flex shrink-0 gap-2 px-3">
          <span className="flex h-5 items-center">{icon}</span>
          <h3 className="min-w-0 flex-1 font-medium break-words">{title}</h3>
          {onDismiss && (
            <IconButton
              label="Dismiss"
              shortcut={<Kbd>Esc</Kbd>}
              size="icon-xs"
              className="size-5"
              onClick={onDismiss}
            >
              <XIcon />
            </IconButton>
          )}
        </div>
        {children}
      </div>
    </section>
  )
}

export function ImportProgress({ files }: { files: readonly string[] }) {
  return (
    <Card
      role="status"
      icon={<Spinner aria-hidden />}
      title={
        files.length === 1
          ? "Importing 1 file…"
          : `Importing ${files.length} files…`
      }
    >
      <p className="mt-2.5 line-clamp-4 px-3 text-meta leading-4.5 break-words text-ink-2">
        {files.join(", ")}
      </p>
      <p className="mt-2.5 px-3 text-ink-2">New brushes go into Imported.</p>
    </Card>
  )
}

export function ImportReport({
  report,
  onDismiss,
  onRetry,
}: {
  report: Report
  onDismiss(): void
  /** Asks for other files than the ones that did not come in. */
  onRetry(): void
}) {
  // Under headings there is more to fit, and the headings part it.
  const gap = report.sections.some(({ heading }) => heading)
    ? "mt-1.5"
    : "mt-2.5"
  return (
    <Card
      role={report.failed ? "alert" : "status"}
      icon={
        report.failed ? (
          <WarningIcon />
        ) : (
          <CheckCircleIcon className="size-4 text-ink-2" />
        )
      }
      title={report.title}
      onDismiss={onDismiss}
    >
      {(report.reason || report.sections.length > 0) && (
        <div className="scroll-rounded min-h-0 overflow-y-auto px-3">
          {report.reason && <p className={gap}>{report.reason}</p>}
          {report.advice && (
            <p className={cn(gap, "text-ink-2")}>{report.advice}</p>
          )}
          {report.sections.map(({ heading, failed, items }) => (
            <div key={heading}>
              {heading && (
                <h4
                  className={cn(
                    gap,
                    "text-meta leading-4.5 font-medium",
                    failed ? "text-vermilion-ink" : "text-ink-2"
                  )}
                >
                  {heading}
                </h4>
              )}
              <ul>
                {items.map(({ name, lines }, at) => (
                  <li key={at} className={cn(gap, "break-words")}>
                    <p className="font-medium">{name}</p>
                    {lines.map((line) => (
                      <p
                        key={line}
                        className="mt-0.5 text-meta leading-4.5 text-ink-2"
                      >
                        {line}
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {report.failed && (
        <Button
          variant="outline"
          className={cn(gap, "mx-3 shrink-0 self-start px-3 font-medium")}
          onClick={onRetry}
        >
          Choose other files…
        </Button>
      )}
    </Card>
  )
}
