"use client"

import { DotsThreeIcon } from "@phosphor-icons/react"
import Link, { useLinkStatus } from "next/link"
import { useEffect, useId, useRef, useState } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import { Kbd, KeyHint, KeyHints } from "@/components/ui/kbd"
import type { Doc } from "@/convex/_generated/dataModel"
import type { CarriedDrawing } from "@/features/library/lib/carrying"
import { usePlatform } from "@/features/commands/hooks/use-keybinds"
import { chordFromEvent, formatChord } from "@/features/commands/lib/chord"
import { editedLabel } from "@/features/library/lib/edited-label"
import { rememberDocument } from "@/features/library/lib/preview-cache"
import { useDocumentPreview } from "@/features/library/lib/use-document-preview"
import { useRename } from "@/features/studio/lib/use-rename"
import { lastInputWasPointer } from "@/lib/input-modality"
import { cn } from "@/lib/utils"

export type DocumentActions = {
  open(): void
  /** Rejects when the name could not be saved. */
  rename(name: string): Promise<unknown>
  duplicate(): void
  copyShareLink(): void
  /** Asks first. */
  remove(): void
}

const NAME = "mt-3 h-4 truncate text-label leading-4"
const META =
  "mt-1 h-4 truncate text-meta leading-[15px] text-ink-2 tabular-nums"

/** What a card takes the focus by: its thumbnail, which opens the document. */
export const cardId = (documentId: string) => `document-${documentId}`

const sizeOf = ({ width, height }: { width: number; height: number }) =>
  `${width} × ${height}`

/**
 * A document in the library: its picture, name, last edit and size (12a). The
 * keyboard has the whole card at once, and what the menu does from there.
 */
export function DocumentCard({
  document,
  now,
  full,
  actions,
}: {
  document: Doc<"documents">
  now: number
  /** The account has no room for a copy. */
  full: boolean
  actions: DocumentActions
}) {
  const id = cardId(document._id)
  const metaId = useId()
  const link = useRef<HTMLAnchorElement>(null)
  const preview = useDocumentPreview(document)
  // What the studio opens with, before it has asked for the document again.
  const { _id, name, width, height } = document
  useEffect(
    () => rememberDocument(_id, { name, width, height }),
    [_id, name, width, height]
  )
  const [renaming, setRenaming] = useState(false)
  const [menu, setMenu] = useState<"closed" | "pointer" | "keys">("closed")
  /** The keyboard's menu with the pointer in it: the ring is the card's (12b). */
  const [pointing, setPointing] = useState(false)

  function openMenu() {
    setPointing(false)
    setMenu("keys")
  }

  return (
    <li className="group/card relative min-w-0">
      <div className="relative aspect-[4/3]">
        <Link
          ref={link}
          id={id}
          href={`/d/${document._id}`}
          aria-label={document.name}
          aria-describedby={metaId}
          aria-keyshortcuts="F2 Meta+D Control+D Backspace Shift+F10"
          data-ringed={(menu === "keys" && pointing) || undefined}
          onKeyDown={(event) => {
            const act = {
              f2: () => setRenaming(true),
              "mod+d": actions.duplicate,
              backspace: actions.remove,
              delete: actions.remove,
              "shift+f10": openMenu,
              contextmenu: openMenu,
            }[chordFromEvent(event)]
            if (!act) return
            // ⌘D is the browser's bookmark, and a held key asks once.
            event.preventDefault()
            if (!event.repeat) act()
          }}
          onContextMenu={(event) => {
            // A key's; a right-click has the browser's own menu for a link.
            if (lastInputWasPointer()) return
            event.preventDefault()
            openMenu()
          }}
          // Clear of the fade at the foot of the page, name and all.
          className="group/open block size-full scroll-mt-8 scroll-mb-35 rounded-lg data-ringed:outline-2 data-ringed:outline-offset-2 data-ringed:outline-solid"
        >
          <Thumbnail preview={preview} />
        </Link>
        <CardMenu
          name={document.name}
          shared={document.previewVersion !== undefined}
          full={full}
          open={menu !== "closed"}
          onOpenChange={(open) => setMenu(open ? "pointer" : "closed")}
          onPointing={setPointing}
          onReturnFocus={() => link.current?.focus()}
          onRename={() => setRenaming(true)}
          actions={actions}
        />
      </div>
      {renaming ? (
        <NameField
          name={document.name}
          onSave={actions.rename}
          onClose={(byKey) => {
            setRenaming(false)
            if (byKey) link.current?.focus()
          }}
        />
      ) : (
        <>
          <p className={NAME}>{document.name}</p>
          <p id={metaId} className={META}>
            {preview.updating
              ? "Updating"
              : editedLabel(document.updatedAt, now)}
            {" · "}
            {sizeOf(document)}
          </p>
        </>
      )}
    </li>
  )
}

