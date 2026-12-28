"use client"

import {
  DownloadSimpleIcon,
  MagnifyingGlassIcon,
  XIcon,
} from "@phosphor-icons/react"
import {
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Segmented } from "@/components/ui/segmented"
import { Spinner } from "@/components/ui/spinner"
import { DEFAULT_BRUSH_SET, normaliseSetName } from "@/convex/lib/brush"
import type { Brush } from "@/engine/brush/brush"
import {
  ART_BRUSH_KINDS,
  type ArtBrush,
  type ArtBrushKind,
  type VectorBrush,
} from "@/engine/brush/vector-brush"
import { lastInputWasPointer } from "@/lib/input-modality"
import { toast } from "@/lib/toast"

import {
  IMPORT_SET,
  type ImportOptions,
  type ImportOutcome,
} from "../lib/brush-import"
import {
  type BrushSet,
  brushShelf,
  duplicateOf,
  type LibraryBrush,
  searchShelf,
} from "../lib/brush-shelf"
import type {
  BrushLibraryState,
  BrushStore,
  LibraryState,
  LibraryStore,
} from "../lib/brush-store"
import { type ImportReport as Report, importReport } from "../lib/import-report"
import {
  BUILTIN_KEY,
  FAVOURITES_KEY,
  isShippedSetName,
  librarySets,
  moveTargets,
  ownSetKey,
  ownSetName,
  setHolding,
} from "../lib/library-sets"
import { FIRST_SET_SHAPE, readSetShape } from "../lib/set-shape"
import { KRITA_TEXTURES } from "../lib/shipped-textures"
import { vectorBrushShelf } from "../lib/vector-brush-shelf"
import type {
  VectorBrushLibrary,
  VectorBrushStore,
} from "../lib/vector-brush-store"
import { LibraryCard } from "./brush-library-card"
import { AdaptOption, LibrarySets, NewSet } from "./brush-library-sets"
import { ImportProgress, ImportReport } from "./import-report"
import { VectorBrushEditor, type VectorBrushDraft } from "./vector-brush-editor"

/** Which of the two libraries is showing. */
export type LibraryKind = "paint" | "vector"

const KINDS = [
  ["paint", "Raster"],
  ["vector", "Vector"],
] as const satisfies readonly (readonly [LibraryKind, string])[]

/** An import under way, or what the last one did. */
type Importing =
  | { files: readonly string[]; report: null }
  | { files: readonly string[]; report: Report; seen: boolean }

/** What either library needs of the studio. */
type Hand<Kind> = Readonly<{
  /** The brush in the hand. */
  current: Kind
  /** Takes a brush up to mark with. */
  pick(brush: Kind): void
  /** Puts a brush in the hand and goes on browsing. */
  hold(brush: Kind): void
}>

export type BrushLibraryProps = {
  open: boolean
  kind: LibraryKind
  onKindChange(kind: LibraryKind): void
  onClose(): void
  /** What gets the focus back from the keyboard. */
  opener: RefObject<HTMLElement | null>
  paint: Hand<Brush> & {
    library: BrushLibraryState
    store: BrushStore
    importFiles(
      files: readonly File[],
      options: ImportOptions
    ): Promise<ImportOutcome>
  }
  vector: Hand<VectorBrush> & {
    library: VectorBrushLibrary
    store: VectorBrushStore
    /** Shapes are selected, to be made into a brush or given one. */
    canApply: boolean
    apply(brush: VectorBrush): void
    /** Throws when the shapes cannot make one. */
    makeArt(kind: ArtBrushKind): ArtBrush
  }
}

/** Runs a change and says so when it fails, over whatever is open. */
async function attempt(work: () => Promise<unknown>) {
  try {
    await work()
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "That change could not be saved."
    )
  }
}

/**
 * Every brush there is, in one sheet: raster or vector, a set at a time, and
 * the same sheet for both (app redesign code 23).
 *
 * Storage is injected, so this is written once for a signed-in artist's
 * account and for the anonymous studio's browser. An import belongs to the
 * library and not to the sheet, so it goes on while the sheet is closed.
 */
