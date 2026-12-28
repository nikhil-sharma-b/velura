"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { builtinTextures, type GrayscaleTexture } from "@/engine/brush/texture"
import { usePageTheme } from "@/hooks/use-page-theme"
import { cn } from "@/lib/utils"

import type { StoredTexture } from "../lib/brush-store"
import type { ShippedTextures } from "../lib/shipped-textures"
import { SettingLabel, SHEET_SELECT } from "./setting-label"

/** The textures the artist brought, by id. */
export type OwnTextures = ReadonlyMap<string, StoredTexture>

/** What a texture is for: the shape of a dab, or the paper under it. */
export type TextureKind = "tip" | "grain"

/** What a select's thumbnail is drawn in. */
const THUMB = "size-6 shrink-0 rounded-full"

/** The tip a brush has with no texture: a disc, as soft as the brush is. */
export function RoundTipThumb({ hardness }: { hardness: number }) {
  return (
    <span
      aria-hidden
      className={THUMB}
      style={{
        background: `radial-gradient(closest-side, var(--ink) ${Math.min(hardness, 0.96) * 100}%, transparent)`,
      }}
    />
  )
}

/** A surface with no grain in it. */
export function SmoothPaperThumb() {
  return (
    <span
      aria-hidden
      className={cn(THUMB, "border border-hairline bg-paper")}
    />
  )
}

/** Generated, not loaded, so made once and only when one is to be shown. */
let generated: Record<string, GrayscaleTexture> | undefined

/** How many texels of a paper its thumbnail shows: enough to see the tooth. */
const TOOTH = 48

/** A texture in ink: a tip whole, a paper as a close look at its middle. */
function TextureThumb({
  id,
  kind,
  own,
  shipped,
}: {
  id: string
  kind: TextureKind
  own: OwnTextures
  shipped: ShippedTextures
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Drawn in the theme's ink, so drawn again when that changes.
  const theme = usePageTheme()
  const mine = own.get(id)?.texture

  useEffect(() => {
    let wanted = true
    const draw = (texture: GrayscaleTexture | undefined) => {
      const canvas = canvasRef.current
      const ink = canvas?.getContext("2d")
      if (!wanted || !canvas || !ink) return
      const edge = Math.round(24 * (window.devicePixelRatio || 1))
      canvas.width = edge
      canvas.height = edge
      if (!texture) return
      const { width, height, data } = texture
      const across = kind === "grain" ? Math.min(TOOTH, width, height) : width
      const down = kind === "grain" ? across : height
      const left = (width - across) >> 1
      const top = (height - down) >> 1
      // A tip can be thousands of texels across, for a mark 24 px wide.
      const skip = Math.max(1, Math.floor(Math.max(across, down) / (edge * 2)))
      const columns = Math.ceil(across / skip)
      const rows = Math.ceil(down / skip)
      const texels = new ImageData(columns, rows)
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < columns; x++)
          texels.data[(y * columns + x) * 4 + 3] =
            data[(top + y * skip) * width + left + x * skip]
      const mark = document.createElement("canvas")
      mark.width = columns
      mark.height = rows
      mark.getContext("2d")?.putImageData(texels, 0, 0)
      const scale = edge / Math.max(columns, rows)
      ink.drawImage(
        mark,
        (edge - columns * scale) / 2,
        (edge - rows * scale) / 2,
        columns * scale,
        rows * scale
      )
      ink.globalCompositeOperation = "source-in"
      ink.fillStyle = getComputedStyle(canvas).color
      ink.fillRect(0, 0, edge, edge)
    }
    if (mine) draw(mine)
    // The engine has asked for this one already, so it is fetched once.
    else if (shipped.has(id))
      void shipped.load(id).then(draw, () => draw(undefined))
    else draw((generated ??= builtinTextures())[id])
    return () => {
      wanted = false
    }
  }, [id, kind, mine, shipped, theme])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        THUMB,
        "text-ink",
        kind === "grain" && "border border-hairline"
      )}
    />
  )
}

