import { describe, expect, test } from "bun:test"
import {
  createDocumentHistory,
  type SurfaceBridge,
} from "../../engine/doc/history"
import {
  TILE_CHANNELS,
  TILE_SIZE,
  type TileCoord,
  tileKey,
} from "../../engine/doc/tile-grid"
import {
  createInlineTileWork,
  createMemorySpill,
  createTileStore,
  type TileStore,
} from "../../engine/doc/tile-store"
import {
  captureStructure,
  structureSurfaceIds,
} from "../../engine/doc/structure"
import {
  addLayer,
  createDocument,
  removeLayer,
  setLayer,
} from "../../engine/doc/document"

const TILE_VALUES = TILE_SIZE * TILE_SIZE * TILE_CHANNELS
const TILE_BYTES = TILE_VALUES * 2
const CANVAS = { width: TILE_SIZE * 2, height: TILE_SIZE }

/** A stand-in for the GPU's textures: whole tiles, by surface. */
function createFakeSurfaces() {
  const surfaces = new Map<string, Map<string, Uint16Array>>()
  const tiles = (id: string) => {
    const existing = surfaces.get(id)
    if (existing) return existing
    const created = new Map<string, Uint16Array>()
    surfaces.set(id, created)
    return created
  }
  const bridge: SurfaceBridge = {
    async readTiles(surfaceId, coords) {
      const held = tiles(surfaceId)
      return coords.map(
        (coord) =>
          held.get(tileKey(coord.x, coord.y)) ?? new Uint16Array(TILE_VALUES)
      )
    },
    writeTiles(surfaceId, writes) {
      const held = tiles(surfaceId)
      for (const write of writes) {
        const key = tileKey(write.x, write.y)
        if (write.texels) held.set(key, new Uint16Array(write.texels))
        else held.delete(key)
      }
    },
  }
  return {
    bridge,
    /** Paints a recognisable value across one whole tile. */
    paint(surfaceId: string, coord: TileCoord, value: number) {
      const texels = new Uint16Array(TILE_VALUES).fill(value)
      tiles(surfaceId).set(tileKey(coord.x, coord.y), texels)
    },
    read(surfaceId: string, coord: TileCoord) {
      return tiles(surfaceId).get(tileKey(coord.x, coord.y)) ?? null
    },
  }
}

const wholeTile = (coord: TileCoord) => ({
  x: coord.x * TILE_SIZE,
  y: coord.y * TILE_SIZE,
  width: TILE_SIZE,
  height: TILE_SIZE,
})

const ORIGIN = { x: 0, y: 0 }

function setup(budgetBytes?: number) {
  const surfaces = createFakeSurfaces()
  const history = createDocumentHistory({
    bridge: surfaces.bridge,
    budgetBytes,
    // Deflated tiles are a fraction of a raw one, so the compressed pool is
    // sized in its own terms: small enough that a short session reaches disk.
    store: createTileStore({
      hotBytes: TILE_BYTES * 2,
      warmBytes: 64 * 1024,
      spill: createMemorySpill(),
    }),
  })
  return { ...surfaces, history }
}

/** One stroke over one tile, as the engine records it on pen-up. */
async function stroke(
  fixture: ReturnType<typeof setup>,
  value: number,
  coord: TileCoord = ORIGIN,
  surfaceId = "layer"
) {
  fixture.paint(surfaceId, coord, value)
  fixture.history.recordStroke(surfaceId, wholeTile(coord))
  await fixture.history.settle()
}

const noStructure = () => {
  throw new Error("This step should not have restored a structure.")
}

describe("a stroke that says which tiles it drew into", () => {
  /** The fixture, with every tile asked of the bridge written down. */
  function watched() {
    const fixture = setup()
    const asked: TileCoord[][] = []
    const { readTiles } = fixture.bridge
    fixture.bridge.readTiles = (surfaceId, coords) => {
      asked.push([...coords])
      return readTiles(surfaceId, coords)
    }
    return { fixture, asked }
  }
  const BOX = { x: 0, y: 0, width: TILE_SIZE * 3, height: TILE_SIZE * 3 }

  test("reads back those tiles and no others of its bounding box", async () => {
    const { fixture, asked } = watched()
    const drawn = [
      { x: 0, y: 0 },
      { x: 2, y: 2 },
    ]
    for (const coord of drawn) fixture.paint("layer", coord, 7)
    fixture.history.recordStroke("layer", BOX, drawn)
    await fixture.history.settle()
    expect(asked).toEqual([drawn])
    expect(fixture.history.occupiedTiles("layer")).toEqual(drawn)
  })

  test("is taken back and put back as any stroke is", async () => {
    const { fixture } = watched()
    const drawn = [
      { x: 0, y: 0 },
      { x: 2, y: 2 },
    ]
    for (const coord of drawn) fixture.paint("layer", coord, 7)
    fixture.history.recordStroke("layer", BOX, drawn)
    await fixture.history.settle()
    await fixture.history.undo(noStructure)
    for (const coord of drawn) expect(fixture.read("layer", coord)).toBeNull()
    await fixture.history.redo(noStructure)
    for (const coord of drawn)
      expect(fixture.read("layer", coord)).toEqual(
        new Uint16Array(TILE_VALUES).fill(7)
      )
  })

  test("with none named, the stroke asks for nothing and is no step", async () => {
    const { fixture, asked } = watched()
    fixture.history.recordStroke("layer", BOX, [])
    await fixture.history.settle()
    expect(asked).toEqual([])
    expect(fixture.history.canUndo()).toBe(false)
  })

  test("without the tiles, the region's are read as before", async () => {
    const { fixture, asked } = watched()
    fixture.history.recordStroke("layer", wholeTile({ x: 1, y: 0 }))
    await fixture.history.settle()
    expect(asked).toEqual([[{ x: 1, y: 0 }]])
  })
})

