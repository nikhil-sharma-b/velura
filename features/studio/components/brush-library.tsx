"use client"

import {
  CaretRightIcon,
  CopyIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  FolderPlusIcon,
  TrashIcon,
  XIcon,
} from "@phosphor-icons/react"
import { type Ref, useId, useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Brush } from "@/engine/brush/brush"

import {
  BUILTIN_SET,
  BUILTIN_SET_NAMES,
  type BrushSet,
  brushShelf,
  duplicateOf,
  type LibraryBrush,
  searchShelf,
  setForNewBrush,
} from "../lib/brush-shelf"
import type { ImportOptions, ImportOutcome } from "../lib/brush-import"
import type { BrushLibraryState, BrushStore } from "../lib/brush-store"
import { KRITA_TEXTURES } from "../lib/shipped-textures"
import { brushDescription } from "../lib/brush-description"
import { BrushIcon } from "./brush-icon"
import { BrushPreview } from "./brush-preview"
import { IconButton } from "./icon-button"

/**
 * The brush library (25): the shelf the artist reaches into, and the only
 * place a brush is kept rather than held.
 *
 * Built-ins and saved brushes are shown as one shelf because they are one
 * thing — both are `Brush` data, and the difference is only where the bytes
 * live. What the panel does with that difference is refuse to offer Delete on
 * a built-in and send Save on one to `duplicateOf` instead: a shipped brush
 * cannot be destroyed, but nothing stops it being taken as a starting point.
 *
 * Storage is injected (`BrushStore`), so this is written once for a signed-in
 * artist and for one who has not signed in yet.
 */
