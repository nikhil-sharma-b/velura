"use client"

import { useAuthActions } from "@convex-dev/auth/react"
import {
  ArrowsClockwiseIcon,
  GearIcon,
  PlusIcon,
  SignOutIcon,
} from "@phosphor-icons/react"
import { useConvex, useConvexAuth, useQuery } from "convex/react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { type ReactNode, useEffect, useRef, useState } from "react"

import { Logo } from "@/components/logo"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { api } from "@/convex/_generated/api"
import type { Doc } from "@/convex/_generated/dataModel"
import { isStorageFull, STORAGE_FULL } from "@/convex/lib/storage"
import { PreferencesSync } from "@/features/commands/components/preferences-sync"
import { keybindPreference } from "@/features/commands/hooks/use-keybind-overrides"
import { AnonymousMigration } from "@/features/library/components/anonymous-migration"
import { DeleteDocumentDialog } from "@/features/library/components/delete-document-dialog"
import {
  CopyingCard,
  DocumentCard,
  LoadingCard,
  cardId,
} from "@/features/library/components/document-card"
import {
  EmptyIllustration,
  FailedIllustration,
} from "@/features/library/components/library-illustrations"
import { NewDocumentDialog } from "@/features/library/components/new-document-dialog"
import { StorageMeter } from "@/features/library/components/storage-meter"
import { copyShareLink } from "@/features/library/lib/copy-share-link"
import { isCopying, showCopy } from "@/features/library/lib/duplicating"
import { useDocuments } from "@/features/library/lib/use-documents"
import { useStorage } from "@/features/library/lib/use-storage"
import type { SettingsSection } from "@/features/settings/lib/sections"
import { rulerPreference } from "@/features/studio/lib/ruler-preference"
import { edgePreference } from "@/features/studio/lib/studio-edges"
import { APP_NAME } from "@/lib/constants"
import { lastInputWasPointer } from "@/lib/input-modality"
import { sendNow } from "@/lib/send-now"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"

const LibrarySettings = dynamic(
  () => import("@/features/library/components/library-settings"),
  { ssr: false }
)

/**
 * The artist's documents, as a grid of their pictures (app redesign code 35).
 * It keeps its shape from the first frame, before the account has answered.
 */
export function DocumentLibrary() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  if (!isLoading && !isAuthenticated) return <SignedOutNotice />
  return (
    <>
      {isAuthenticated && (
        <>
          <AnonymousMigration />
          <PreferencesSync />
        </>
      )}
      <Library signedIn={isAuthenticated} />
    </>
  )
}

function SignedOutNotice() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-page-title">Your {APP_NAME} library</h1>
      <p className="text-ink-2">Sign in to see the documents you have saved.</p>
      <Button asChild>
        <Link href="/signin">Sign in</Link>
      </Button>
    </main>
  )
}