describe("which tiles a surface still holds", () => {
  test("follows painting, erasing back to nothing, and undo", async () => {
    const fixture = setup()
    expect(fixture.history.occupiedTiles("layer")).toEqual([])
    await stroke(fixture, 1, { x: 0, y: 0 })
    await stroke(fixture, 1, { x: 1, y: 0 })
    expect(fixture.history.occupiedTiles("layer")).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ])
    // Erased: the tile is transparent again, and so held by nothing.
    await stroke(fixture, 0, { x: 1, y: 0 })
    expect(fixture.history.occupiedTiles("layer")).toEqual([{ x: 0, y: 0 }])
    await stroke(fixture, 0, { x: 0, y: 0 })
    expect(fixture.history.occupiedTiles("layer")).toEqual([])
    await fixture.history.undo(noStructure)
    expect(fixture.history.occupiedTiles("layer")).toEqual([{ x: 0, y: 0 }])
  })
})

describe("recording strokes", () => {
  test("nothing to undo before anything is painted", () => {
    const { history } = setup()
    expect(history.canUndo()).toBe(false)
  })

  test("one stroke is one step, and undoing it restores the pixels", async () => {
    const fixture = setup()
    await stroke(fixture, 1)
    await stroke(fixture, 2)
    expect(fixture.history.depth()).toBe(2)

    await fixture.history.undo(noStructure)
    expect(fixture.read("layer", ORIGIN)![0]).toBe(1)
    await fixture.history.undo(noStructure)
    // Before the first stroke the tile held nothing at all.
    expect(fixture.read("layer", ORIGIN)).toBeNull()
    expect(fixture.history.canUndo()).toBe(false)
  })

  test("redo puts the stroke back", async () => {
    const fixture = setup()
    await stroke(fixture, 1)
    await stroke(fixture, 2)
    await fixture.history.undo(noStructure)
    await fixture.history.undo(noStructure)
    expect(fixture.history.canRedo()).toBe(true)
    await fixture.history.redo(noStructure)
    expect(fixture.read("layer", ORIGIN)![0]).toBe(1)
    await fixture.history.redo(noStructure)
    expect(fixture.read("layer", ORIGIN)![0]).toBe(2)
    expect(fixture.history.canRedo()).toBe(false)
  })

  test("a stroke that changed nothing is not a step", async () => {
    const fixture = setup()
    await stroke(fixture, 1)
    fixture.history.recordStroke("layer", wholeTile(ORIGIN))
    await fixture.history.settle()
    expect(fixture.history.depth()).toBe(1)
  })

  test("only the tiles the mark touched are held", async () => {
    const fixture = setup()
    await stroke(fixture, 1, ORIGIN)
    await stroke(fixture, 1, { x: 1, y: 0 })
    // Identical pixels in two tiles are one stored tile (content addressing).
    expect(fixture.history.bytes()).toBe(TILE_BYTES)
  })

  test("uploaded pixels are what the first stroke is measured against", async () => {
    const fixture = setup()
    const seeded = new Uint16Array(TILE_VALUES).fill(7)
    fixture.bridge.writeTiles("layer", [{ ...ORIGIN, texels: seeded }])
    fixture.history.recordUpload(
      "layer",
      [{ ...ORIGIN, texels: seeded }],
      CANVAS
    )
    await stroke(fixture, 9)
    await fixture.history.undo(noStructure)
    expect(fixture.read("layer", ORIGIN)![0]).toBe(7)
  })

  test("painting after an undo drops what was undone", async () => {
    const fixture = setup()
    await stroke(fixture, 1)
    await stroke(fixture, 2)
    await fixture.history.undo(noStructure)
    await stroke(fixture, 3)
    expect(fixture.history.canRedo()).toBe(false)
    await fixture.history.undo(noStructure)
    expect(fixture.read("layer", ORIGIN)![0]).toBe(1)
  })
})

