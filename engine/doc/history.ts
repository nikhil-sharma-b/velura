import { type DocumentStructure, sameStructure } from "./structure"
import {
  intersectRect,
  type PixelRect,
  TILE_CHANNELS,
  TILE_SIZE,
  type TileCoord,
  tileBounds,
  tileCoordFromKey,
  tileKey,
  tilesCoveringRect,
} from "./tile-grid"
import { createTileStore, isBlank, type TileStore } from "./tile-store"
import type { SceneChange } from "./vector-scene"
import {
  createUndoStack,
  type SurfaceChange,
  type UndoEntry,
  type WetCopy,
} from "./undo-stack"

export type { UndoEntry, WetCopy } from "./undo-stack"

/**
 * What one surface holds right now, as content hashes. History keeps this
 * index in step with every upload, stroke, copy and undo, which makes it the
 * one place that already knows the document's pixels by hash — so persistence
 * reads it rather than keeping a second index of its own (§9.2).
 */
export type SurfaceTileIndex = {
  surfaceId: string
  tiles: { x: number; y: number; hash: string }[]
}

/** Tiles an operation hands over for one surface. */
export type SurfaceFill = {
  surfaceId: string
  tiles: readonly (TileCoord & { texels: Uint16Array })[]
}

/** What one discrete layer operation did to the pixels, if anything. */
export type OperationPixels = {
  /** Surfaces the operation destroyed; their pixels are kept to restore. */
  removed?: readonly string[]
  /** Surfaces the operation filled by copying another's pixels. */
  copied?: readonly { from: string; to: string }[]
  /**
   * Surfaces the operation filled with pixels of its own — a placed image
   * arrives this way. The tiles go on the GPU as part of the step, so taking
   * the step back takes the pixels with it.
   */
  filled?: readonly SurfaceFill[]
  /**
   * Surfaces whose contents the operation decided outright: after this the
   * surface holds exactly these tiles and nothing else. A transformed image
   * needs this and `filled` will not do — a picture moved to the right has to
   * stop being on the left, and a fill only ever adds.
   */
  replaced?: readonly SurfaceFill[]
  /**
   * Surfaces the operation changed on the GPU, to be read back and recorded
   * as they now are. A transformed image arrives this way: the drag drew it
   * with the renderer, so the pixels the step has to remember are the ones on
   * the GPU rather than any the caller is holding (06).
   */
  readback?: readonly { surfaceId: string; region: PixelRect }[]
  /** Canvas the filled or replaced tiles were made for; they are clipped to it. */
  canvas?: { width: number; height: number }
  /**
   * Names a run of adjustments that is one act to the artist. A dragged
   * opacity slider dispatches a command per tick, and thirty steps to undo
   * one drag would bury the stroke underneath it: consecutive operations
   * sharing a key extend the step already on the stack.
   */
  coalesceAs?: string
  /**
   * What the operation did to vector layers' scenes (19), as the commands
   * that did it and the ones that undo it. The scenes are already changed;
   * the step only has to know how to go back and forth.
   */
  scenes?: readonly SceneChange[]
}

/**
 * Puts scene edits into effect, for undo (`inverse`) or redo (`forward`).
 * Called after the step's structure is back, so the layers exist to edit.
 */
export type ApplyScenes = (
  changes: readonly SceneChange[],
  direction: "undo" | "redo"
) => void

/** Texels for one tile, or null where the tile holds nothing at all. */
export type TileWrite = TileCoord & { texels: Uint16Array | null }

/**
 * The pixels an undo entry is about. The document's authoritative pixels live
 * in GPU textures, so history reads and writes them through this rather than
 * through the sparse CPU surfaces, which are only ever an upload source.
 */
export interface SurfaceBridge {
  /**
   * Whole tiles, zero-filled outside the canvas, in the order asked for.
   * They are history's to keep: it stores them as they are.
   */
  readTiles(
    surfaceId: string,
    coords: readonly TileCoord[]
  ): Promise<Uint16Array[]>
  writeTiles(surfaceId: string, tiles: readonly TileWrite[]): void
}