function Library({ signedIn }: { signedIn: boolean }) {
  const [creating, setCreating] = useState(false)
  /** What the dialog was opened from, of the two that do. */
  const opener = useRef<HTMLElement>(null)
  const [tries, setTries] = useState(0)
  const storage = useStorage(signedIn)
  const full = typeof storage === "number" && isStorageFull(storage)

  function create(event: React.MouseEvent<HTMLElement>) {
    opener.current = event.currentTarget
    setCreating(true)
  }

  return (
    <main className="relative min-h-svh px-7 pt-16 pb-35 md:px-16 min-[90rem]:px-20">
      <Logo className="absolute top-7 text-dialog-title" />
      <header className="flex items-start justify-between gap-4">
        <h1 className="h-9.75 text-page-title leading-9.75">Documents</h1>
        <div className="mt-1 flex items-center gap-4">
          {/* There whether or not it has anything to say, so that the button
              stays the same one as it is turned off. */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={create}
                aria-disabled={full || undefined}
                className="w-36.25 justify-start pr-0 pl-[11px]"
              >
                <PlusIcon />
                New document
              </Button>
            </TooltipTrigger>
            {full && (
              // Under the button and past it, as drawn (12n).
              <TooltipContent side="bottom" align="end" alignOffset={-35}>
                {STORAGE_FULL}
              </TooltipContent>
            )}
          </Tooltip>
          <ProfileMenu />
        </div>
      </header>
      <Documents
        key={tries}
        signedIn={signedIn}
        storage={storage}
        full={full}
        again={tries > 0}
        onCreate={create}
        onTryAgain={() => setTries(tries + 1)}
      />
      <NewDocumentDialog
        open={creating}
        onOpenChange={setCreating}
        onCloseAutoFocus={() => {
          if (!lastInputWasPointer()) opener.current?.focus()
        }}
      />
    </main>
  )
}

/** The address's first letter, standing in for a picture none was given. */
function initial(viewer: { name: string | null; email: string | null }) {
  return (viewer.name ?? viewer.email ?? "?").trim().charAt(0).toUpperCase()
}

/**
 * Who is signed in, and what belongs to the account rather than a document:
 * its settings, which follow it to every device, and signing out.
 */
function ProfileMenu() {
  const viewer = useQuery(api.users.viewer)
  const { signOut } = useAuthActions()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState<SettingsSection | null>(null)
  // Loaded on first opening: it brings the studio's command list with it.
  const [settingsWanted, setSettingsWanted] = useState(false)

  // The same disc, with nobody to name on it yet.
  if (!viewer) return <span className="size-8 shrink-0 rounded-full bg-sage" />
  const shown = viewer.name ?? viewer.email ?? "Your account"
  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger
              aria-label={`Account: ${shown}`}
              className="shrink-0 rounded-full"
            >
              <Avatar className="after:hidden">
                {viewer.image && <AvatarImage src={viewer.image} alt="" />}
                <AvatarFallback
                  // Sage is the same in both themes, and so is the ink on it.
                  data-paper="light"
                  className="bg-sage text-label font-medium text-ink"
                >
                  {initial(viewer)}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          {!open && (
            <TooltipContent
              side="bottom"
              align="end"
              // As drawn, clear of the avatar's focus ring (12f, 13u).
              alignOffset={-6}
              sideOffset={12}
            >
              Account
            </TooltipContent>
          )}
        </Tooltip>
        <DropdownMenuContent align="end" className="min-w-56">
          <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
            {viewer.name && <span className="font-medium">{viewer.name}</span>}
            <span className="truncate text-muted-foreground">
              {viewer.email ?? "Signed in"}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              setSettingsWanted(true)
              setSettings("general")
            }}
          >
            <GearIcon />
            Settings…
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={async () => {
              // Everything the browser holds for this account — the JWT and the
              // refresh token — goes with the server session, so a shared
              // machine is left with nothing to reopen.
              await signOut()
              keybindPreference.forget()
              rulerPreference.forget()
              edgePreference.forget()
              router.replace("/signin")
            }}
          >
            <SignOutIcon />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {settingsWanted && (
        <LibrarySettings section={settings} onSectionChange={setSettings} />
      )}
    </>
  )
}

/** How many there are, and then them, or why there are none. */
function Documents({
  signedIn,
  storage,
  full,
  again,
  onCreate,
  onTryAgain,
}: {
  signedIn: boolean
  /** The bytes the account keeps, as `useStorage` answers. */
  storage: ReturnType<typeof useStorage>
  /** There is no room for another document. */
  full: boolean
  /** They could not be loaded before this. */
  again: boolean
  onCreate(event: React.MouseEvent<HTMLElement>): void
  onTryAgain(): void
}) {
  const convex = useConvex()
  const documents = useDocuments(signedIn)
  const [asking, setAsking] = useState(false)
  /** The document asked about, which its dialog names on its way out too. */
  const [doomed, setDoomed] = useState<Doc<"documents"> | null>(null)
  /** Where the keyboard goes on from once that one is gone. */
  const neighbour = useRef<string>(null)

  if (documents === "failed")
    return (
      <Notice
        illustration={<FailedIllustration />}
        title="Couldn't load your documents."
        body="Your work is safe. Check your connection and try again."
      >
        <Button
          variant="outline"
          className="pl-3"
          // The button that was pressed went as they loaded.
          autoFocus={again && !lastInputWasPointer()}
          onClick={onTryAgain}
        >
          <ArrowsClockwiseIcon />
          Try again
        </Button>
      </Notice>
    )

  return (
    <>
      <div role="status" className="mt-2.25 flex h-4 text-label text-ink-2">
        {documents ? (
          `${documents.length} ${documents.length === 1 ? "document" : "documents"}`
        ) : (
          <>
            <span className="sr-only">Loading your documents</span>
            <span className="mt-1 h-2.5 w-24 rounded-full bg-hairline/50" />
          </>
        )}
      </div>
      {documents?.length === 0 ? (
        <Notice
          illustration={<EmptyIllustration />}
          title="No documents yet"
          body="Create one and it appears here."
        >
          <Button id={CREATE_FIRST} variant="outline" onClick={onCreate}>
            New document
          </Button>
        </Notice>
      ) : (
        <DocumentGrid
          documents={documents}
          full={full}
          onDelete={(document) => {
            setDoomed(document)
            setAsking(true)
          }}
        />
      )}
      {storage !== "failed" && (
        <StorageMeter
          bytes={documents ? storage : undefined}
          className={cn(
            "left-7 max-w-[calc(100%-3.5rem)] md:left-16 min-[90rem]:left-20",
            // On the grid it stands on the fade at the foot of the page. With
            // none, a short window scrolls to it, below what the page says.
            documents?.length === 0
              ? "absolute top-[max(100svh-4rem,40rem)]"
              : "fixed bottom-12"
          )}
        />
      )}
      {doomed && (
        <DeleteDocumentDialog
          name={doomed.name}
          open={asking}
          onClose={() => setAsking(false)}
          onDelete={async () => {
            const at = documents?.findIndex(({ _id }) => _id === doomed._id)
            await sendNow(convex)(api.documents.remove, {
              documentId: doomed._id,
            })
            const next = at === undefined ? undefined : documents?.[at + 1]
            neighbour.current = (next ?? documents?.[at! - 1])?._id ?? null
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (lastInputWasPointer()) return
            const card =
              document.getElementById(cardId(doomed._id)) ??
              document.getElementById(cardId(neighbour.current ?? "")) ??
              document.getElementById(CREATE_FIRST)
            card?.focus()
          }}
        />
      )}
    </>
  )
}