describe("undo while the store is still putting a stroke away", () => {
  /** History over a store whose compression waits to be let through. */
  function held() {
    const surfaces = createFakeSurfaces()
    const inline = createInlineTileWork()
    let open = Promise.resolve()
    let release = () => {}
    const history = createDocumentHistory({
      bridge: surfaces.bridge,
      store: createTileStore({
        hotBytes: 0,
        warmBytes: TILE_BYTES * 8,
        work: {
          ...inline,
          deflate: async (bytes) => {
            await open
            return inline.deflate(bytes)
          },
        },
      }),
    })
    return {
      ...surfaces,
      history,
      hold() {
        open = new Promise((resolve) => (release = resolve))
      },
      release: () => release(),
    }
  }

  test("takes the stroke back and puts it back without waiting for compression", async () => {
    const fixture = held()
    await stroke(fixture, 1)
    fixture.hold()
    fixture.paint("layer", ORIGIN, 2)
    fixture.history.recordStroke("layer", wholeTile(ORIGIN))

    expect(await fixture.history.undo(noStructure)).toBe(true)
    expect(fixture.read("layer", ORIGIN)).toEqual(
      new Uint16Array(TILE_VALUES).fill(1)
    )
    expect(await fixture.history.redo(noStructure)).toBe(true)
    expect(fixture.read("layer", ORIGIN)).toEqual(
      new Uint16Array(TILE_VALUES).fill(2)
    )

    fixture.release()
    await fixture.history.settle()
    expect(fixture.read("layer", ORIGIN)).toEqual(
      new Uint16Array(TILE_VALUES).fill(2)
    )
  })
})

describe("recording layer operations", () => {
  test("an operation restores the tree it was performed on", async () => {
    const { history } = setup()
    const doc = createDocument({ width: 512, height: 512 })
    const before = captureStructure(doc)
    const added = addLayer(doc)
    history.recordOperation("add layer", {
      before,
      after: captureStructure(doc),
    })
    await history.settle()
    let restored: string[] = []
    await history.undo((structure) => {
      restored = structure.layers.map((node) => node.id)
    })
    expect(restored).not.toContain(added)
    await history.redo((structure) => {
      restored = structure.layers.map((node) => node.id)
    })
    expect(restored).toContain(added)
  })

  test("a removed layer's pixels come back with it", async () => {
    const fixture = setup()
    const doc = createDocument({ width: 512, height: 512 })
    const removable = addLayer(doc)
    fixture.paint(removable, ORIGIN, 5)
    fixture.history.recordStroke(removable, wholeTile(ORIGIN))
    await fixture.history.settle()

    const before = captureStructure(doc)
    removeLayer(doc, removable)
    fixture.bridge.writeTiles(removable, [{ ...ORIGIN, texels: null }])
    fixture.history.recordOperation(
      "remove layer",
      { before, after: captureStructure(doc) },
      { removed: [removable] }
    )
    await fixture.history.settle()
    expect(fixture.read(removable, ORIGIN)).toBeNull()

    await fixture.history.undo(() => {})
    expect(fixture.read(removable, ORIGIN)![0]).toBe(5)
    await fixture.history.redo(() => {})
    expect(fixture.read(removable, ORIGIN)).toBeNull()
  })

  test("a placed image's pixels arrive with the layer and leave with it", async () => {
    const fixture = setup()
    const doc = createDocument({ width: 512, height: 512 })
    const before = captureStructure(doc)
    const placed = addLayer(doc)
    fixture.history.recordOperation(
      "place image",
      { before, after: captureStructure(doc) },
      {
        filled: [
          {
            surfaceId: placed,
            tiles: [
              { ...ORIGIN, texels: new Uint16Array(TILE_VALUES).fill(7) },
            ],
          },
        ],
        canvas: { width: 512, height: 512 },
      }
    )
    await fixture.history.settle()
    // Recording is what puts the image on the surface: the caller hands over
    // texels, never writing them itself, so one step owns both halves.
    expect(fixture.read(placed, ORIGIN)![0]).toBe(7)
    expect(
      fixture.history
        .tileIndex()
        .find((surface) => surface.surfaceId === placed)!.tiles
    ).toHaveLength(1)

    await fixture.history.undo(() => {})
    expect(fixture.read(placed, ORIGIN)).toBeNull()
    await fixture.history.redo(() => {})
    expect(fixture.read(placed, ORIGIN)![0]).toBe(7)
  })

  test("a transformed image leaves nothing behind where it used to be", async () => {
    // What a move actually is: the picture is rendered afresh at the new
    // placement, and the tiles it no longer covers have to stop holding it.
    // A fill would only add, and the picture would be in both places.
    const fixture = setup()
    const doc = createDocument({ width: 512, height: 512 })
    const before = captureStructure(doc)
    const placed = addLayer(doc)
    const canvas = { width: 512, height: 512 }
    const filled = captureStructure(doc)
    fixture.history.recordOperation(
      "place image",
      { before, after: filled },
      {
        filled: [
          {
            surfaceId: placed,
            tiles: [
              { ...ORIGIN, texels: new Uint16Array(TILE_VALUES).fill(7) },
            ],
          },
        ],
        canvas,
      }
    )
    await fixture.history.settle()

    setLayer(doc, placed, { name: "moved" })
    fixture.history.recordOperation(
      "transform image",
      { before: filled, after: captureStructure(doc) },
      {
        replaced: [
          {
            surfaceId: placed,
            tiles: [
              {
                x: 1,
                y: 0,
                texels: new Uint16Array(TILE_VALUES).fill(7),
              },
            ],
          },
        ],
        canvas,
      }
    )
    await fixture.history.settle()
    expect(fixture.read(placed, ORIGIN)).toBeNull()
    expect(fixture.read(placed, { x: 1, y: 0 })![0]).toBe(7)
    expect(fixture.history.occupiedTiles(placed)).toEqual([{ x: 1, y: 0 }])

    // One step back, and the picture is where it was: the pixels came with
    // the placement rather than being left for a second undo to find.
    await fixture.history.undo(() => {})
    expect(fixture.read(placed, ORIGIN)![0]).toBe(7)
    expect(fixture.read(placed, { x: 1, y: 0 })).toBeNull()
  })

  test("an operation that changed nothing is not a step", async () => {
    const { history } = setup()
    const doc = createDocument({ width: 512, height: 512 })
    const before = captureStructure(doc)
    history.recordOperation("layer settings", {
      before,
      after: captureStructure(doc),
    })
    await history.settle()
    expect(history.canUndo()).toBe(false)
  })

  test("a run of adjustments to one setting is one step", async () => {
    const { history } = setup()
    const doc = createDocument({ width: 512, height: 512 })
    const start = captureStructure(doc)
    // What a dragged opacity slider sends: a command per tick.
    for (const opacity of [0.8, 0.6, 0.4, 0.2]) {
      const before = captureStructure(doc)
      setLayer(doc, doc.activeLayerId, { opacity })
      history.recordOperation(
        "layer settings",
        { before, after: captureStructure(doc) },
        { coalesceAs: `${doc.activeLayerId}:opacity` }
      )
    }
    await history.settle()
    expect(history.depth()).toBe(1)

    let restored = start
    await history.undo((structure) => {
      restored = structure
    })
    // One undo lands where the drag started, not one tick back into it.
    expect(restored.layers[0].opacity).toBe(1)
    await history.redo((structure) => {
      restored = structure
    })
    expect(restored.layers[0].opacity).toBe(0.2)
  })

  test("a different setting starts a step of its own", async () => {
    const { history } = setup()
    const doc = createDocument({ width: 512, height: 512 })
    for (const patch of [{ opacity: 0.5 }, { name: "Sky" }]) {
      const before = captureStructure(doc)
      setLayer(doc, doc.activeLayerId, patch)
      history.recordOperation(
        "layer settings",
        { before, after: captureStructure(doc) },
        {
          coalesceAs: `${doc.activeLayerId}:${Object.keys(patch).join(",")}`,
        }
      )
    }
    await history.settle()
    expect(history.depth()).toBe(2)
  })

  test("a duplicate shares the original's stored tiles", async () => {
    const fixture = setup()
    await stroke(fixture, 4)
    const doc = createDocument({ width: 512, height: 512 })
    const before = captureStructure(doc)
    const held = fixture.history.bytes()
    fixture.history.recordOperation(
      "duplicate layer",
      { before, after: captureStructure(doc) },
      { copied: [{ from: "layer", to: "copy" }] }
    )
    await fixture.history.settle()
    expect(fixture.history.bytes()).toBe(held)
    await fixture.history.undo(() => {})
    expect(fixture.read("copy", ORIGIN)).toBeNull()
    await fixture.history.redo(() => {})
    expect(fixture.read("copy", ORIGIN)![0]).toBe(4)
  })
})

