import type { Brush } from "@/engine/brush/brush"
import type { Smudge } from "@/engine/brush/smudge"
import type { GrayscaleTexture } from "@/engine/brush/texture"

/**
 * Where brushes live, as a seam rather than a decision — the shape
 * `features/color/lib/palette-store.ts` has, for the same reason (25).
 *
 * The studio has two hosts: the cloud one mounts inside a Convex provider and
 * keeps brushes on the account, so they follow the artist to another machine;
 * the anonymous one at `/` mounts outside it and has only this browser. The
 * library panel is written once against this, and neither host's storage
 * leaks into it.
 *
 * Built-in brushes are *not* in here. They ship in the binary
 * (`engine/brush/presets.ts`), which is precisely what makes them
 * indestructible: there is no row to delete. A store holds only what the
 * artist made.
 */

/** A saved brush of either kind: a paint brush unless it says otherwise. */
export type StoredBrush<Kind = Brush> = Readonly<{
  id: string
  name: string
  /** The set it is shelved in. Sets are names, not rows: an empty one is gone. */
  set: string
  /** Position within its set, counted from the top. */
  order: number
  brush: Kind
}>

/**
 * A texture the artist brought, kept beside the brushes that name it — because
 * a brush is a recipe and travels as one (24): a definition that arrived on a
 * new machine without its paper would resolve to nothing and draw untextured.
 */
export type StoredTexture = Readonly<{
  id: string
  name: string
  texture: GrayscaleTexture
}>

/** What was in the hand when a document was last closed. */
export type LastUsedBrush = Readonly<{
  brushId: string
  /** Kept apart from the brush: size is adjusted constantly and never saved. */
  radius: number
  /**
   * The smudge tool's own size and strength (smudge 02), remembered beside
   * the brush. Absent where a document was last left before smudge had any.
   */
  smudge?: Smudge
}>

/** What the library shows of either kind of brush. */
export type LibraryState<Kind> = Readonly<{
  brushes: readonly StoredBrush<Kind>[]
  /**
   * The ids of the brushes starred, the first starred first. Shipped brushes
   * have no row to be starred on, so it is a list beside them; on the account
   * it is one list for both kinds, so it may name a brush of the other.
   */
  favourites: readonly string[]
  /** False while the first read is outstanding, so the panel can wait. */
  loaded: boolean
}>

/** What the library can do to either kind of brush. */
export type LibraryStore<Kind> = Readonly<{
  /** Resolves with the new brush's id, so the caller can select it. */
  save(name: string, set: string, brush: Kind): Promise<string>
  /** Replaces a saved brush's definition, leaving its place alone. */
  update(id: string, brush: Kind): Promise<unknown>
  rename(id: string, name: string): Promise<unknown>
  /** Its star goes with it. */
  remove(id: string): Promise<unknown>
  /** Shelves a brush in a set, at a position counted from the top. */
  move(id: string, set: string, index: number): Promise<unknown>
  /** Stars a brush, shipped or saved, or takes its star away. */
  setFavourite(id: string, favourite: boolean): Promise<unknown>
}>

export type BrushLibraryState = LibraryState<Brush> &
  Readonly<{
    textures: readonly StoredTexture[]
    /** Null when this document has never been painted in on this account. */
    lastUsed: LastUsedBrush | null
  }>

export type BrushStore = LibraryStore<Brush> &
  Readonly<{
    /** A React hook: called once, unconditionally, at the top of the panel. */
    useBrushLibrary(documentId?: string): BrushLibraryState
    saveTexture(name: string, texture: GrayscaleTexture): Promise<string>
    /** Remembers the brush and size a document was left with, and the smudge's. */
    recordLastUsed(
      documentId: string,
      brushId: string,
      radius: number,
      smudge?: Smudge
    ): Promise<unknown>
  }>