const CREATE_FIRST = "create-first-document"

/** The page with no grid on it: what it says, and the one thing to do. */
function Notice({
  illustration,
  title,
  body,
  children,
}: {
  illustration: ReactNode
  title: string
  body: string
  children: ReactNode
}) {
  return (
    // From the top of the page, whatever stands above it there.
    <div className="absolute inset-x-0 top-[250px] flex flex-col items-center px-7 pb-7 text-center">
      {illustration}
      <h2 className="mt-7 text-body leading-4.5 font-medium">{title}</h2>
      <p className="mt-2 mb-6 text-label leading-4 text-ink-2">{body}</p>
      {children}
    </div>
  )
}

function DocumentGrid({
  documents,
  full,
  onDelete,
}: {
  /** Undefined until they are known. */
  documents: Doc<"documents">[] | undefined
  /** There is no room for another. */
  full: boolean
  /** Asks first. */
  onDelete(document: Doc<"documents">): void
}) {
  const convex = useConvex()
  const router = useRouter()
  const now = useNow()

  async function duplicate({ _id, name }: Doc<"documents">) {
    // ⌘D on the card, which has nowhere of its own to say why not.
    if (full) return void toast.error(STORAGE_FULL)
    try {
      await sendNow(convex)(
        api.documents.duplicate,
        { documentId: _id },
        { optimisticUpdate: showCopy }
      )
    } catch {
      toast.error(`Could not duplicate ${name}.`)
    }
  }

  async function share({ _id, name }: Doc<"documents">) {
    try {
      await copyShareLink(
        sendNow(convex)(api.shareLinks.create, { documentId: _id }).then(
          ({ token }) => token
        )
      )
      toast.success("Share link copied")
    } catch {
      toast.error(`Could not copy a link to ${name}.`)
    }
  }

  return (
    <>
      <ul className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {documents
          ? documents.map((document) =>
              isCopying(document) ? (
                <CopyingCard key={document._id} document={document} />
              ) : (
                <DocumentCard
                  key={document._id}
                  document={document}
                  now={now}
                  full={full}
                  actions={{
                    open: () => router.push(`/d/${document._id}`),
                    rename: (name) =>
                      sendNow(convex)(api.documents.rename, {
                        documentId: document._id,
                        name,
                      }),
                    duplicate: () => void duplicate(document),
                    copyShareLink: () => void share(document),
                    remove: () => onDelete(document),
                  }}
                />
              )
            )
          : Array.from({ length: 8 }, (_, index) => (
              <LoadingCard key={index} />
            ))}
      </ul>
      {/* The page fades out at its foot, under what stands there (12d). */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-35 bg-linear-to-b/srgb from-paper/0 to-paper to-40%" />
    </>
  )
}

/** The time, for "2 hours ago" to stay true while the page is open. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}