describe("a long session", () => {
  test("crosses the tiers and still restores pixels exactly", async () => {
    const fixture = setup()
    const values = Array.from({ length: 40 }, (_, step) => step + 1)
    for (const value of values) await stroke(fixture, value)
    await fixture.history.settle()
    // Memory holds a slice of the history: the rest is compressed, and the
    // oldest of it has left memory for the spill device entirely.
    expect(fixture.history.residentBytes()).toBeLessThan(
      fixture.history.bytes()
    )
    expect(fixture.history.spilledBytes()).toBeGreaterThan(0)
    for (const value of values.slice().reverse()) {
      expect(fixture.read("layer", ORIGIN)![0]).toBe(value)
      await fixture.history.undo(noStructure)
    }
    expect(fixture.read("layer", ORIGIN)).toBeNull()
  })

  test("history stops growing once it is over budget", async () => {
    const fixture = setup(TILE_BYTES * 4)
    for (let value = 1; value <= 30; value++) await stroke(fixture, value)
    await fixture.history.settle()
    expect(fixture.history.bytes()).toBeLessThanOrEqual(TILE_BYTES * 4)
    expect(fixture.history.depth()).toBeGreaterThan(1)
    // The steps that remain still undo exactly.
    await fixture.history.undo(noStructure)
    expect(fixture.read("layer", ORIGIN)![0]).toBe(29)
  })

  test("clearing lets go of every tile it was holding", async () => {
    const fixture = setup()
    for (let value = 1; value <= 5; value++) await stroke(fixture, value)
    fixture.history.clear()
    expect(fixture.history.canUndo()).toBe(false)
    expect(fixture.history.bytes()).toBe(0)
    expect(fixture.history.store.count()).toBe(0)
  })
})