export function BrushLibrary(props: BrushLibraryProps) {
  const { open, kind, onKindChange, onClose, paint, vector } = props
  const [importing, setImporting] = useState<Importing | null>(null)
  const [adapt, setAdapt] = useState(false)
  /** How many times it was opened: each time starts where the hand is. */
  const [visit, setVisit] = useState(0)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    // A report is about the import just made, and goes with the visit it was
    // read on.
    if (importing?.report)
      setImporting(open && importing.seen ? null : { ...importing, seen: true })
    if (open) setVisit(visit + 1)
  }
  const openNow = useRef(open)
  useEffect(() => {
    openNow.current = open
  }, [open])

  const importFiles = async (files: readonly File[]) => {
    const names = files.map(({ name }) => name)
    setImporting({ files: names, report: null })
    let outcome: ImportOutcome | null = null
    try {
      outcome = await paint.importFiles(files, { adaptToWatercolour: adapt })
    } catch {
      // Said by the report, in words that do not depend on what broke.
    }
    const report = importReport(outcome)
    setImporting({ files: names, report, seen: false })
    if (openNow.current) {
      // The first one in the hand, so it is painted with straight away.
      if (outcome?.imported[0]) paint.hold(outcome.imported[0].brush)
    } else if (report.failed) toast.error(report.title)
    else toast.success(report.title)
    return (
      !!outcome?.imported.length ||
      paint.library.brushes.some(({ set }) => set === IMPORT_SET)
    )
  }

  const shared = {
    open,
    kind,
    onKindChange,
    onClose,
    opener: props.opener,
    importing,
    importFiles,
    dismissReport: () => setImporting(null),
    adapt,
    setAdapt,
  }
  const paintShelf = useMemo(
    () => brushShelf(paint.library.brushes),
    [paint.library.brushes]
  )
  const vectorShelf = useMemo(
    () => vectorBrushShelf(vector.library.brushes),
    [vector.library.brushes]
  )

  const [draft, setDraft] = useState<VectorBrushDraft | null>(null)
  const editVector = (id: string | null, brush: VectorBrush) =>
    setDraft({ id, brush: structuredClone(brush) })

  return (
    <>
      {/* One element for both, so that the switch between them stays the one
          that was pressed and keeps the focus. */}
      {kind === "vector" ? (
        <LibrarySheet
          key={visit}
          {...vector}
          {...shared}
          shelf={vectorShelf}
          edit={editVector}
          foot={
            vector.canApply && (
              <SelectionBar
                onMake={(art) => {
                  try {
                    editVector(null, vector.makeArt(art))
                  } catch (error) {
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : `Could not make a ${art} brush.`
                    )
                  }
                }}
                onApply={() => {
                  vector.apply(vector.current)
                  onClose()
                }}
              />
            )
          }
        />
      ) : (
        <LibrarySheet key={visit} {...paint} {...shared} shelf={paintShelf} />
      )}
      <VectorBrushEditor
        draft={draft}
        onChange={setDraft}
        onSave={async ({ id, brush }) => {
          if (id) await vector.store.update(id, brush)
          const saved =
            id ??
            (await vector.store.save(brush.name, DEFAULT_BRUSH_SET, brush))
          setDraft(null)
          vector.pick({ ...brush, id: saved })
          onClose()
        }}
      />
    </>
  )
}