const NONE = "__none__"
const IMPORT = "__import__"

/** Chooses the texture a brush names, and brings in new ones from files. */
export function TextureSelect({
  label,
  kind,
  value,
  textures,
  own,
  shipped,
  none,
  noneThumb,
  changed,
  problem,
  arriving,
  reading,
  onChange,
  onImport,
  accept = "image/*",
  multiple = false,
}: {
  label: string
  kind: TextureKind
  value: string | null
  textures: readonly string[]
  own: OwnTextures
  /** Offered whether loaded yet or not. */
  shipped: ShippedTextures
  /** What going without one is called, and how it looks. */
  none: string
  noneThumb: ReactNode
  changed: boolean
  /** Why the last file did not come in, if it did not. */
  problem: string | null
  /** The one it has was asked for and is still on its way. */
  arriving: boolean
  /** The file being read into it, by name. It takes no choice until then. */
  reading: string | null
  onChange(id: string | null): void
  /** Brings a texture in from files and selects it (24/25). */
  onImport?(files: File[]): void
  /** What the picker offers; a tip also takes GIMP's files. */
  accept?: string
  /** Whether several files may be chosen at once, as a tip set's frames. */
  multiple?: boolean
}) {
  const picker = useRef<HTMLInputElement>(null)
  const krita = shipped.ofKind(kind)
  const [open, setOpen] = useState(false)
  // Held back rather than disabled, which would drop the focus the list has
  // just handed back to it, and Escape with that.
  const held = reading !== null
  return (
    <div className="space-y-2">
      <SettingLabel label={label} changed={changed} problem={problem} />
      <Select
        open={open && !held}
        onOpenChange={(next) => setOpen(next && !held)}
        value={value ?? NONE}
        onValueChange={(next) => {
          // A letter typed on the closed select chooses too.
          if (held) return
          // Not a texture but a way to one: the select stays on what it had.
          if (next === IMPORT) picker.current?.click()
          else onChange(next === NONE ? null : next)
        }}
      >
        <SelectTrigger
          className={cn(SHEET_SELECT, "pl-2 aria-disabled:[&>svg]:text-ink-3")}
          aria-label={label}
          aria-invalid={!!problem}
          aria-disabled={held || undefined}
          aria-busy={held || arriving || undefined}
        >
          <span className="flex min-w-0 items-center gap-2.5 *:data-[slot=select-value]:truncate">
            {held || arriving ? (
              <span className="grid size-6 shrink-0 place-items-center text-ink-2">
                <Spinner aria-hidden />
              </span>
            ) : value ? (
              <TextureThumb
                id={value}
                kind={kind}
                own={own}
                shipped={shipped}
              />
            ) : (
              noneThumb
            )}
            {held ? (
              <span role="status" className="truncate text-ink-2">
                Reading {reading}…
              </span>
            ) : (
              <SelectValue />
            )}
          </span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{none}</SelectItem>
          {textures.map((id) => (
            <SelectItem key={id} value={id}>
              {own.get(id)?.name ?? id[0].toUpperCase() + id.slice(1)}
            </SelectItem>
          ))}
          {onImport && <SelectItem value={IMPORT}>Import…</SelectItem>}
          {krita.length > 0 && (
            <>
              <SelectSeparator />
              <SelectGroup>
                <SelectLabel>From Krita</SelectLabel>
                {krita.map((texture) => (
                  <SelectItem key={texture.id} value={texture.id}>
                    {texture.name}
                    {texture.files.length > 1
                      ? ` (${texture.files.length} frames)`
                      : ""}
                  </SelectItem>
                ))}
              </SelectGroup>
            </>
          )}
        </SelectContent>
      </Select>
      {onImport && (
        <input
          ref={picker}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          aria-label={`Import a ${label.toLowerCase()} texture`}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])]
            // Cleared, so importing the same file twice in a row is a change
            // the input reports rather than silently swallows.
            event.target.value = ""
            if (files.length) onImport(files)
          }}
        />
      )}
    </div>
  )
}