describe("restoring a stored state", () => {
  /** The document as one flush left it: two painted tiles on one surface. */
  function paintedDocument() {
    const surfaces = createFakeSurfaces()
    const history = createDocumentHistory({ bridge: surfaces.bridge })
    const document = createDocument(CANVAS)
    const structure = captureStructure(document)
    const surfaceId = structure.layers[0]!.id
    return { surfaces, history, document, structure, surfaceId }
  }

  const filled = (value: number) => new Uint16Array(TILE_VALUES).fill(value)

  test("a replacement puts back the stored pixels and drops what came after", async () => {
    const { surfaces, history, structure, surfaceId } = paintedDocument()
    // The stored state: tile (0,0) only.
    history.recordUpload(
      surfaceId,
      [{ x: 0, y: 0, texels: filled(11) }],
      CANVAS
    )
    surfaces.paint(surfaceId, { x: 0, y: 0 }, 11)
    // A later session paints over it and adds a tile the stored state lacks.
    surfaces.paint(surfaceId, { x: 0, y: 0 }, 22)
    surfaces.paint(surfaceId, { x: 1, y: 0 }, 33)
    history.recordStroke(surfaceId, {
      x: 0,
      y: 0,
      width: TILE_SIZE * 2,
      height: TILE_SIZE,
    })
    await history.settle()

    history.tryReplacement(
      "restore",
      { before: structure, after: structure },
      [{ surfaceId, tiles: [{ x: 0, y: 0, texels: filled(11) }] }],
      CANVAS
    )
    await history.settle()

    expect(surfaces.read(surfaceId, { x: 0, y: 0 })).toEqual(filled(11))
    // The tile the stored state never had is gone, not left painted.
    expect(surfaces.read(surfaceId, { x: 1, y: 0 })).toBeNull()
  })

  test("a kept restore is one undo step, so the artist can take it back", async () => {
    const { surfaces, history, structure, surfaceId } = paintedDocument()
    history.recordUpload(
      surfaceId,
      [{ x: 0, y: 0, texels: filled(11) }],
      CANVAS
    )
    surfaces.paint(surfaceId, { x: 0, y: 0 }, 22)
    history.recordStroke(surfaceId, wholeTile({ x: 0, y: 0 }))
    await history.settle()
    const stepsBefore = history.stepsBack()

    history.tryReplacement(
      "restore",
      { before: structure, after: structure },
      [{ surfaceId, tiles: [{ x: 0, y: 0, texels: filled(11) }] }],
      CANVAS
    )
    await history.settle()
    // Only looked at so far.
    expect(history.stepsBack()).toBe(stepsBefore)
    history.keepTrial()
    expect(history.stepsBack()).toBe(stepsBefore + 1)

    expect(await history.undo(() => {})).toBe(true)

    // Back to the work the restore covered, not to the state it restored.
    expect(surfaces.read(surfaceId, { x: 0, y: 0 })).toEqual(filled(22))
    expect(await history.redo(() => {})).toBe(true)
    expect(surfaces.read(surfaceId, { x: 0, y: 0 })).toEqual(filled(11))
  })

  test("the tile index follows the restore, so the next save writes it", async () => {
    const { surfaces, history, structure, surfaceId } = paintedDocument()
    surfaces.paint(surfaceId, { x: 1, y: 0 }, 33)
    history.recordUpload(
      surfaceId,
      [{ x: 1, y: 0, texels: filled(33) }],
      CANVAS
    )
    await history.settle()

    history.tryReplacement(
      "restore",
      { before: structure, after: structure },
      [{ surfaceId, tiles: [{ x: 0, y: 0, texels: filled(11) }] }],
      CANVAS
    )
    await history.settle()

    const index = history.tileIndex().find((s) => s.surfaceId === surfaceId)
    expect(index?.tiles.map((tile) => ({ x: tile.x, y: tile.y }))).toEqual([
      { x: 0, y: 0 },
    ])
  })

  test("a surface the stored state never had is emptied", async () => {
    const { surfaces, history, document, structure } = paintedDocument()
    const kept = structure.layers[0]!.id
    const added = addLayer(document)
    surfaces.paint(added, { x: 0, y: 0 }, 44)
    history.recordUpload(added, [{ x: 0, y: 0, texels: filled(44) }], CANVAS)
    await history.settle()

    history.tryReplacement(
      "restore",
      { before: captureStructure(document), after: structure },
      [{ surfaceId: kept, tiles: [{ x: 0, y: 0, texels: filled(11) }] }],
      CANVAS
    )
    await history.settle()

    expect(surfaces.read(added, { x: 0, y: 0 })).toBeNull()
    expect(
      history.tileIndex().find((s) => s.surfaceId === added)
    ).toBeUndefined()
  })

  test("restoring the state the document is already in is not a step", async () => {
    const { surfaces, history, structure, surfaceId } = paintedDocument()
    surfaces.paint(surfaceId, { x: 0, y: 0 }, 11)
    history.recordUpload(
      surfaceId,
      [{ x: 0, y: 0, texels: filled(11) }],
      CANVAS
    )
    await history.settle()
    const stepsBefore = history.stepsBack()

    history.tryReplacement(
      "restore",
      { before: structure, after: structure },
      [{ surfaceId, tiles: [{ x: 0, y: 0, texels: filled(11) }] }],
      CANVAS
    )
    await history.settle()
    // Still on trial, with nothing under it to take back by mistake.
    expect(history.trying()).toBe(true)
    history.keepTrial()

    expect(history.trying()).toBe(false)
    expect(history.stepsBack()).toBe(stepsBefore)
  })

  /** Two strokes with the second undone, and a version of 33 on trial. */
  async function onTrialOverAnUndoneStroke() {
    const painting = paintedDocument()
    const { surfaces, history, structure, surfaceId } = painting
    for (const value of [11, 22]) {
      surfaces.paint(surfaceId, ORIGIN, value)
      history.recordStroke(surfaceId, wholeTile(ORIGIN))
      // Read back before the next one paints over it.
      await history.settle()
    }
    await history.undo(() => {})
    const held = history.store.count()
    history.tryReplacement(
      "restore",
      { before: structure, after: structure },
      [{ surfaceId, tiles: [{ ...ORIGIN, texels: filled(33) }] }],
      CANVAS
    )
    await history.settle()
    return { ...painting, held }
  }

  test("a restore on trial closes undo and redo, and taking it back leaves them as they were", async () => {
    const { surfaces, history, surfaceId, held } =
      await onTrialOverAnUndoneStroke()
    expect(history.canUndo()).toBe(false)
    expect(history.canRedo()).toBe(false)
    expect(await history.undo(() => {})).toBe(false)
    expect(await history.redo(() => {})).toBe(false)
    expect(surfaces.read(surfaceId, ORIGIN)).toEqual(filled(33))

    expect(await history.discardTrial(() => {})).toBe(true)

    expect(surfaces.read(surfaceId, ORIGIN)).toEqual(filled(11))
    // Nothing of the version is left behind.
    expect(history.store.count()).toBe(held)
    expect(history.stepsBack()).toBe(1)
    expect(await history.redo(() => {})).toBe(true)
    expect(surfaces.read(surfaceId, ORIGIN)).toEqual(filled(22))
    // And the version is not there to be redone.
    expect(history.canRedo()).toBe(false)
    expect(await history.discardTrial(() => {})).toBe(false)
  })

  test("a kept restore ends what could be redone, as any step does", async () => {
    const { surfaces, history, surfaceId } = await onTrialOverAnUndoneStroke()

    history.keepTrial()

    expect(history.canRedo()).toBe(false)
    await history.undo(() => {})
    expect(surfaces.read(surfaceId, ORIGIN)).toEqual(filled(11))
    await history.redo(() => {})
    expect(surfaces.read(surfaceId, ORIGIN)).toEqual(filled(33))
  })

  test("a step recorded over a restore on trial keeps it under that step", async () => {
    const { surfaces, history, surfaceId } = await onTrialOverAnUndoneStroke()

    surfaces.paint(surfaceId, ORIGIN, 44)
    history.recordStroke(surfaceId, wholeTile(ORIGIN))
    await history.settle()

    expect(history.trying()).toBe(false)
    expect(history.stepsBack()).toBe(3)
    await history.undo(() => {})
    expect(surfaces.read(surfaceId, ORIGIN)).toEqual(filled(33))
    await history.undo(() => {})
    expect(surfaces.read(surfaceId, ORIGIN)).toEqual(filled(11))
  })
})