/** The sheet, for whichever kind of brush `shelf` holds. */
function LibrarySheet<Kind extends Brush | VectorBrush>({
  open,
  kind,
  onKindChange,
  onClose,
  opener,
  importing,
  importFiles,
  dismissReport,
  adapt,
  setAdapt,
  library,
  store,
  shelf,
  current,
  pick,
  hold,
  edit,
  foot,
}: Hand<Kind> & {
  open: boolean
  kind: LibraryKind
  onKindChange(kind: LibraryKind): void
  onClose(): void
  opener: RefObject<HTMLElement | null>
  importing: Importing | null
  /** Resolves with whether the set for imported brushes holds any. */
  importFiles(files: readonly File[]): Promise<boolean>
  dismissReport(): void
  adapt: boolean
  setAdapt(adapt: boolean): void
  library: LibraryState<Kind>
  store: LibraryStore<Kind>
  shelf: readonly BrushSet<Kind>[]
  edit?: (id: string, brush: Kind) => void
  /** Under the cards, whichever set is open. */
  foot?: ReactNode
}) {
  const [query, setQuery] = useState("")
  /** The set each library is open on, once it is not the current brush's. */
  const [chosen, setChosen] = useState<Partial<Record<LibraryKind, string>>>({})
  /** Sets made here that may have no brush in them yet. */
  const [made, setMade] = useState<Partial<Record<LibraryKind, string[]>>>({})
  const [naming, setNaming] = useState(false)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<LibraryBrush<Kind> | null>(null)
  const [dragging, setDragging] = useState<LibraryBrush<Kind> | null>(null)
  /** The places held for sets still being read, as they were on opening. */
  const [shapes] = useState(() =>
    // Closed is also how the server has it, with no storage to read.
    open
      ? {
          paint: readSetShape(localStorage, "paint"),
          vector: readSetShape(localStorage, "vector"),
        }
      : FIRST_SET_SHAPE
  )
  const picker = useRef<HTMLInputElement>(null)
  const makers = useRef<HTMLDetailsElement>(null)

  const wanted = query.trim()
  const searching = wanted !== ""
  const busy = importing !== null && importing.report === null
  const compact = !!importing?.report?.sections.some(({ heading }) => heading)

  const awaited = library.loaded ? null : shapes[kind]
  const importedAwaited = !!awaited?.imported

  const sets = useMemo(() => {
    // The set being looked at stays, though its last brush has just left it.
    const looking = ownSetName(chosen[kind] ?? "")
    return librarySets(shelf, library.favourites, [
      ...(made[kind] ?? []),
      ...(looking === null ? [] : [looking]),
      ...(importedAwaited ? [IMPORT_SET] : []),
    ])
  }, [shelf, library.favourites, made, chosen, kind, importedAwaited])
  const shown =
    sets.find(({ key }) => key === chosen[kind]) ?? setHolding(sets, current.id)
  const found = searching
    ? searchShelf(shelf, wanted).flatMap(({ brushes }) => brushes)
    : []

  const show = (key: string, of = kind) =>
    setChosen((was) => ({ ...was, [of]: key }))
  /**
   * Stays on the set on show, whatever leaves it: until one is chosen it is
   * the set of the brush in the hand, wherever that goes.
   */
  const stay = () => show(shown.key)
  /** Closes what a press elsewhere, or Escape, leaves behind. */
  const settle = () => {
    setNaming(false)
    setRenaming(null)
  }

  // What to go to once it is on screen: a brush just copied, a set just made.
  const reveal = useRef<string | null>(null)
  useEffect(() => {
    if (!reveal.current) return
    const target = document.querySelector<HTMLElement>(reveal.current)
    if (!target) return
    reveal.current = null
    target.scrollIntoView({ block: "nearest" })
    if (target instanceof HTMLButtonElement) target.focus()
  })
  const revealing = (testId: string) => {
    reveal.current = `[data-testid="${CSS.escape(testId)}"]`
  }

  const start = async (files: readonly File[]) => {
    const before = chosen.paint
    settle()
    setQuery("")
    onKindChange("paint")
    show(ownSetKey(IMPORT_SET), "paint")
    if (await importFiles(files)) return
    // Nothing came of it, so nothing is left of it but the report. The artist
    // may have gone to another set by now, and stays there.
    setChosen((was) =>
      was.paint === ownSetKey(IMPORT_SET) ? { ...was, paint: before } : was
    )
  }

  const card = (entry: LibraryBrush<Kind>, at?: number) => (
    <LibraryCard
      key={entry.id}
      entry={entry}
      current={entry.id === current.id}
      favourite={library.favourites.includes(entry.id)}
      targets={moveTargets(sets, entry.set).map(({ name }) => name)}
      renaming={renaming === entry.id}
      onPick={() => {
        pick(entry.brush)
        onClose()
      }}
      actions={{
        star: (favourite) =>
          void attempt(() => store.setFavourite(entry.id, favourite)),
        duplicate: () =>
          void attempt(async () => {
            const copy = duplicateOf(entry, library.brushes)
            const id = await store.save(copy.name, copy.set, copy.brush)
            setQuery("")
            show(ownSetKey(copy.set))
            revealing(`brush-${id}`)
            hold({ ...copy.brush, id, name: copy.name })
          }),
        startRename: () => {
          settle()
          setRenaming(entry.id)
        },
        rename: (name) => {
          setRenaming(null)
          if (name) void attempt(() => store.rename(entry.id, name))
        },
        move: (set) => {
          stay()
          void attempt(() => store.move(entry.id, set, library.brushes.length))
        },
        remove: () => setDeleting(entry),
        ...(edit && { edit: () => edit(entry.id, entry.brush) }),
      }}
      // A place among what a search found, or among favourites, is none in
      // the set.
      drag={
        entry.builtin || searching
          ? undefined
          : {
              onDragStart: () => setDragging(entry),
              onDragEnd: () => setDragging(null),
              onDrop: (event) => {
                event.preventDefault()
                if (!dragging || !shown.own || at === undefined) return
                const { id } = dragging
                setDragging(null)
                void attempt(() => store.move(id, shown.name, at))
              },
            }
      }
    />
  )

  /** Only paint brushes are made of textures somebody else made. */
  const credited = kind === "paint"
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        data-testid="brush-library"
        aria-describedby={undefined}
        showCloseButton={false}
        // The sheet itself: a field would bring up a tablet's keyboard, and a
        // card its tooltip.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).focus()
        }}
        onCloseAutoFocus={(event) => {
          // The row it was opened from has gone.
          event.preventDefault()
          if (!lastInputWasPointer()) opener.current?.focus()
        }}
        onEscapeKeyDown={(event) => {
          // One Escape does one thing.
          if (renaming) setRenaming(null)
          else if (naming) {
            setNaming(false)
            reveal.current = "[data-new-set]"
          } else if (query) setQuery("")
          else if (importing?.report) dismissReport()
          else return
          event.preventDefault()
        }}
        className="flex h-[min(42.5rem,calc(100dvh-2rem))] w-[min(62.5rem,calc(100vw-2rem))] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-none sm:flex-row"
      >
        <div className="flex max-h-1/2 shrink-0 flex-col bg-paper px-3 pb-3 [--field:var(--paper-raised)] sm:max-h-none sm:w-55">
          <DialogTitle className={compact ? "pt-4" : "pt-6"}>
            Brushes
          </DialogTitle>
          <Segmented
            aria-label="Kind of brush"
            value={kind}
            options={KINDS}
            onChange={(next) => {
              settle()
              onKindChange(next)
            }}
            className={compact ? "mt-1.5 shrink-0" : "mt-5 shrink-0"}
          />
          <div
            className={`scroll-rounded -mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-3 ${compact ? "pt-1.5" : "pt-4"}`}
          >
            <LibrarySets
              sets={sets}
              open={shown.key}
              searching={searching}
              compact={compact}
              awaited={awaited?.own ?? null}
              onOpen={(key) => {
                settle()
                show(key)
              }}
              onDrop={
                dragging
                  ? (set) => {
                      setDragging(null)
                      stay()
                      void attempt(() =>
                        store.move(dragging.id, set.name, set.count)
                      )
                    }
                  : undefined
              }
            >
              <NewSet
                naming={naming}
                compact={compact}
                taken={(name) => isShippedSetName(shelf, name)}
                onNaming={() => {
                  settle()
                  setNaming(true)
                }}
                onAdd={(typed) => {
                  const name = normaliseSetName(typed)
                  const key = ownSetKey(name)
                  setMade((was) => ({
                    ...was,
                    [kind]: [...(was[kind] ?? []), name],
                  }))
                  setNaming(false)
                  setQuery("")
                  show(key)
                  revealing(`brush-set-${key}`)
                }}
              />
            </LibrarySets>
            {searching && (
              <p className="mt-3.5 px-3 text-meta leading-4.5 text-ink-2">
                Searching all sets
              </p>
            )}
            {!library.loaded && (
              <p role="status" className="sr-only">
                Fetching your brushes…
              </p>
            )}
            <div className={compact ? "mt-3" : "mt-4.25"}>
              <AdaptOption
                checked={adapt}
                disabled={busy}
                onChange={setAdapt}
              />
            </div>
          </div>
          {importing &&
            (importing.report ? (
              <ImportReport
                report={importing.report}
                onDismiss={dismissReport}
                onRetry={() => picker.current?.click()}
              />
            ) : (
              <ImportProgress files={importing.files} />
            ))}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 gap-2 px-6 pt-6 pb-4">
            <div className="relative min-w-0 flex-1">
              <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" />
              <Input
                type="search"
                value={query}
                aria-label="Search brushes"
                placeholder="Search brushes"
                className="h-9 pr-9 pl-9.5 [&::-webkit-search-cancel-button]:hidden"
                onChange={(event) => {
                  settle()
                  setQuery(event.target.value)
                }}
              />
              {query && (
                <IconButton
                  label="Clear search"
                  shortcut={<Kbd>Esc</Kbd>}
                  size="icon-xs"
                  className="absolute top-1.5 right-1.5"
                  onClick={(event) => {
                    event.currentTarget.parentElement
                      ?.querySelector("input")
                      ?.focus()
                    setQuery("")
                  }}
                >
                  <XIcon />
                </IconButton>
              )}
            </div>
            <IconButton
              size="icon-lg"
              label="Import brush"
              disabled={busy}
              reason="Wait for this import to finish"
              onClick={() => picker.current?.click()}
            >
              {busy ? (
                <Spinner aria-hidden className="size-5" />
              ) : (
                <DownloadSimpleIcon className="size-5" />
              )}
            </IconButton>
            {/* The browser's own picker is the only way to a file. Cancelling
                it changes nothing; only a selection starts an import. */}
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              accept=".kpp,.gbr,.gih,.png"
              disabled={busy}
              onChange={(event) => {
                const files = [...(event.target.files ?? [])]
                event.target.value = ""
                if (files.length) void start(files)
              }}
            />
            <DialogClose asChild>
              <IconButton
                size="icon-lg"
                label="Close"
                shortcut={<Kbd>Esc</Kbd>}
              >
                <XIcon className="size-5" />
              </IconButton>
            </DialogClose>
          </div>
          <div
            // Another set, or a search, begins at its own place.
            key={searching ? "search" : `${kind}:${shown.key}`}
            ref={showCurrent}
            role="group"
            aria-label={searching ? "Brushes found" : shown.name}
            className="scroll-rounded relative min-h-0 flex-1 overflow-y-auto pt-1 pr-3.5 pb-6 pl-6 [scrollbar-gutter:stable]"
          >
            {searching ? (
              found.length > 0 ? (
                <Cards>{found.map((entry) => card(entry))}</Cards>
              ) : (
                // Until every brush is here, none can be said to be missing.
                library.loaded && (
                  <Nothing
                    title={`No brushes match “${wanted}”`}
                    hint="Search looks in every set. Try a shorter name."
                  />
                )
              )
            ) : (
              <>
                {shown.groups.map(({ name, brushes }, at) => (
                  <section key={name} className="not-first:mt-6">
                    {name && (
                      <div className="mb-3 flex justify-between text-meta text-ink-2">
                        <h3 className="font-medium">{name}</h3>
                        {/* The credits are under every shipped brush there is,
                            where few would come across them. */}
                        {credited && at === 1 && (
                          <button
                            type="button"
                            className="rounded-sm underline-offset-2 hover:text-ink hover:underline"
                            onClick={() => {
                              if (!makers.current) return
                              makers.current.open = true
                              makers.current.scrollIntoView({ block: "end" })
                            }}
                          >
                            Show credits
                          </button>
                        )}
                      </div>
                    )}
                    <Cards>{brushes.map(card)}</Cards>
                  </section>
                ))}
                {shown.count === 0 && !busy && library.loaded && (
                  <Nothing
                    {...(shown.key === FAVOURITES_KEY
                      ? {
                          title: "No favourites yet",
                          hint: "Press the star on a brush to keep it here.",
                        }
                      : {
                          title: `Nothing in “${shown.name}” yet`,
                          hint: "Move a brush here from its menu, or drag it onto the set’s name. An empty set isn’t kept.",
                        })}
                  />
                )}
                {credited && shown.key === BUILTIN_KEY && (
                  <TextureCredits ref={makers} />
                )}
              </>
            )}
          </div>
          {foot}
        </div>
        <ConfirmDelete
          brush={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={({ id }) => {
            stay()
            void attempt(() => store.remove(id))
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

/** Scrolls the cards to the brush in the hand, where it is out of sight. */
function showCurrent(list: HTMLElement | null) {
  const card = list?.querySelector('[aria-pressed="true"]')?.parentElement
  if (!list || !card) return
  const bottom =
    card.getBoundingClientRect().bottom - list.getBoundingClientRect().top
  if (bottom > list.clientHeight)
    list.scrollTop = bottom - (list.clientHeight + card.clientHeight) / 2
}

/** Four to a row in the full sheet, and as many as fit in a narrower one. */
function Cards({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">
      {children}
    </div>
  )
}

function Nothing({ title, hint }: { title: string; hint: string }) {
  return (
    <div role="status" className="px-6 pt-29 text-center">
      <p className="text-body leading-4.5 break-words">{title}</p>
      <p className="mt-1.5 text-label text-ink-2">{hint}</p>
    </div>
  )
}

/** What the selected shapes can be used for, while there are any. */
function SelectionBar({
  onMake,
  onApply,
}: {
  onMake(kind: ArtBrushKind): void
  onApply(): void
}) {
  return (
    <div
      role="group"
      aria-label="Selected shapes"
      className="flex shrink-0 flex-wrap items-center gap-2 border-t border-hairline px-6 py-3"
    >
      {ART_BRUSH_KINDS.map((art) => (
        <Button key={art} variant="outline" onClick={() => onMake(art)}>
          Make {art} brush
        </Button>
      ))}
      <Button className="ml-auto" onClick={onApply}>
        Apply brush
      </Button>
    </div>
  )
}

/** Asks before a brush is deleted: there is no undo for it. */
function ConfirmDelete<Kind>({
  brush,
  onClose,
  onConfirm,
}: {
  brush: LibraryBrush<Kind> | null
  onClose(): void
  onConfirm(brush: LibraryBrush<Kind>): void
}) {
  return (
    <AlertDialog open={!!brush} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {brush?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            What you have made with it stays. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => brush && onConfirm(brush)}
          >
            Delete brush
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Who made the shipped textures. Their licence asks for nothing, but the
 * brushes they grew from were released asking for credit, and the people
 * who made them are owed it either way.
 */
function TextureCredits({ ref }: { ref: Ref<HTMLDetailsElement> }) {
  const { source, textures } = KRITA_TEXTURES.manifest
  return (
    <details ref={ref} className="mt-6 text-meta text-ink-2">
      <summary className="w-fit cursor-pointer rounded-sm select-none">
        Credits
      </summary>
      <p className="mt-1.5 max-w-prose leading-relaxed">
        {textures.length} tips and papers from the{" "}
        <a
          href={`${source.repository}/-/tree/${source.commit}/krita/data/bundles`}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          {source.name}
        </a>
        , released under {source.licence}, by {source.authors.join(", ")}.{" "}
        <a
          href="/brushes/krita/CREDITS.md"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          Full credits
        </a>
      </p>
    </details>
  )
}
