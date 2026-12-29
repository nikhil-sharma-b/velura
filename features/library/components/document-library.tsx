"use client"

import { useAuthActions } from "@convex-dev/auth/react"
import {
  ArrowsClockwiseIcon,
  PlusIcon,
  SignOutIcon,
} from "@phosphor-icons/react"
import { useConvex, useConvexAuth, useQuery } from "convex/react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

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
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { api } from "@/convex/_generated/api"
import type { Doc } from "@/convex/_generated/dataModel"
import { isStorageFull, STORAGE_FULL } from "@/convex/lib/storage"
import { sharedPictureSize } from "@/engine/store/preview"
import { PreferencesSync } from "@/features/commands/components/preferences-sync"
import { useKeybindOverrides } from "@/features/commands/hooks/use-keybind-overrides"
import { chordFromEvent, normaliseChord } from "@/features/commands/lib/chord"
import { AnonymousMigration } from "@/features/library/components/anonymous-migration"
import { DeleteDocumentDialog } from "@/features/library/components/delete-document-dialog"
import {
  CarriedCard,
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
import {
  type CarriedDrawing,
  carriedDrawings,
  noCarriedDrawings,
  subscribeCarried,
} from "@/features/library/lib/carrying"
import { createConvexRemoteIndex } from "@/features/library/lib/convex-remote-index"
import { copyShareLink } from "@/features/library/lib/copy-share-link"
import { isCopying, showCopy } from "@/features/library/lib/duplicating"
import { forgetAccountHere } from "@/features/library/lib/forget-account"
import { sendSharedPicture } from "@/features/library/lib/render-drawing"
import { noteSignedOut } from "@/features/library/lib/signed-out"
import { useDocuments } from "@/features/library/lib/use-documents"
import { useHeld } from "@/features/library/lib/use-held"
import { useStorage } from "@/features/library/lib/use-storage"
import type { SettingsSection } from "@/features/settings/lib/sections"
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
  // Signing out: the page stays as it is until the sign-in page takes over
  // (13v), though the account stops answering on the way.
  const [leaving, setLeaving] = useState(false)
  if (!isLoading && !isAuthenticated && !leaving) return <SignedOutNotice />
  return (
    <>
      {isAuthenticated && (
        <>
          <AnonymousMigration />
          <PreferencesSync />
        </>
      )}
      <Library
        signedIn={isAuthenticated || leaving}
        leaving={leaving}
        onLeave={() => setLeaving(true)}
      />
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

function Library({
  signedIn,
  leaving,
  onLeave,
}: {
  signedIn: boolean
  leaving: boolean
  onLeave(): void
}) {
  const [creating, setCreating] = useState(false)
  /** What the dialog was opened from, of the two that do. */
  const opener = useRef<HTMLElement>(null)
  const [tries, setTries] = useState(0)
  const storage = useHeld(useStorage(signedIn), leaving)
  const full = typeof storage === "number" && isStorageFull(storage)

  function create(event: React.MouseEvent<HTMLElement>) {
    opener.current = event.currentTarget
    setCreating(true)
  }

  // On a phone the title starts 8 lower, as far under the buttons as it is
  // drawn under the logo.
  return (
    <main className="relative min-h-svh px-7 pt-16 pb-35 max-[27.5rem]:pt-18 md:px-16 min-[90rem]:px-20">
      <Logo className="absolute top-7 text-dialog-title" />
      <header className="flex items-start justify-between gap-4">
        <h1 className="h-9.75 text-page-title leading-9.75">Documents</h1>
        {/* Too wide to share the title's row on a phone, they go up to the
            logo's. */}
        <div className="mt-1 flex items-center gap-4 max-[27.5rem]:absolute max-[27.5rem]:top-5 max-[27.5rem]:right-7 max-[27.5rem]:mt-0">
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
          <ProfileMenu leaving={leaving} onLeave={onLeave} />
        </div>
      </header>
      <Documents
        key={tries}
        signedIn={signedIn}
        leaving={leaving}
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
 * The key that opens Settings, which the menu has no line for (13t): they stay
 * in reach of the library by it.
 */
function useSettingsKey(open: () => void) {
  const chosen = useKeybindOverrides()["preferences.open"]
  const act = useRef(open)
  useEffect(() => {
    act.current = open
  })
  useEffect(() => {
    const keys = (chosen ?? ["mod+,"]).map(normaliseChord)
    function down(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) return
      if (!keys.includes(chordFromEvent(event))) return
      event.preventDefault()
      act.current()
    }
    window.addEventListener("keydown", down)
    return () => window.removeEventListener("keydown", down)
  }, [chosen])
}

/** Who is signed in, and signing out (13t–13v). */
function ProfileMenu({
  leaving,
  onLeave,
}: {
  leaving: boolean
  onLeave(): void
}) {
  const viewer = useHeld(useQuery(api.users.viewer), leaving)
  const { signOut } = useAuthActions()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  /** The keyboard is on an item, which has the ring in the avatar's place. */
  const [onItem, setOnItem] = useState(false)
  const [settings, setSettings] = useState<SettingsSection | null>(null)
  // Loaded on first opening: it brings the studio's command list with it.
  const [settingsWanted, setSettingsWanted] = useState(false)
  useSettingsKey(() => {
    setSettingsWanted(true)
    setSettings((section) => section ?? "general")
  })

  async function leave(email: string | null) {
    onLeave()
    router.prefetch("/signin")
    // Everything the browser holds for this account — the JWT and the refresh
    // token — goes with the server session, so a shared machine is left with
    // nothing to reopen.
    await signOut()
    forgetAccountHere()
    if (email) noteSignedOut(email)
    router.replace("/signin")
  }

  // The same disc, with nobody to name on it yet.
  if (!viewer) return <span className="size-8 shrink-0 rounded-full bg-sage" />
  const shown = viewer.name ?? viewer.email ?? "Your account"
  return (
    <>
      <DropdownMenu
        open={open}
        onOpenChange={(next) => {
          // It says how the sign-out goes until the page does.
          if (leaving) return
          setOpen(next)
          if (next) setOnItem(!lastInputWasPointer())
        }}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger
              aria-label={`Account: ${shown}`}
              // The ring stays on it while its menu is open (13t, 13v).
              data-ringed={(open && (!onItem || leaving)) || undefined}
              className="group/account shrink-0 rounded-full data-ringed:outline-2 data-ringed:outline-offset-2 data-ringed:outline-solid"
            >
              <Avatar>
                {viewer.image && <AvatarImage src={viewer.image} alt="" />}
                <AvatarFallback
                  // Sage is the same in both themes, and so is the ink on it.
                  data-paper="light"
                  className="bg-sage text-label font-medium text-ink"
                >
                  {initial(viewer)}
                </AvatarFallback>
                <span
                  data-paper="light"
                  className="absolute inset-0 rounded-full group-hover/account:bg-ink/6"
                />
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
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="w-60 rounded-xl"
          onKeyDown={() => setOnItem(true)}
          onPointerMove={() => setOnItem(false)}
        >
          <DropdownMenuLabel className="flex flex-col gap-0.75 pt-1.75 pb-1.5 font-normal">
            <span className="leading-[15px]">Signed in as</span>
            <span className="truncate text-label leading-4 text-ink">
              {viewer.email ?? shown}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className={
              leaving
                ? "bg-ink/6 outline-none! focus:bg-ink/6 aria-disabled:text-ink-2"
                : "not-hover:focus-visible:bg-transparent"
            }
            aria-disabled={leaving || undefined}
            onSelect={(event) => {
              event.preventDefault()
              if (!leaving) void leave(viewer.email)
            }}
          >
            {leaving ? <Spinner aria-hidden /> : <SignOutIcon />}
            {leaving ? "Signing out…" : "Sign out"}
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
  leaving,
  storage,
  full,
  again,
  onCreate,
  onTryAgain,
}: {
  signedIn: boolean
  leaving: boolean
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
  const documents = useHeld(useDocuments(signedIn), leaving)
  const carried = useSyncExternalStore(
    subscribeCarried,
    carriedDrawings,
    noCarriedDrawings
  )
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

  // What is still on its way has its own card, at the front (13q).
  const moving = new Set(carried.map(({ id }) => id))
  const there = documents?.filter(
    ({ anonymousSourceId }) =>
      !anonymousSourceId || !moving.has(anonymousSourceId)
  )
  const count = there && there.length + carried.length

  return (
    <>
      <div role="status" className="mt-2.25 flex h-4 text-label text-ink-2">
        {count !== undefined ? (
          `${count} ${count === 1 ? "document" : "documents"}`
        ) : (
          <>
            <span className="sr-only">Loading your documents</span>
            <span className="mt-1 h-2.5 w-24 rounded-full bg-hairline/50" />
          </>
        )}
      </div>
      {count === 0 ? (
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
          carried={carried}
          documents={there}
          full={full}
          onDelete={(document) => {
            setDoomed(document)
            setAsking(true)
          }}
        />
      )}
      {storage !== "failed" && (
        <StorageMeter
          bytes={there ? storage : undefined}
          className={cn(
            "left-7 max-w-[calc(100%-3.5rem)] md:left-16 min-[90rem]:left-20",
            // On the grid it stands on the fade at the foot of the page. With
            // none, a short window scrolls to it, below what the page says.
            count === 0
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
            const at = there?.findIndex(({ _id }) => _id === doomed._id)
            await sendNow(convex)(api.documents.remove, {
              documentId: doomed._id,
            })
            const next = at === undefined ? undefined : there?.[at + 1]
            neighbour.current = (next ?? there?.[at! - 1])?._id ?? null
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
  carried,
  documents,
  full,
  onDelete,
}: {
  /** Drawings on their way from this device, ahead of the rest. */
  carried: readonly CarriedDrawing[]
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

  async function share(document: Doc<"documents">) {
    const { _id, name, width, height, sharedPictureKey } = document
    try {
      await copyShareLink(
        sendNow(convex)(api.shareLinks.create, { documentId: _id }).then(
          ({ token }) => token
        )
      )
      toast.success("Share link copied")
      // The link works at once, from the preview, and sharpens behind it.
      if (!sharedPictureKey && sharedPictureSize(width, height))
        void sendSharedPicture(_id, createConvexRemoteIndex(convex, _id))
    } catch {
      toast.error(`Could not copy a link to ${name}.`)
    }
  }

  return (
    <>
      <ul className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {carried.map((drawing) => (
          <CarriedCard key={drawing.id} drawing={drawing} />
        ))}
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