describe("undo racing a stroke", () => {
  test("a stroke that lands while undo waits on recording is what undo takes back", async () => {
    // Recording is the one thing undo waits on. Whatever is handed to this
    // runs inside a readback undo is waiting for, after undo looked at the
    // queue.
    let duringReadback: (() => void) | undefined
    const surfaces = createFakeSurfaces()
    const history = createDocumentHistory({
      bridge: {
        ...surfaces.bridge,
        // A GPU readback is a real wait, not a resolved promise: the pixels
        // come back on a later task, which is the window the race needs.
        async readTiles(surfaceId, coords) {
          await new Promise((resolve) => setTimeout(resolve, 0))
          const landed = duringReadback
          duringReadback = undefined
          landed?.()
          return surfaces.bridge.readTiles(surfaceId, coords)
        },
      },
      store: createTileStore({
        hotBytes: TILE_BYTES * 2,
        warmBytes: 64 * 1024,
        spill: createMemorySpill(),
      }),
    })
    const doc = createDocument({ width: 512, height: 512 })
    const before = captureStructure(doc)
    const added = addLayer(doc)
    history.recordOperation("add layer", {
      before,
      after: captureStructure(doc),
    })
    await history.settle()

    // The pen lifts on the new layer as the artist reaches for undo: the
    // stroke's readback is queued while undo is still waiting.
    const NEXT = { x: 1, y: 0 }
    duringReadback = () => {
      surfaces.paint(added, NEXT, 6)
      history.recordStroke(added, wholeTile(NEXT))
    }
    surfaces.paint(added, ORIGIN, 5)
    history.recordStroke(added, wholeTile(ORIGIN))
    let structure = captureStructure(doc)
    await history.undo((restored) => {
      structure = restored
    })
    await history.settle()

    // Undo took back the stroke that landed last, not the one before it nor
    // the layer they were painted on.
    expect(structureSurfaceIds(structure).has(added)).toBe(true)
    expect(surfaces.read(added, NEXT)).toBeNull()
    expect(surfaces.read(added, ORIGIN)).toEqual(
      new Uint16Array(TILE_VALUES).fill(5)
    )
    // So no surface with pixels is left that the tree does not name, which is
    // the manifest a reopened document would have shown blank.
    const named = structureSurfaceIds(structure)
    expect(
      history
        .tileIndex()
        .filter((surface) => surface.tiles.length > 0)
        .filter((surface) => !named.has(surface.surfaceId))
    ).toEqual([])
    expect(history.canUndo()).toBe(true)
  })

  test("recording still queued when history is cleared does not outlive it", async () => {
    // A document replaced by a stored one: the canvas it opened on was queued
    // for recording, and clearing happens before that queue has run.
    const { history } = setup()
    history.recordUpload(
      "seeded",
      [{ ...ORIGIN, texels: new Uint16Array(TILE_VALUES).fill(3) }],
      CANVAS
    )
    history.clear()
    await history.settle()
    expect(history.tileIndex()).toEqual([])
  })
})