/**
 * The wet fields a fluid stroke's entry is about (D42). They are GPU state
 * and stay there: history asks for a copy, hands one back to be restored,
 * and says when it is done with one. Nothing is read back.
 */
export interface WetBridge {
  /** Copies the wet fields as they now are. */
  capture(): WetCopy
  /** Makes a copy the wet fields of a surface again. */
  restore(copy: WetCopy, surfaceId: string): void
  release(copy: WetCopy): void
}

export interface DocumentHistory {
  /**
   * Notes the pixels a CPU surface was just uploaded with, so the first stroke
   * over them knows what it covered. No readback: these texels are the ones
   * that went to the GPU.
   */
  recordUpload(
    surfaceId: string,
    tiles: readonly (TileCoord & { texels: Uint16Array })[],
    canvas: { width: number; height: number }
  ): void
  /**
   * As `recordUpload`, for tiles read back from where the document is kept.
   * The index moves and the document does not: `onRead` is told, not
   * `onCommit`.
   */
  recordRead(
    surfaceId: string,
    tiles: readonly (TileCoord & { texels: Uint16Array })[],
    canvas: { width: number; height: number }
  ): void
  /**
   * One stroke, one step: reads back what the mark left in `region` (D27).
   * Given the `tiles` its dabs drew into, those are read and no others: a
   * thrown stroke's region is mostly tiles it never reached (live brushes
   * 30).
   */
  recordStroke(
    surfaceId: string,
    region: PixelRect,
    tiles?: readonly TileCoord[]
  ): void
  /**
   * One fluid stroke whose paint is still wet, one step (D42): no tile
   * changed and nothing is read back. The step holds `before`, the wet
   * fields as they were at pen-down, which history now owns. Undo restores
   * it, and redo the copy undo took as it did.
   */
  recordWetStroke(surfaceId: string, before: WetCopy, label?: string): void
  /**
   * Wet paint settled into `region`, one step, recorded as a stroke is. It
   * takes the wet strokes out of history: their copies describe fields that
   * no longer exist.
   */
  recordSettle(
    surfaceId: string,
    region: PixelRect,
    tiles?: readonly TileCoord[]
  ): void
  /** Wet paint went without a tile changing: its strokes go with it. */
  forgetWetStrokes(): void
  /** One discrete layer operation, as the tree before and after it. */
  recordOperation(
    label: string,
    structure: { before: DocumentStructure; after: DocumentStructure },
    options?: OperationPixels
  ): void
  /**
   * Puts a whole stored state on the canvas on trial: every surface named
   * becomes exactly the tiles given, every surface not named is emptied, and
   * the tree moves with them. This is what a version restore point is applied
   * through (§9.4). It is no step until kept, so that looking leaves undo and
   * redo as they were, and both are closed while it is in hand. A step
   * recorded over it keeps it first.
   */
  tryReplacement(
    label: string,
    structure: { before: DocumentStructure; after: DocumentStructure },
    surfaces: readonly {
      surfaceId: string
      tiles: readonly (TileCoord & { texels: Uint16Array })[]
    }[],
    canvas: { width: number; height: number }
  ): void
  /**
   * Makes what is on trial one step, which is then taken back the way a
   * stroke is. As any step, it ends what could be redone.
   */
  keepTrial(): void
  /**
   * Puts back what the trial stands over, leaving undo and redo as they were.
   * Answers false with nothing on trial.
   */
  discardTrial(
    applyStructure: (structure: DocumentStructure) => void,
    applyScenes?: ApplyScenes
  ): Promise<boolean>
  /** Whether something is on trial. */
  trying(): boolean
  undo(
    applyStructure: (structure: DocumentStructure) => void,
    applyScenes?: ApplyScenes
  ): Promise<boolean>
  redo(
    applyStructure: (structure: DocumentStructure) => void,
    applyScenes?: ApplyScenes
  ): Promise<boolean>
  canUndo(): boolean
  canRedo(): boolean
  depth(): number
  /** Steps that can still be taken back, which is where the cursor sits. */
  stepsBack(): number
  /** How many of the steps that can be taken back are wet strokes. */
  wetSteps(): number
  /** Bytes of the wet copies history is holding, which are GPU memory. */
  wetBytes(): number
  /**
   * Waits for every step queued to have been recorded, and not for the store
   * to have put their tiles away. What a step would be is only known then.
   */
  recorded(): Promise<void>
  /** Logical bytes of the tiles history is keeping alive. */
  bytes(): number
  residentBytes(): number
  /** Of what history holds, how much has left memory for the spill device. */
  spilledBytes(): number
  /** Forgets everything: a resize re-tiles the document past recognition. */
  clear(): void
  /**
   * Waits for recording that is still in flight, and for the store to have
   * compressed and spilled what that left it with.
   */
  settle(): Promise<void>
  /**
   * Every surface's tiles by content hash, as of the last recorded step. This
   * is what a document manifest is written from, and the tiles it names are
   * held in `store` until the entries naming them fall off the stack.
   */
  tileIndex(): SurfaceTileIndex[]
  /**
   * The tiles a surface holds anything in, as of the last recorded step. A
   * transparent tile is held by nothing, so a layer erased back to nothing
   * holds no tiles: this is how the list knows it is empty without reading a
   * pixel back to ask.
   */
  occupiedTiles(surfaceId: string): TileCoord[]
  readonly store: TileStore
}