export function BrushLibrary({
  library,
  store,
  brush,
  edited,
  onSelect,
  onClose,
  onImport,
}: {
  library: BrushLibraryState
  store: BrushStore
  /** The working brush: what the pen is painting with right now. */
  brush: Brush
  /** Whether the working brush has moved away from what was last saved. */
  edited: boolean
  onSelect(brush: Brush, keepOpen?: boolean): void
  onClose(): void
  /**
   * Imports Krita presets and GIMP or PNG tips as the artist's own brushes
   * (07). Absent in a host with nowhere to keep them.
   */
  onImport?(files: File[], options: ImportOptions): Promise<ImportOutcome>
}) {
  const [problem, setProblem] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [dragging, setDragging] = useState<LibraryBrush | null>(null)
  /**
   * A set the artist has named but not yet shelved anything in. A set is a
   * name on a brush rather than a row, so an empty one exists only here, in
   * the panel, until something is dragged into it.
   */
  const [pendingSets, setPendingSets] = useState<string[]>([])
  const [newSet, setNewSet] = useState("")
  const [query, setQuery] = useState("")
  const [importing, setImporting] = useState(false)
  const [adaptToWatercolour, setAdaptToWatercolour] = useState(false)
  const adaptationHelpId = useId()
  /** What the last import brought in, and what each brush left behind. */
  const [report, setReport] = useState<ImportOutcome | null>(null)
  /**
   * The one set the artist has held open, by key, or `null` for none. Opening
   * another closes it: sixty rows of strokes is a wall, and one list at a time
   * keeps the panel short. Until the artist picks, the set of the brush in the
   * hand is open; a search opens whatever it finds.
   */
  const [chosenKey, setChosenKey] = useState<string | null | undefined>()
  const searching = query.trim() !== ""
  const credits = useRef<HTMLDetailsElement>(null)
  const shelf = useMemo(() => brushShelf(library.brushes), [library.brushes])
  const holding = shelf.find((set) =>
    set.brushes.some((entry) => entry.id === brush.id)
  )
  const openKey =
    chosenKey !== undefined
      ? chosenKey
      : setKey(holding ?? { name: BUILTIN_SET, builtin: true })
  const toggle = (key: string) => setChosenKey(openKey === key ? null : key)
  const sets = useMemo(() => {
    const named = new Set(shelf.map((set) => set.name))
    return [
      ...shelf,
      ...pendingSets
        .filter((name) => !named.has(name))
        .map((name) => ({
          name,
          brushes: [] as LibraryBrush[],
          builtin: false,
        })),
    ]
  }, [shelf, pendingSets])
  const shown = useMemo(() => searchShelf(sets, query), [sets, query])

  /**
   * Runs a store change and says so when it fails. Saving a brush is work an
   * artist may have spent an hour on: a silent failure is how it is lost.
   */
  const run = (work: Promise<unknown>) => {
    setProblem(null)
    void work.catch((error: unknown) =>
      setProblem(
        error instanceof Error
          ? error.message
          : "That change could not be saved."
      )
    )
  }

  const selected = library.brushes.find((stored) => stored.id === brush.id)

  const importFiles = (files: File[]) => {
    if (!onImport) return
    const options = { adaptToWatercolour }
    setAdaptToWatercolour(false)
    setProblem(null)
    setReport(null)
    setImporting(true)
    void onImport(files, options)
      .then((outcome) => {
        setReport(outcome)
        // The first one in the hand, so it is painted with straight away.
        if (outcome.imported[0]) onSelect(outcome.imported[0].brush, true)
      })
      .catch((error: unknown) =>
        setProblem(
          error instanceof Error
            ? error.message
            : "Those files could not be imported."
        )
      )
      .finally(() => setImporting(false))
  }

  const drop = (set: BrushSet, index: number) => {
    const moving = dragging
    setDragging(null)
    // A shipped set has no rows, so there is nothing to move a brush into.
    if (!moving || moving.builtin || set.builtin || searching) return
    run(store.move(moving.id, set.name, index))
  }

  return (
    <div
      className="flex flex-col gap-3 border-b border-border/70 p-3"
      data-testid="brush-library"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Brushes</h2>
        {/* With sixty-odd rows above them, the credits would otherwise sit
            where nobody scrolls; this is the way in from the top. */}
        <button
          type="button"
          className="mr-1 ml-auto text-xs text-muted-foreground underline-offset-2 hover:underline"
          onClick={() => {
            if (!credits.current) return
            credits.current.open = true
            credits.current.scrollIntoView({ block: "nearest" })
          }}
        >
          Show credits
        </button>
        <IconButton
          variant="ghost"
          size="icon"
          label="Close brush library"
          onClick={onClose}
          className="size-7 rounded-md"
        >
          <XIcon className="size-3.5" />
        </IconButton>
      </div>

      {problem && (
        <p role="alert" className="text-xs text-destructive">
          {problem}
        </p>
      )}

      {report && (
        <ImportReport report={report} onDismiss={() => setReport(null)} />
      )}

      {!library.loaded && (
        <p className="text-xs text-muted-foreground">Fetching your brushes…</p>
      )}

      <div className="relative">
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          aria-label="Search brushes"
          placeholder="Search brushes"
          className="h-7 pl-7 text-xs"
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {searching && shown.length === 0 && (
        <p className="text-xs text-muted-foreground">
          No brush is called that.
        </p>
      )}

      {shown.map((set) => {
        const key = setKey(set)
        const open = searching || openKey === key
        return (
          <section key={key} className="space-y-1.5">
            <h3
              className="text-xs font-medium text-muted-foreground"
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => drop(set, set.brushes.length)}
            >
              <button
                type="button"
                aria-expanded={open}
                disabled={searching}
                className="flex w-full items-center gap-1 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-primary"
                onClick={() => toggle(key)}
              >
                <CaretRightIcon
                  className={`size-3 transition-transform motion-reduce:transition-none ${open ? "rotate-90" : ""}`}
                />
                {set.name}
                <span
                  aria-hidden
                  className="ml-auto font-normal text-muted-foreground"
                >
                  {set.brushes.length}
                </span>
              </button>
            </h3>
            {open && set.brushes.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Empty. Drag a brush here.
              </p>
            )}
            {open &&
              set.brushes.map((entry, index) => (
                <div
                  key={entry.id}
                  data-testid={`brush-${entry.id}`}
                  data-selected={entry.id === brush.id}
                  // A filtered set's positions are not the set's, so
                  // nothing is moved while a search is narrowing it.
                  draggable={!entry.builtin && !searching}
                  onDragStart={() => setDragging(entry)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => drop(set, index)}
                  className={`flex items-center gap-2 rounded-lg border p-1.5 ${
                    entry.id === brush.id
                      ? "border-primary"
                      : "border-border/60"
                  }`}
                >
                  {/* The same stroke the editor previews, from the same dynamics
                  evaluation: what a brush looks like is how it is chosen. */}
                  {renaming === entry.id ? (
                    <Input
                      autoFocus
                      defaultValue={entry.name}
                      aria-label={`Name of ${entry.name}`}
                      className="h-7 flex-1 text-xs"
                      onBlur={(event) => {
                        setRenaming(null)
                        run(store.rename(entry.id, event.target.value))
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") event.currentTarget.blur()
                        if (event.key === "Escape") setRenaming(null)
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-1 text-left text-xs focus-visible:outline-2 focus-visible:outline-primary"
                      aria-pressed={entry.id === brush.id}
                      aria-label={`Paint with ${entry.name}`}
                      onClick={() => onSelect(entry.brush)}
                    >
                      <BrushPreview
                        cached
                        brush={entry.brush}
                        className="h-10 w-14 shrink-0 rounded-md bg-muted"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          <BrushIcon
                            id={entry.id}
                            className="mr-1 inline size-3.5"
                          />
                          {entry.name}
                        </span>
                        <span className="mt-1 block text-[10px] leading-snug text-muted-foreground">
                          {brushDescription(entry.id)}
                        </span>
                      </span>
                    </button>
                  )}
                  <IconButton
                    variant="ghost"
                    size="icon"
                    label={`Duplicate ${entry.name}`}
                    className="size-7 rounded-md"
                    onClick={() => {
                      const copy = duplicateOf(entry, library.brushes)
                      run(
                        store
                          .save(copy.name, copy.set, copy.brush)
                          .then((id) =>
                            onSelect(
                              { ...copy.brush, id, name: copy.name },
                              true
                            )
                          )
                      )
                    }}
                  >
                    <CopyIcon className="size-3.5" />
                  </IconButton>
                  {!entry.builtin && (
                    <IconButton
                      variant="ghost"
                      size="icon"
                      label={`Rename ${entry.name}`}
                      className="size-7 rounded-md"
                      onClick={() => setRenaming(entry.id)}
                    >
                      <PencilSimpleIcon className="size-3.5" />
                    </IconButton>
                  )}
                  {entry.deletable && (
                    <IconButton
                      variant="ghost"
                      size="icon"
                      label={`Delete ${entry.name}`}
                      className="size-7 rounded-md"
                      onClick={() => run(store.remove(entry.id))}
                    >
                      <TrashIcon className="size-3.5" />
                    </IconButton>
                  )}
                </div>
              ))}
          </section>
        )
      })}

      <div className="flex gap-1.5">
        {/* Saving over a brush is offered only where there is a brush to save
            over: a built-in has no row, so the one door out of it is a copy. */}
        {selected && (
          <Button
            size="sm"
            className="flex-1"
            disabled={!edited}
            onClick={() => run(store.update(selected.id, brush))}
          >
            Save
          </Button>
        )}
        <Button
          variant={selected ? "outline" : "default"}
          size="sm"
          className="flex-1"
          onClick={() =>
            run(
              store
                .save(brush.name, setForNewBrush(selected), brush)
                .then((id) => onSelect({ ...brush, id }, true))
            )
          }
        >
          Save as new
        </Button>
      </div>

      {onImport && (
        <div className="space-y-2">
          <label className="flex items-start gap-2 text-xs leading-snug">
            <input
              type="checkbox"
              checked={adaptToWatercolour}
              disabled={importing}
              aria-describedby={adaptationHelpId}
              className="mt-0.5 accent-primary"
              onChange={(event) => setAdaptToWatercolour(event.target.checked)}
            />
            Adapt Krita presets to watercolour
          </label>
          <p
            id={adaptationHelpId}
            className="text-xs leading-snug text-muted-foreground"
          >
            Uses Velura fluid defaults, not the source simulation. Krita presets
            only.
          </p>
          {/* The browser's own picker is the only way to a file. Cancelling it
            leaves the option alone; only a nonempty selection starts a batch. */}
          <label className="flex h-8 cursor-pointer items-center justify-center rounded-md border border-border/70 text-xs font-medium focus-within:outline-2 focus-within:outline-primary hover:bg-muted">
            {importing ? "Importing…" : "Import brush…"}
            <input
              type="file"
              multiple
              accept=".kpp,.gbr,.gih,.png"
              aria-label="Import brush"
              className="sr-only"
              disabled={importing}
              onChange={(event) => {
                const files = [...(event.target.files ?? [])]
                event.target.value = ""
                if (files.length) importFiles(files)
              }}
            />
          </label>
        </div>
      )}

      <div className="flex gap-1.5">
        <Input
          value={newSet}
          aria-label="New set name"
          placeholder="New set"
          className="h-7 flex-1 text-xs"
          onChange={(event) => setNewSet(event.target.value)}
        />
        <IconButton
          variant="outline"
          size="icon"
          label="Add set"
          className="size-7 rounded-md"
          disabled={!newSet.trim() || BUILTIN_SET_NAMES.includes(newSet.trim())}
          onClick={() => {
            setPendingSets((existing) => [...existing, newSet.trim()])
            // Opened, so the place to drag a brush into is in view.
            setChosenKey(setKey({ name: newSet.trim(), builtin: false }))
            setNewSet("")
          }}
        >
          <FolderPlusIcon className="size-3.5" />
        </IconButton>
      </div>

      <TextureCredits ref={credits} />
    </div>
  )
}