describe("a stroke's pixels", () => {
  test("are hashed by the store's digest, and the stroke undoes as before", async () => {
    const inner = createTileStore({ hotBytes: 1 << 30, warmBytes: 1 << 30 })
    let digested = 0
    const store: TileStore = {
      ...inner,
      // Hashing in `put` is hashing on the thread the pen is on.
      put() {
        throw new Error("A stroke's readback was hashed where it landed.")
      },
      digest(tiles) {
        digested += tiles.length
        return inner.digest(tiles)
      },
    }
    const surfaces = createFakeSurfaces()
    const history = createDocumentHistory({ bridge: surfaces.bridge, store })
    surfaces.paint("layer", ORIGIN, 7)
    // Two tiles asked for, one of them blank.
    history.recordStroke("layer", {
      x: 0,
      y: 0,
      width: TILE_SIZE * 2,
      height: TILE_SIZE,
    })
    await history.settle()
    expect(digested).toBe(2)
    expect(history.occupiedTiles("layer")).toEqual([ORIGIN])
    expect(history.depth()).toBe(1)

    await history.undo(noStructure)
    expect(surfaces.read("layer", ORIGIN)).toBeNull()
    await history.redo(noStructure)
    expect(surfaces.read("layer", ORIGIN)).toEqual(
      new Uint16Array(TILE_VALUES).fill(7)
    )
  })
})