/**
 * Half a gigabyte of tiles, which is a few hundred ordinary strokes and a
 * couple of dozen full-canvas washes. Only the newest of it is uncompressed
 * and only a slice of the rest is in memory at all (D21).
 */
export const DEFAULT_HISTORY_BUDGET_BYTES = 512 * 1024 * 1024
/** Roughly the ten most recent entries' worth of tiles, kept raw. */
export const DEFAULT_HOT_BYTES = 64 * 1024 * 1024
export const DEFAULT_WARM_BYTES = 128 * 1024 * 1024
/**
 * GPU memory for wet strokes' copies. A copy is the wet tiles' fields and no
 * more, some 400 KB a tile: ten strokes over a wash at the wet tile limit,
 * and hundreds over an ordinary one.
 */
export const DEFAULT_WET_BUDGET_BYTES = 256 * 1024 * 1024

const TILE_VALUES = TILE_SIZE * TILE_SIZE * TILE_CHANNELS

/**
 * A tile as the GPU holds it: the part of it outside the canvas was never
 * written and reads back as zero, so a CPU tile has to be clipped the same way
 * before its hash can be compared with one taken from a readback.
 */
function clipTile(
  texels: Uint16Array,
  coord: TileCoord,
  canvas: { width: number; height: number }
): Uint16Array {
  const bounds = tileBounds(coord)
  const visible = intersectRect(bounds, {
    x: 0,
    y: 0,
    width: canvas.width,
    height: canvas.height,
  })
  if (!visible) return new Uint16Array(TILE_VALUES)
  if (visible.width === TILE_SIZE && visible.height === TILE_SIZE) return texels
  const clipped = new Uint16Array(TILE_VALUES)
  for (let y = 0; y < visible.height; y++) {
    const row = y * TILE_SIZE * TILE_CHANNELS
    clipped.set(texels.subarray(row, row + visible.width * TILE_CHANNELS), row)
  }
  return clipped
}