/** A copy still being made: there is nothing to open or do to it yet (12d). */
export function CopyingCard({ document }: { document: Doc<"documents"> }) {
  return (
    <li className="min-w-0">
      <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-hairline/50 pb-px text-meta leading-[15px] text-ink-2">
        Copying…
      </div>
      <p className={NAME}>{document.name}</p>
      <p className={META}>Copying · {sizeOf(document)}</p>
    </li>
  )
}

/**
 * A drawing on its way from this device, dimmed: there is nothing to open or do
 * to it until it is there (13q), or if it could not go this time (13s).
 */
export function CarriedCard({ drawing }: { drawing: CarriedDrawing }) {
  return (
    <li className="min-w-0">
      <div
        aria-hidden
        className="relative aspect-[4/3] overflow-hidden rounded-lg bg-paper-raised opacity-50"
      >
        {drawing.picture && (
          // A picture drawn on this device a moment ago.
          // oxlint-disable-next-line next/no-img-element
          <img
            src={drawing.picture}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <span className="absolute inset-0 rounded-[inherit] border border-hairline" />
      </div>
      <p className={NAME}>{drawing.name}</p>
      {/* A move under way is busy, so its line may be faint. */}
      <p
        data-busy={drawing.failed ? undefined : ""}
        className={cn(
          META,
          drawing.failed ? "text-vermilion-ink" : "data-busy:text-ink-3"
        )}
      >
        {drawing.failed
          ? "Not uploaded yet · safe on this device"
          : "Moving from this device…"}
      </p>
    </li>
  )
}

/** Where a document will be, at its size (12g). */
export function LoadingCard() {
  return (
    <li className="min-w-0 *:bg-hairline/50">
      <div className="aspect-[4/3] rounded-lg" />
      <div className="mt-3.5 h-3 w-[45%] rounded-full" />
      <div className="mt-2 mb-1 h-2.5 w-[70%] rounded-full" />
    </li>
  )
}

/** The picture. Pressed, and until its document opens, it is inset and darker. */
function Thumbnail({
  preview,
}: {
  preview: ReturnType<typeof useDocumentPreview>
}) {
  const { pending } = useLinkStatus()
  const blank = preview.url === null && !preview.loading
  const waiting = preview.loading || (preview.url !== null && !preview.ready)
  return (
    <span
      data-opening={pending || undefined}
      className="absolute inset-0 overflow-hidden rounded-lg group-active/open:inset-x-1 group-active/open:inset-y-[3px] data-opening:inset-x-1 data-opening:inset-y-[3px]"
    >
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center pb-px text-meta leading-[15px] text-ink-2",
          waiting ? "bg-hairline/50" : "bg-paper-raised"
        )}
      >
        {blank && "Blank canvas"}
      </span>
      {preview.url !== null && (
        // The URL is a short-lived, authenticated R2 signature. Sending it
        // through Next's server-side image optimiser would leak that
        // capability outside this signed-in browser session.
        // oxlint-disable-next-line next/no-img-element
        <img
          // One the browser still has is there at once; only a new one fades.
          ref={(picture) => {
            if (picture?.complete && picture.naturalWidth > 0) preview.onLoad()
          }}
          src={preview.url}
          alt=""
          draggable={false}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-toast ease-appear",
            !preview.ready && "opacity-0"
          )}
          onLoad={preview.onLoad}
          onError={preview.onError}
        />
      )}
      <span
        className={cn(
          "absolute inset-0 rounded-[inherit] group-active/open:bg-ink/14 in-data-opening:bg-ink/14",
          !waiting && "border border-hairline"
        )}
      />
    </span>
  )
}