describe("fluid strokes while paint is wet", () => {
  /**
   * A stand-in for the wet fields: one number for everything wet, copied and
   * put back whole, and counted as its copies are let go.
   */
  function wetSetup(wetBudgetBytes?: number) {
    const surfaces = createFakeSurfaces()
    const wet = { fields: 0, live: 0, onto: "" }
    let reads = 0
    const bridge: SurfaceBridge = {
      ...surfaces.bridge,
      readTiles(surfaceId, coords) {
        reads++
        return surfaces.bridge.readTiles(surfaceId, coords)
      },
    }
    const capture = () => {
      wet.live++
      return { bytes: 100, fields: wet.fields }
    }
    const history = createDocumentHistory({
      bridge,
      wetBudgetBytes,
      wet: {
        capture,
        restore(copy, surfaceId) {
          wet.fields = (copy as ReturnType<typeof capture>).fields
          wet.onto = surfaceId
        },
        release() {
          wet.live--
        },
      },
      store: createTileStore({ hotBytes: 1 << 30, warmBytes: 1 << 30 }),
    })
    /** A fluid stroke: the copy at pen-down, then paint, then the step. */
    const wash = async (paint: number) => {
      const before = capture()
      wet.fields += paint
      history.recordWetStroke("layer", before)
      await history.settle()
    }
    /** Everything wet settles into one tile of the layer. */
    const settle = async (value: number) => {
      surfaces.paint("layer", ORIGIN, value)
      wet.fields = 0
      history.recordSettle("layer", wholeTile(ORIGIN))
      await history.settle()
    }
    return { ...surfaces, history, wet, wash, settle, reads: () => reads }
  }

  test("three strokes then one undo leave the wash as it was before the third", async () => {
    const { history, wet, wash } = wetSetup()
    await wash(1)
    await wash(10)
    await wash(100)
    expect(history.stepsBack()).toBe(3)
    expect(history.wetSteps()).toBe(3)

    expect(await history.undo(noStructure)).toBe(true)
    expect(wet.fields).toBe(11)
    expect(wet.onto).toBe("layer")
    expect(history.stepsBack()).toBe(2)
  })

  test("redo restores the copy taken at the moment of the undo", async () => {
    const { history, wet, wash } = wetSetup()
    await wash(1)
    await wash(10)
    // The paint has moved on since the pen lifted.
    wet.fields += 1000
    await history.undo(noStructure)
    expect(wet.fields).toBe(1)
    // And goes on moving from there.
    wet.fields += 5
    expect(await history.redo(noStructure)).toBe(true)
    expect(wet.fields).toBe(1011)
    // Undone again, it is the pen-down copy that comes back.
    await history.undo(noStructure)
    expect(wet.fields).toBe(1)
  })

  test("nothing is read back for a wet stroke, taken back or put back", async () => {
    const { history, wash, reads } = wetSetup()
    await wash(1)
    await wash(10)
    await history.undo(noStructure)
    await history.redo(noStructure)
    expect(reads()).toBe(0)
  })

  test("a wet stroke is not a commit: nothing of the document changed", async () => {
    const surfaces = createFakeSurfaces()
    let commits = 0
    let changes = 0
    const history = createDocumentHistory({
      bridge: surfaces.bridge,
      wet: { capture: () => ({ bytes: 1 }), restore() {}, release() {} },
      onCommit: () => commits++,
      onChange: () => changes++,
    })
    history.recordWetStroke("layer", { bytes: 1 })
    await history.settle()
    await history.undo(noStructure)
    await history.redo(noStructure)
    expect(commits).toBe(0)
    expect(changes).toBe(3)
  })

  test("tiles read back are indexed and are not a commit", async () => {
    const surfaces = createFakeSurfaces()
    let commits = 0
    let reads = 0
    const history = createDocumentHistory({
      bridge: surfaces.bridge,
      onCommit: () => commits++,
      onRead: () => reads++,
    })
    history.recordRead(
      "layer",
      [{ ...ORIGIN, texels: new Uint16Array(TILE_VALUES).fill(7) }],
      CANVAS
    )
    await history.settle()
    expect(history.occupiedTiles("layer")).toEqual([{ x: 0, y: 0 }])
    expect(history.stepsBack()).toBe(0)
    expect(reads).toBe(1)
    expect(commits).toBe(0)
  })

  test("a settle is one step, and takes the wet strokes out of history", async () => {
    const { history, wet, wash, settle, read } = wetSetup()
    await wash(1)
    await wash(10)
    await wash(100)
    await history.undo(noStructure)
    await settle(7)
    // The three strokes and the undone one's redo are gone: one step is left.
    expect(history.stepsBack()).toBe(1)
    expect(history.depth()).toBe(1)
    expect(history.wetSteps()).toBe(0)
    expect(history.canRedo()).toBe(false)
    // Every copy was let go.
    expect(wet.live).toBe(0)

    await history.undo(noStructure)
    expect(read("layer", ORIGIN)).toBe(null)
    await history.redo(noStructure)
    expect(read("layer", ORIGIN)?.[0]).toBe(7)
    // A passage that has dried stays dry.
    expect(wet.fields).toBe(0)
  })

  test("steps from before the wash are still there under the settle", async () => {
    const fixture = wetSetup()
    const { history, wash, settle, read } = fixture
    await stroke(fixture, 3, { x: 1, y: 0 })
    await wash(1)
    await wash(10)
    await settle(7)
    expect(history.stepsBack()).toBe(2)
    await history.undo(noStructure)
    expect(read("layer", ORIGIN)).toBe(null)
    expect(read("layer", { x: 1, y: 0 })?.[0]).toBe(3)
    await history.undo(noStructure)
    expect(read("layer", { x: 1, y: 0 })).toBe(null)
  })

  test("wet paint let go takes its strokes out of history with it", async () => {
    const { history, wet, wash } = wetSetup()
    await wash(1)
    await wash(10)
    history.forgetWetStrokes()
    await history.settle()
    expect(history.depth()).toBe(0)
    expect(history.canUndo()).toBe(false)
    expect(wet.live).toBe(0)
  })

  test("the copies stay inside their budget, oldest dropped first", async () => {
    const { history, wet, wash } = wetSetup(250)
    for (let i = 0; i < 20; i++) await wash(1)
    expect(history.wetBytes()).toBeLessThanOrEqual(250)
    expect(wet.live).toBe(2)
    expect(history.wetSteps()).toBe(2)
    // Undo reaches back through the copies that are left and no further. The
    // copy it takes for redo counts too, and pushes the oldest out.
    await history.undo(noStructure)
    expect(wet.fields).toBe(19)
    expect(history.wetBytes()).toBeLessThanOrEqual(250)
    expect(history.wetSteps()).toBe(0)
    expect(history.canUndo()).toBe(false)
    expect(history.canRedo()).toBe(true)
  })

  test("a wet stroke still queued when history is cleared lets its copy go", async () => {
    const { history, wet } = wetSetup()
    wet.live++
    history.recordWetStroke("layer", { bytes: 100 })
    history.clear()
    await history.settle()
    expect(wet.live).toBe(0)
    expect(history.depth()).toBe(0)
  })

  test("clearing history lets every copy go", async () => {
    const { history, wet, wash } = wetSetup()
    await wash(1)
    await wash(10)
    await history.undo(noStructure)
    history.clear()
    expect(wet.live).toBe(0)
  })

  test("a wet stroke recorded behind a settle still in flight outlives it", async () => {
    const { history, wet, wash, paint } = wetSetup()
    await wash(1)
    // The settle's readback is still waited on as the next stroke lifts.
    paint("layer", ORIGIN, 7)
    history.recordSettle("layer", wholeTile(ORIGIN))
    const before = { bytes: 100, fields: 0 }
    wet.live++
    history.recordWetStroke("layer", before)
    await history.settle()
    expect(history.stepsBack()).toBe(2)
    expect(history.wetSteps()).toBe(1)
  })
})