export function createDocumentHistory(options: {
  bridge: SurfaceBridge
  store?: TileStore
  budgetBytes?: number
  /** The wet fields, where fluid strokes are painted; none are recorded without. */
  wet?: WetBridge
  wetBudgetBytes?: number
  /** Told whenever undoing or redoing becomes possible or stops being. */
  onChange?: () => void
  /**
   * Told when recording fails. A step that cannot be recorded is a step the
   * artist cannot take back, which they have to be told about rather than
   * discover by pressing undo and watching the wrong thing happen.
   */
  onError?: (error: unknown) => void
  /**
   * Told whenever the tile index moved: a stroke recorded, an operation, an
   * upload, an undo. Persistence hangs off this rather than off the pen, so
   * every route a pixel takes into the document is a route to disk.
   */
  onCommit?: () => void
  /**
   * Told when the index moved only because stored tiles were read back: there
   * is more of the document to show, and nothing to save or send.
   */
  onRead?: () => void
}): DocumentHistory {
  const { bridge } = options
  const store =
    options.store ??
    createTileStore({
      hotBytes: DEFAULT_HOT_BYTES,
      warmBytes: DEFAULT_WARM_BYTES,
    })
  const stack = createUndoStack({
    store,
    budgetBytes: options.budgetBytes ?? DEFAULT_HISTORY_BUDGET_BYTES,
    wetBudgetBytes: options.wetBudgetBytes ?? DEFAULT_WET_BUDGET_BYTES,
    releaseWet: (copy) => options.wet?.release(copy),
  })
  /**
   * What each surface holds right now, by tile. This is the "before" half of
   * the next entry, and keeping it is what makes a stroke cost one readback
   * instead of two.
   */
  const index = new Map<string, Map<string, string>>()
  /**
   * The replacement on the canvas that is no step yet. It claims the tiles of
   * both its sides, as the stack does for a step.
   */
  let trial: UndoEntry | undefined
  /** Recording is serialized: a readback must not overtake the step after it. */
  let queue: Promise<void> = Promise.resolve()
  /**
   * Bumped by `clear`. Recording queued before a clear describes a document
   * that is gone: landing it would put that document's surfaces back in the
   * index, under ids the tree that replaced it does not have.
   */
  let generation = 0

  function enqueue(
    work: (stillCurrent: () => boolean) => void | Promise<void>,
    /** Run in its place where the document has gone by the time it is due. */
    outlived?: () => void
  ) {
    const queuedIn = generation
    const stillCurrent = () => queuedIn === generation
    queue = queue
      .then(() => (stillCurrent() ? work(stillCurrent) : outlived?.()))
      // A step of a document that is gone was not going to be recorded, so
      // failing to is nothing to tell the artist: its store's worker goes
      // with it, and takes what it was hashing along.
      .catch((error) => {
        if (stillCurrent()) options.onError?.(error)
      })
  }

  /** Puts in the index what a surface was just given from the CPU. */
  function noteTiles(
    surfaceId: string,
    tiles: readonly (TileCoord & { texels: Uint16Array })[],
    canvas: { width: number; height: number }
  ) {
    for (const tile of tiles) {
      const clipped = clipTile(tile.texels, tile, canvas)
      const key = tileKey(tile.x, tile.y)
      setTile(surfaceId, key, isBlank(clipped) ? undefined : store.put(clipped))
    }
  }

  function tilesOf(surfaceId: string): Map<string, string> {
    const existing = index.get(surfaceId)
    if (existing) return existing
    const created = new Map<string, string>()
    index.set(surfaceId, created)
    return created
  }

  /** Moves the index onto `hash`, whose reference it takes over. */
  function setTile(surfaceId: string, key: string, hash: string | undefined) {
    const tiles = tilesOf(surfaceId)
    const previous = tiles.get(key)
    if (previous === hash) {
      if (hash) store.release(hash)
      return
    }
    if (previous) store.release(previous)
    if (hash) tiles.set(key, hash)
    else tiles.delete(key)
  }

  /**
   * A command that left the document exactly as it found it is not a step: a
   * slider nudged back to where it started must not cost an undo.
   */
  function isEmpty(entry: UndoEntry) {
    return (
      entry.surfaces.every((surface) => surface.tiles.length === 0) &&
      !entry.scenes?.some((change) => change.forward.length > 0) &&
      (!entry.structure ||
        sameStructure(entry.structure.before, entry.structure.after))
    )
  }

  /**
   * Pushes a step and lets go of the references recording was holding on the
   * pixels it displaced. The stack takes its own on the way in, so a tile the
   * document no longer shows survives exactly as long as a step names it.
   */
  function pushEntry(entry: UndoEntry) {
    const empty = isEmpty(entry)
    if (!empty) {
      // What was recorded over a trial is on top of it: it is the document.
      keepTrial()
      stack.push(entry)
    }
    for (const surface of entry.surfaces)
      for (const tile of surface.tiles)
        if (tile.before) store.release(tile.before)
    if (!empty) {
      options.onChange?.()
      options.onCommit?.()
    }
  }

  /** Lets go of the claims a trial holds on its tiles. */
  function releaseTrial(entry: UndoEntry) {
    for (const surface of entry.surfaces)
      for (const tile of surface.tiles) {
        if (tile.before) store.release(tile.before)
        if (tile.after) store.release(tile.after)
      }
  }

  function keepTrial() {
    const entry = trial
    if (!entry) return
    trial = undefined
    // Before the claims are let go: the stack takes its own on the way in.
    if (!isEmpty(entry)) stack.push(entry)
    releaseTrial(entry)
    options.onChange?.()
  }

  /** Every tile a surface currently holds, as an entry that empties it. */
  function captureRemoval(surfaceId: string): SurfaceChange {
    const tiles = index.get(surfaceId)
    const changes = [...(tiles?.entries() ?? [])].map(([key, hash]) => {
      // The entry needs its own claim on pixels the index is about to drop.
      store.retain(hash)
      return { ...tileCoordFromKey(key), before: hash }
    })
    for (const [key] of tiles ?? []) setTile(surfaceId, key, undefined)
    index.delete(surfaceId)
    return { surfaceId, tiles: changes }
  }

  /** Tiles becoming a surface's own, as the step that put them there. */
  function captureFill(
    surfaceId: string,
    tiles: readonly (TileCoord & { texels: Uint16Array })[],
    canvas: { width: number; height: number }
  ): SurfaceChange {
    const current = index.get(surfaceId)
    const changes = tiles.flatMap((tile) => {
      const clipped = clipTile(tile.texels, tile, canvas)
      if (isBlank(clipped)) return []
      const key = tileKey(tile.x, tile.y)
      const before = current?.get(key)
      const after = store.put(clipped)
      if (before === after) {
        store.release(after)
        return []
      }
      if (before) store.retain(before)
      setTile(surfaceId, key, after)
      return [{ x: tile.x, y: tile.y, before, after }]
    })
    return { surfaceId, tiles: changes }
  }

  function captureCopy(from: string, to: string): SurfaceChange {
    const source = index.get(from)
    const changes = [...(source?.entries() ?? [])].map(([key, hash]) => {
      // The copy's index needs a claim of its own on the source's pixels.
      store.retain(hash)
      setTile(to, key, hash)
      return { ...tileCoordFromKey(key), after: hash }
    })
    return { surfaceId: to, tiles: changes }
  }

  /**
   * What tiles of a surface hold now, as the step that put them there.
   *
   * The pixels are read back off the GPU rather than handed over, which is
   * what a stroke needs — the mark was drawn there, not computed here — and
   * what a committed image transform needs for the same reason. Answers
   * nothing where the document was replaced during the readback.
   */
  async function captureReadback(
    surfaceId: string,
    coords: readonly TileCoord[],
    stillCurrent: () => boolean
  ): Promise<SurfaceChange | undefined> {
    if (coords.length === 0) return undefined
    // Hashed before anything is stored, and not here: a thrown stroke reads
    // back hundreds of tiles, and going over every byte of them on this
    // thread is frames of the stroke after it (live brushes 28).
    const { tiles: texels, hashes } = await store.digest(
      await bridge.readTiles(surfaceId, coords)
    )
    // The readback is a wait, and the document may have been replaced
    // during it.
    if (!stillCurrent()) return undefined
    const tiles = coords.flatMap((coord, position) => {
      const key = tileKey(coord.x, coord.y)
      const before = index.get(surfaceId)?.get(key)
      const hash = hashes[position]
      const after = hash ? store.adopt(texels[position], hash) : undefined
      if (before === after) {
        if (after) store.release(after)
        return []
      }
      if (before) store.retain(before)
      setTile(surfaceId, key, after)
      return [{ x: coord.x, y: coord.y, before, after }]
    })
    return { surfaceId, tiles }
  }

  /**
   * A surface becoming exactly the tiles given: the ones named are written,
   * and every tile it held that they do not name is emptied. Content
   * addressing does the diffing, so a picture nudged one pixel costs the
   * tiles that actually changed rather than the whole picture.
   */
  function captureReplace(
    surfaceId: string,
    replacement: readonly (TileCoord & { texels: Uint16Array })[],
    canvas: { width: number; height: number }
  ): SurfaceChange {
    const current = index.get(surfaceId)
    const tiles: SurfaceChange["tiles"] = []
    const wanted = new Set<string>()
    for (const tile of replacement) {
      const key = tileKey(tile.x, tile.y)
      wanted.add(key)
      const clipped = clipTile(tile.texels, tile, canvas)
      const before = current?.get(key)
      const after = isBlank(clipped) ? undefined : store.put(clipped)
      if (before === after) {
        if (after) store.release(after)
        continue
      }
      if (before) store.retain(before)
      setTile(surfaceId, key, after)
      tiles.push({ x: tile.x, y: tile.y, before, after })
    }
    // What the surface holds that the replacement does not name is what the
    // operation took away: the pixels a picture left behind when it moved.
    for (const [key, hash] of [...(current ?? [])]) {
      if (wanted.has(key)) continue
      store.retain(hash)
      tiles.push({ ...tileCoordFromKey(key), before: hash })
      setTile(surfaceId, key, undefined)
    }
    return { surfaceId, tiles }
  }

  /**
   * Puts an entry's pixels on the GPU, leaving the index alone. A surface's
   * tiles are asked for together rather than one after another: at the
   * deepest tier each is a file read and an inflate, and a wash across the
   * canvas is hundreds of them. Serially, that is what would make a deep undo
   * feel slow.
   */
  async function writePixels(entry: UndoEntry, side: "before" | "after") {
    for (const surface of entry.surfaces) {
      const writes: TileWrite[] = await Promise.all(
        surface.tiles.map(async (tile) => ({
          x: tile.x,
          y: tile.y,
          texels: tile[side] ? await store.get(tile[side]!) : null,
        }))
      )
      if (writes.length > 0) bridge.writeTiles(surface.surfaceId, writes)
    }
  }

  /** Moves the index onto an entry's pixels, and puts them on the GPU. */
  async function applyPixels(entry: UndoEntry, side: "before" | "after") {
    for (const surface of entry.surfaces)
      for (const tile of surface.tiles) {
        const hash = tile[side]
        if (hash) store.retain(hash)
        setTile(surface.surfaceId, tileKey(tile.x, tile.y), hash)
      }
    await writePixels(entry, side)
  }

  /**
   * Waits for every step queued to have been recorded, and not for the store
   * to have put their tiles away. Undo and redo wait on this alone: a step's
   * tiles are whole from the moment they are stored, and compressing a thrown
   * stroke's is two seconds an undo would spend waiting for tiles it is about
   * to ask for raw (live brushes 32).
   */
  async function recorded() {
    let pending = queue
    // Recording can queue more recording: a stroke's pen-up lands on a frame
    // of its own. Undo acts the moment this returns, and popping past a step
    // still being recorded leaves that step's pixels on a layer the tree no
    // longer has.
    while (true) {
      await pending
      if (pending === queue) break
      pending = queue
    }
  }

  return {
    store,
    recordUpload(surfaceId, tiles, canvas) {
      enqueue(() => {
        noteTiles(surfaceId, tiles, canvas)
        options.onCommit?.()
      })
    },
    recordRead(surfaceId, tiles, canvas) {
      enqueue(() => {
        noteTiles(surfaceId, tiles, canvas)
        options.onRead?.()
      })
    },
    recordStroke(surfaceId, region, tiles) {
      enqueue(async (stillCurrent) => {
        const change = await captureReadback(
          surfaceId,
          tiles ?? tilesCoveringRect(region),
          stillCurrent
        )
        if (!change) return
        pushEntry({ label: "stroke", surfaces: [change] })
      })
    },
    recordWetStroke(surfaceId, before, label = "fluid stroke") {
      if (!options.wet)
        throw new Error("A wet stroke needs the wet fields to restore it to.")
      enqueue(
        () => {
          keepTrial()
          stack.push({
            label,
            surfaces: [],
            wet: { surfaceId, before },
          })
          // No commit: the document's pixels are what they were.
          options.onChange?.()
          // A copy no step came to hold is still history's to let go.
        },
        () => options.wet?.release(before)
      )
    },
    recordSettle(surfaceId, region, tiles) {
      enqueue(async (stillCurrent) => {
        const change = await captureReadback(
          surfaceId,
          tiles ?? tilesCoveringRect(region),
          stillCurrent
        )
        if (!change) return
        // With the step that replaces them, so undo is never seen to close
        // between the two.
        const dropped = stack.dropWet()
        const steps = stack.depth()
        pushEntry({ label: "settle", surfaces: [change] })
        if (dropped && stack.depth() === steps) options.onChange?.()
      })
    },
    forgetWetStrokes() {
      enqueue(() => {
        if (stack.dropWet()) options.onChange?.()
      })
    },
    tryReplacement(label, structure, surfaces, canvas) {
      enqueue(async (stillCurrent) => {
        keepTrial()
        const named = new Set(surfaces.map((surface) => surface.surfaceId))
        // A surface the stored state does not have is not left as it was:
        // "how the document looked then" has to mean the layers too, or a
        // restore would leave later work stranded on a layer of its own.
        const changes: SurfaceChange[] = [...index.keys()]
          .filter((surfaceId) => !named.has(surfaceId))
          .map(captureRemoval)

        for (const surface of surfaces)
          changes.push(captureReplace(surface.surfaceId, surface.tiles, canvas))

        const entry: UndoEntry = { label, surfaces: changes, structure }
        // The index is already where the entry says it should be, so only the
        // GPU needs telling.
        await writePixels(entry, "after")
        // Recording holds the side displaced; the trial holds the other too.
        for (const surface of changes)
          for (const tile of surface.tiles)
            if (tile.after) store.retain(tile.after)
        if (!stillCurrent()) return releaseTrial(entry)
        trial = entry
        options.onChange?.()
        options.onCommit?.()
      })
    },
    recordOperation(label, structure, operation) {
      enqueue(async (stillCurrent) => {
        const canvas = operation?.canvas
        const written = [
          ...(operation?.filled ?? []).map((surface) => {
            if (!canvas)
              throw new Error("Filled surfaces need the canvas they belong to.")
            return captureFill(surface.surfaceId, surface.tiles, canvas)
          }),
          ...(operation?.replaced ?? []).map((surface) => {
            if (!canvas)
              throw new Error(
                "Replaced surfaces need the canvas they belong to."
              )
            return captureReplace(surface.surfaceId, surface.tiles, canvas)
          }),
        ]
        // Read back before the index moves under it: these pixels are already
        // on the GPU, so the step is what they now are against what the index
        // still says they were.
        const read: SurfaceChange[] = []
        for (const surface of operation?.readback ?? []) {
          const change = await captureReadback(
            surface.surfaceId,
            tilesCoveringRect(surface.region),
            stillCurrent
          )
          if (!change) return
          read.push(change)
        }
        const surfaces = [
          ...(operation?.removed ?? []).map(captureRemoval),
          ...(operation?.copied ?? []).map(({ from, to }) =>
            captureCopy(from, to)
          ),
          ...written,
          ...read,
        ]
        // The index already names these pixels; only the GPU needs telling.
        if (written.length > 0)
          await writePixels({ label, surfaces: written }, "after")
        const key = operation?.coalesceAs
        const scenes = operation?.scenes?.length ? operation.scenes : undefined
        // Extending the step in place keeps the state it started from, which
        // is where undoing the whole run has to land.
        if (
          key &&
          !trial &&
          surfaces.length === 0 &&
          stack.extendTop(key, structure.after, scenes)
        )
          return
        pushEntry({
          label,
          surfaces,
          structure,
          coalesceAs: key,
          ...(scenes ? { scenes } : {}),
        })
      })
    },
    keepTrial,
    async discardTrial(applyStructure, applyScenes) {
      await recorded()
      const entry = trial
      if (!entry) return false
      trial = undefined
      if (entry.structure) applyStructure(entry.structure.before)
      if (entry.scenes) applyScenes?.(entry.scenes, "undo")
      await applyPixels(entry, "before")
      releaseTrial(entry)
      options.onChange?.()
      options.onCommit?.()
      return true
    },
    trying: () => !!trial,
    async undo(applyStructure, applyScenes) {
      await recorded()
      if (trial) return false
      const entry = stack.undo()
      if (!entry) return false
      if (entry.wet) {
        // The fields as they are, for redo, before they are what they were.
        const after = options.wet!.capture()
        options.wet!.restore(entry.wet.before, entry.wet.surfaceId)
        stack.keepWetAfter(entry, after)
        options.onChange?.()
        return true
      }
      if (entry.structure) applyStructure(entry.structure.before)
      if (entry.scenes) applyScenes?.(entry.scenes, "undo")
      await applyPixels(entry, "before")
      options.onChange?.()
      options.onCommit?.()
      return true
    },
    async redo(applyStructure, applyScenes) {
      await recorded()
      if (trial) return false
      const entry = stack.redo()
      if (!entry) return false
      if (entry.wet) {
        if (entry.wet.after)
          options.wet!.restore(entry.wet.after, entry.wet.surfaceId)
        options.onChange?.()
        return true
      }
      if (entry.structure) applyStructure(entry.structure.after)
      if (entry.scenes) applyScenes?.(entry.scenes, "redo")
      await applyPixels(entry, "after")
      options.onChange?.()
      options.onCommit?.()
      return true
    },
    tileIndex: () =>
      [...index].map(([surfaceId, tiles]) => ({
        surfaceId,
        tiles: [...tiles].map(([key, hash]) => ({
          ...tileCoordFromKey(key),
          hash,
        })),
      })),
    occupiedTiles: (surfaceId) =>
      [...(index.get(surfaceId)?.keys() ?? [])].map(tileCoordFromKey),
    canUndo: () => !trial && stack.canUndo(),
    canRedo: () => !trial && stack.canRedo(),
    depth: () => stack.depth(),
    stepsBack: () => stack.stepsBack(),
    wetSteps: () => stack.wetSteps(),
    wetBytes: () => stack.wetBytes(),
    recorded,
    bytes: () => stack.bytes(),
    residentBytes: () => store.residentBytes(),
    spilledBytes: () => store.spilledBytes(),
    clear() {
      generation++
      stack.clear()
      if (trial) releaseTrial(trial)
      trial = undefined
      for (const [surfaceId, tiles] of index)
        for (const [key] of tiles) setTile(surfaceId, key, undefined)
      index.clear()
      options.onChange?.()
    },
    async settle() {
      let pending = queue
      // Recording can queue more recording, and so can anything that runs
      // while the store settles — a stroke's pen-up lands on a frame of its
      // own. The queue is looked at last, after every wait.
      while (true) {
        await pending
        await store.settle()
        if (pending === queue) break
        pending = queue
      }
    },
  }
}