/** What can be done to a document (12b), from the button in its corner. */
function CardMenu({
  name,
  shared: shareable,
  full,
  open,
  onOpenChange,
  onPointing,
  onReturnFocus,
  onRename,
  actions,
}: {
  name: string
  /** The account has a picture of it for a link to show. */
  shared: boolean
  /** The account has no room for a copy, and the item says so (12o). */
  full: boolean
  open: boolean
  onOpenChange(open: boolean): void
  /** Whether it is the pointer or a key that is moving through the items. */
  onPointing(pointing: boolean): void
  /** A key has closed it: the focus goes back to the card. */
  onReturnFocus(): void
  onRename(): void
  actions: DocumentActions
}) {
  const platform = usePlatform()
  /** What takes the focus waits for the menu to have given it back. */
  const next = useRef<(() => void) | null>(null)
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <IconButton
          label="More actions"
          aria-label={`More actions for ${name}`}
          shortcut={<Kbd>{formatChord("shift+f10", platform)}</Kbd>}
          side="bottom"
          hushed={open}
          // The keyboard has the card, and ⇧F10 on it.
          tabIndex={-1}
          className="absolute! top-2 right-2 rounded-full border-hairline bg-paper-raised opacity-0 transition-opacity group-hover/card:opacity-100 group-has-data-opening/card:opacity-0 group-has-[a:active]/card:opacity-0 not-aria-disabled:hover:bg-paper-raised not-aria-disabled:active:bg-[#efeae0] aria-expanded:bg-[#efeae0]! aria-expanded:opacity-100 dark:not-aria-disabled:active:bg-[#2e2b27] dark:aria-expanded:bg-[#2e2b27]! [@media(hover:none)]:opacity-100"
        >
          <DotsThreeIcon />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-55"
        onPointerMove={() => onPointing(true)}
        onKeyDown={() => onPointing(false)}
        // The context key can ask twice, and the second time finds the menu.
        onContextMenu={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (!lastInputWasPointer()) onReturnFocus()
          next.current?.()
          next.current = null
        }}
      >
        <Item shortcut="↵" onSelect={actions.open}>
          Open
        </Item>
        <Item shortcut="F2" onSelect={() => (next.current = onRename)}>
          Rename
        </Item>
        <Item
          disabled={full}
          tip={
            <>
              Storage is full
              <span className="in-data-[slot=tooltip-content]:text-ink-3">
                delete a document to make room
              </span>
            </>
          }
          shortcut={full ? undefined : formatChord("mod+d", platform)}
          onSelect={actions.duplicate}
        >
          {full ? "Duplicate · storage full" : "Duplicate"}
        </Item>
        <Item
          disabled={!shareable}
          reason={<span className="text-meta">Not synced</span>}
          tip={
            <>
              Nothing to show yet
              <span className="in-data-[slot=tooltip-content]:text-ink-3">
                open it and paint first
              </span>
            </>
          }
          onSelect={actions.copyShareLink}
        >
          Copy share link
        </Item>
        <DropdownMenuSeparator className="mx-0 my-0" />
        <Item
          variant="destructive"
          shortcut="⌫"
          onSelect={() => (next.current = actions.remove)}
        >
          Delete
        </Item>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The ring goes inside the item, in place of the pointer's fill (28i). */
function Item({
  shortcut,
  ...props
}: React.ComponentProps<typeof DropdownMenuItem>) {
  return (
    <DropdownMenuItem
      {...props}
      shortcut={shortcut && <span className="text-meta">{shortcut}</span>}
      className="focus-ring-inset hover:after:hidden not-hover:focus-visible:bg-transparent"
    />
  )
}

/**
 * The name as a field, where the name was, with the keys that save it or not
 * under it (12c), and then what went wrong (28j).
 */
function NameField({
  name,
  onSave,
  onClose,
}: {
  name: string
  onSave(name: string): Promise<unknown>
  /** Saved or put back. By a key, the focus is the card's again. */
  onClose(byKey: boolean): void
}) {
  const problemId = useId()
  const field = useRef<HTMLInputElement>(null)
  const rename = useRename(name, onSave)

  useEffect(() => field.current?.select(), [])

  async function commit() {
    if (rename.typing && (await rename.commit()) !== "saved") return
    // Clicked away from while it was being saved, it has no focus to give.
    onClose(document.activeElement === field.current && !lastInputWasPointer())
  }

  return (
    <>
      <div className="relative mt-3 h-4">
        <Input
          ref={field}
          autoFocus
          autoComplete="off"
          aria-label={`Name of ${name}`}
          value={rename.text}
          aria-invalid={rename.failed || undefined}
          aria-describedby={rename.failed ? problemId : undefined}
          onChange={(event) => rename.edit(event.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(event) => {
            // The Enter that settles a word being composed is not for the name.
            if (event.nativeEvent.isComposing) return
            if (event.key === "Enter") void commit()
            if (event.key !== "Escape") return
            event.preventDefault()
            rename.cancel()
            onClose(true)
          }}
          // Around the name as it stood, which does not move. Refused, its
          // line says so in the ring's place.
          className="absolute -top-0.5 -left-1 h-5 w-[calc(100%+--spacing(1))] px-[3px] leading-4 aria-invalid:outline-none"
        />
      </div>
      <div className="relative mt-1 h-4 text-meta leading-[15px]">
        {rename.failed ? (
          <p id={problemId} role="alert" className="text-vermilion-ink">
            Could not save this name. Try again.
          </p>
        ) : (
          <KeyHints className="absolute top-1.5 left-0">
            <KeyHint keys="↵">Save</KeyHint>
            <KeyHint keys="Esc">Cancel</KeyHint>
          </KeyHints>
        )}
      </div>
    </>
  )
}