/**
 * What an import did. A translated preset is a draft, so what it lost is
 * listed under it rather than left for the artist to discover stroke by
 * stroke; a file that was refused says why.
 */
function ImportReport({
  report,
  onDismiss,
}: {
  report: ImportOutcome
  onDismiss(): void
}) {
  return (
    <section
      aria-label="Import report"
      className="space-y-1.5 rounded-lg border border-border/70 p-2 text-xs"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-medium">
          {report.imported.length === 1
            ? "Imported 1 brush"
            : `Imported ${report.imported.length} brushes`}
        </h3>
        <IconButton
          variant="ghost"
          size="icon"
          label="Dismiss import report"
          className="size-6 rounded-md"
          onClick={onDismiss}
        >
          <XIcon className="size-3" />
        </IconButton>
      </div>
      {report.imported.map(({ brush, dropped, notes }) => (
        <div key={brush.id}>
          <p className="font-medium">{brush.name}</p>
          {notes?.map((note) => (
            <p key={note} className="text-muted-foreground">
              {note}
            </p>
          ))}
          {dropped.length > 0 ? (
            <>
              <p className="text-muted-foreground">Not carried over:</p>
              <ul className="list-disc pl-4 text-muted-foreground">
                {dropped.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            </>
          ) : !notes?.length ? (
            <p className="text-muted-foreground">Everything carried over.</p>
          ) : null}
        </div>
      ))}
      {report.failed.length > 0 && (
        <ul role="alert" className="space-y-1 text-destructive">
          {report.failed.map(({ file, reason }, index) => (
            <li key={index}>
              {file}: {reason}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** A set's identity: a stored set may share no name with a shipped one, but the key says which it is anyway. */
function setKey(set: Pick<BrushSet, "name" | "builtin">) {
  return `${set.builtin}:${set.name}`
}

/**
 * Who made the shipped textures. Their licence asks for nothing, but the
 * brushes they grew from were released asking for credit, and the people
 * who made them are owed it either way.
 */
function TextureCredits({ ref }: { ref: Ref<HTMLDetailsElement> }) {
  const { source, textures } = KRITA_TEXTURES.manifest
  return (
    <details ref={ref} className="text-xs text-muted-foreground">
      <summary className="cursor-pointer select-none">Credits</summary>
      <p className="mt-1.5 leading-relaxed">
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
