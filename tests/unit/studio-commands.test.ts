import { describe, expect, mock, test } from "bun:test"
import {
  DEFAULT_SHAPE_STYLE,
  type Engine,
  type EngineCommand,
  type LayerSummary,
  type NodeTransform,
} from "../../engine"
import { type CanvasView, DEFAULT_VIEW } from "../../engine/view/view-transform"
import { createKeybindResolver } from "../../features/commands/lib/resolver"
import {
  canRunStudioCommand,
  runStudioCommand,
  studioCommands,
  type StudioContext,
  transformCommand,
  whyNotStudioCommand,
} from "../../features/studio/lib/studio-commands"

const raster = (id: string, extra: Partial<LayerSummary> = {}) =>
  ({
    id,
    kind: "raster",
    name: id,
    visible: true,
    locked: false,
    clip: false,
    ...extra,
  }) as unknown as LayerSummary

/** An engine that records what it is asked to do, over a fixed layer tree. */
function fakeEngine(
  layers: LayerSummary[],
  activeLayerId = "a",
  extra: Record<string, unknown> = {},
  drawing = false
) {
  const sent: EngineCommand[] = []
  const engine = {
    getSnapshot: () => ({
      layers,
      activeLayerId,
      tool: "brush",
      brush: { shape: { radius: 10 } },
      eraser: { shape: { radius: 10 } },
      smudge: { radius: 16, strength: 0.9 },
      ...extra,
    }),
    canAbandonGesture: () => drawing,
    dispatch: mock(async (command: EngineCommand) => void sent.push(command)),
  } as unknown as Engine
  return { engine, sent }
}

function context(engine: Engine, layerId?: string): StudioContext {
  return {
    engine,
    layerId,
    occludedRight: () => 0,
    setSampling: () => {},
    togglePalette: () => {},
    openSettings: () => {},
    toggleZen: () => {},
    toggleEdges: () => {},
    toggleShareExport: () => {},
    toggleHistory: () => {},
    whyNoHistory: () => undefined,
    openFeather: () => {},
    confirmClear: (layer) =>
      void engine.dispatch({ type: "clearLayer", id: layer.id }),
    confirmDelete: (layer) =>
      void engine.dispatch({ type: "removeLayer", id: layer.id }),
  }
}

describe("layer commands", () => {
  test("act on the layer they are given", () => {
    const { engine, sent } = fakeEngine([raster("a"), raster("b")])
    runStudioCommand("layer.delete", context(engine, "b"))
    runStudioCommand("layer.duplicate", context(engine, "b"))
    expect(sent).toEqual([
      { type: "removeLayer", id: "b" },
      { type: "duplicateLayer", id: "b" },
    ])
  })

  test("act on the active layer when given none", () => {
    const { engine, sent } = fakeEngine([raster("a"), raster("b")], "b")
    runStudioCommand("layer.toggleVisible", context(engine))
    runStudioCommand("layer.toggleLock", context(engine))
    expect(sent).toEqual([
      { type: "setLayer", id: "b", visible: false },
      { type: "setLayer", id: "b", locked: true },
    ])
  })

  test("find layers inside groups", () => {
    const group = {
      id: "g",
      kind: "group",
      name: "g",
      visible: true,
      children: [raster("a"), raster("b", { visible: false })],
    } as unknown as LayerSummary
    const { engine, sent } = fakeEngine([group])
    runStudioCommand("layer.toggleVisible", context(engine, "b"))
    expect(sent).toEqual([{ type: "setLayer", id: "b", visible: true }])
  })

  test("the last paintable layer cannot be deleted", () => {
    const { engine, sent } = fakeEngine([raster("a")])
    expect(whyNotStudioCommand("layer.delete", context(engine, "a"))).toBe(
      "The painting needs a layer"
    )
    runStudioCommand("layer.delete", context(engine, "a"))
    expect(sent).toEqual([])
  })

  test("a group can be duplicated and masked, and not locked", () => {
    const group = {
      id: "g",
      kind: "group",
      name: "g",
      visible: true,
      children: [raster("a")],
    } as unknown as LayerSummary
    const { engine, sent } = fakeEngine([group, raster("b")])
    expect(canRunStudioCommand("layer.toggleLock", context(engine, "g"))).toBe(
      false
    )
    runStudioCommand("layer.duplicate", context(engine, "g"))
    runStudioCommand("layer.mask", context(engine, "g"))
    expect(sent).toEqual([
      { type: "duplicateLayer", id: "g" },
      { type: "addMask", id: "g" },
    ])
  })

  test("a group's mask is painted beside a layer in it, if it holds one", () => {
    const group = (children: LayerSummary[]) =>
      ({
        id: "g",
        kind: "group",
        name: "g",
        visible: true,
        mask: { id: "m", enabled: true },
        children,
      }) as unknown as LayerSummary
    const holding = fakeEngine([group([raster("a")])])
    runStudioCommand("layer.mask", context(holding.engine, "g"))
    expect(holding.sent).toEqual([{ type: "selectMask", id: "g" }])
    const { engine } = fakeEngine([group([]), raster("a")])
    expect(canRunStudioCommand("layer.mask", context(engine, "g"))).toBe(false)
  })

  test("a mask that is off can be turned on or removed, and not painted", () => {
    const { engine, sent } = fakeEngine([
      raster("a", { mask: { id: "m", enabled: false } } as never),
    ])
    expect(whyNotStudioCommand("layer.mask", context(engine, "a"))).toBe(
      "Mask is off"
    )
    runStudioCommand("layer.mask", context(engine, "a"))
    runStudioCommand("layer.toggleMask", context(engine, "a"))
    runStudioCommand("layer.removeMask", context(engine, "a"))
    expect(sent).toEqual([
      { type: "setMaskEnabled", id: "a", enabled: true },
      { type: "removeMask", id: "a" },
    ])
  })

  test("clear asks before it empties a layer", () => {
    const { engine, sent } = fakeEngine([raster("a"), raster("b")], "b")
    const asked = mock(() => {})
    runStudioCommand("layer.clear", {
      ...context(engine),
      confirmClear: asked,
    })
    expect(asked).toHaveBeenCalledTimes(1)
    expect(sent).toEqual([])
  })

  test("delete asks before it removes a layer", () => {
    const { engine, sent } = fakeEngine([raster("a"), raster("b")], "b")
    const asked = mock(() => {})
    runStudioCommand("layer.delete", {
      ...context(engine),
      confirmDelete: asked,
    })
    expect(asked).toHaveBeenCalledTimes(1)
    expect(sent).toEqual([])
  })

  test("clear empties the active paintable layer once confirmed", () => {
    const { engine, sent } = fakeEngine([raster("a"), raster("b")], "b")
    runStudioCommand("layer.clear", context(engine))
    expect(sent).toEqual([{ type: "clearLayer", id: "b" }])
  })

  test("clear is not offered on a locked layer, an image or a group", () => {
    const group = {
      id: "g",
      kind: "group",
      name: "g",
      visible: true,
      children: [raster("a")],
    } as unknown as LayerSummary
    const { engine } = fakeEngine([
      group,
      raster("locked", { locked: true }),
      raster("photo", { image: true } as Partial<LayerSummary>),
    ])
    const why = (id: string) =>
      whyNotStudioCommand("layer.clear", context(engine, id))
    expect(why("g")).toBe("g is a group")
    expect(why("locked")).toBe("locked is locked")
    expect(why("photo")).toBe("photo is a placed image")
  })

  test("a layer that is not there is not acted on", () => {
    const { engine, sent } = fakeEngine([raster("a"), raster("b")])
    runStudioCommand("layer.delete", context(engine, "missing"))
    expect(sent).toEqual([])
  })
})

describe("default keys", () => {
  const press = (key: string, shiftKey = false) => {
    const { engine, sent } = fakeEngine([raster("a")])
    createKeybindResolver(studioCommands, () => context(engine)).keydown({
      key,
      shiftKey,
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      repeat: false,
      defaultPrevented: false,
      target: null,
      preventDefault: () => {},
    })
    return sent.map((command) => command.type)
  }

  test("keep the keys the studio always had", () => {
    expect(press("0")).toEqual(["fitView"])
    expect(press("0", true)).toEqual(["resetView"])
    expect(press(")", true)).toEqual(["resetView"])
    expect(press("+", true)).toEqual(["zoomView"])
    expect(press("_", true)).toEqual(["zoomView"])
    expect(press("<", true)).toEqual(["rotateView"])
    expect(press("H", true)).toEqual(["flipView"])
    expect(press("ArrowLeft", true)).toEqual(["panView"])
    expect(press("]")).toEqual(["setBrush"])
  })
})

describe("the size keys", () => {
  const resized = (
    tool: string,
    key: string,
    extra: Record<string, unknown> = {}
  ) => {
    const { engine, sent } = fakeEngine([raster("a")], "a", { tool, ...extra })
    createKeybindResolver(studioCommands, () => context(engine)).keydown({
      key,
      shiftKey: false,
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      repeat: false,
      defaultPrevented: false,
      target: null,
      preventDefault: () => {},
    })
    return sent
  }

  test("change the smudge's own size while smudge is in the hand", () => {
    expect(resized("smudge", "]")).toEqual([
      { type: "setSmudge", radius: expect.closeTo(18.4) },
    ])
    expect(resized("smudge", "[")).toEqual([
      { type: "setSmudge", radius: expect.closeTo(13.913) },
    ])
  })

  test("change the brush's and the eraser's in theirs", () => {
    expect(resized("brush", "]")).toEqual([{ type: "setBrush", radius: 11.5 }])
    expect(resized("eraser", "[")).toEqual([
      { type: "setEraser", radius: expect.closeTo(8.696) },
    ])
  })

  test("change the outline's width while a vector tool is in the hand", () => {
    const outlined = { ...DEFAULT_SHAPE_STYLE, stroke: true, strokeWidth: 20 }
    expect(resized("rectangle", "]", { shapeStyle: outlined })).toEqual([
      { type: "setShapeStyle", strokeWidth: 23 },
    ])
    // The vector brush is all outline, whatever the shapes are given.
    expect(
      resized("pressure", "[", { shapeStyle: DEFAULT_SHAPE_STYLE })
    ).toEqual([{ type: "setShapeStyle", strokeWidth: 3 }])
    // The selected objects' own, before what a new shape is given.
    expect(
      resized("objectSelect", "]", {
        shapeStyle: DEFAULT_SHAPE_STYLE,
        selectionStyle: { ...outlined, strokeWidth: 40, mixed: [] },
      })
    ).toEqual([{ type: "setShapeStyle", strokeWidth: 46 }])
  })

  test("leave a shape with no outline alone", () => {
    expect(
      resized("rectangle", "]", { shapeStyle: DEFAULT_SHAPE_STYLE })
    ).toEqual([])
  })
})

describe("the eraser's key", () => {
  const pressed = (
    extra: Record<string, unknown>,
    layer: Partial<LayerSummary> = { kind: "vector" }
  ) => {
    const { engine, sent } = fakeEngine([raster("a", layer)], "a", {
      vectorEraser: "pixel",
      paintingMask: false,
      ...extra,
    })
    createKeybindResolver(studioCommands, () => context(engine)).keydown({
      key: "e",
      shiftKey: false,
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      repeat: false,
      defaultPrevented: false,
      target: null,
      preventDefault: () => {},
    })
    return sent
  }
  const TAKEN_UP = { type: "setTool", tool: "eraser" } as const

  test("takes the eraser up", () => {
    expect(pressed({ tool: "brush" })).toEqual([TAKEN_UP])
  })

  test("pressed again on a vector layer, swaps pixels and shapes", () => {
    expect(pressed({ tool: "eraser" })).toEqual([
      { type: "setVectorEraser", mode: "object" },
    ])
    expect(pressed({ tool: "eraser", vectorEraser: "object" })).toEqual([
      { type: "setVectorEraser", mode: "pixel" },
    ])
  })

  test("swaps nothing where there are no shapes to take", () => {
    expect(pressed({ tool: "eraser" }, {})).toEqual([TAKEN_UP])
    expect(
      pressed({ tool: "eraser", paintingMask: true }, {
        kind: "vector",
        mask: { enabled: true },
      } as Partial<LayerSummary>)
    ).toEqual([TAKEN_UP])
  })

  test("its button and the palette only take it up", () => {
    const { engine, sent } = fakeEngine(
      [raster("a", { kind: "vector" })],
      "a",
      {
        tool: "eraser",
        vectorEraser: "pixel",
      }
    )
    runStudioCommand("tool.eraser", context(engine))
    expect(sent).toEqual([TAKEN_UP])
  })
})

describe("zen mode", () => {
  test("f toggles it, once per press", () => {
    const { engine } = fakeEngine([raster("a")])
    const toggleZen = mock(() => {})
    const resolver = createKeybindResolver(studioCommands, () => ({
      ...context(engine),
      toggleZen,
    }))
    const press = (repeat: boolean) => {
      const preventDefault = mock(() => {})
      resolver.keydown({
        key: "f",
        shiftKey: false,
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        repeat,
        defaultPrevented: false,
        target: null,
        preventDefault,
      })
      return preventDefault
    }
    expect(press(false)).toHaveBeenCalled()
    press(true)
    expect(toggleZen).toHaveBeenCalledTimes(1)
  })
})

describe("the studio's edges", () => {
  test("backtick shows or hides them, once per press", () => {
    const { engine } = fakeEngine([raster("a")])
    const toggleEdges = mock(() => {})
    const resolver = createKeybindResolver(studioCommands, () => ({
      ...context(engine),
      toggleEdges,
    }))
    const press = (repeat: boolean) =>
      resolver.keydown({
        key: "`",
        shiftKey: false,
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        repeat,
        defaultPrevented: false,
        target: null,
        preventDefault: () => {},
      })
    press(false)
    press(true)
    expect(toggleEdges).toHaveBeenCalledTimes(1)
  })
})

describe("the command that transforms the layer in hand", () => {
  const vector = { ...raster("v"), kind: "vector" } as LayerSummary
  const photo = raster("p", {
    image: {},
    placed: {},
  } as unknown as Partial<LayerSummary>)

  test("follows what the layer holds", () => {
    expect(transformCommand(raster("a"))).toBe("layer.transform")
    expect(transformCommand(photo)).toBe("layer.transform")
    expect(transformCommand(vector)).toBe("object.transform")
  })

  test("picks a photo up from its original, and flips it too", () => {
    const { engine, sent } = fakeEngine([photo], "p")
    runStudioCommand("layer.transform", context(engine))
    runStudioCommand("layer.flipHorizontal", context(engine))
    expect(sent).toEqual([
      { type: "beginImageTransform", id: "p" },
      { type: "flipLayer", id: "p", axis: "horizontal" },
    ])
    // Without its original there is nothing to draw it again from.
    const flat = raster("f", { image: {} } as unknown as Partial<LayerSummary>)
    const lost = fakeEngine([flat], "f").engine
    for (const id of ["layer.transform", "layer.flipVertical"])
      expect(canRunStudioCommand(id, context(lost))).toBe(false)
  })

  test("says whether it can run", () => {
    const paint = fakeEngine([raster("a")]).engine
    expect(canRunStudioCommand("layer.transform", context(paint))).toBe(true)
    const nothingSelected = fakeEngine([vector], "v", {
      vectorSelection: [],
    }).engine
    expect(
      canRunStudioCommand("object.transform", context(nothingSelected))
    ).toBe(false)
  })
})

describe("selection commands", () => {
  const press = (
    key: string,
    modifiers: { shift?: boolean; mod?: boolean },
    drawing = false,
    snapshot: Record<string, unknown> = {},
    preventDefault = () => {}
  ) => {
    const { engine, sent } = fakeEngine([raster("a")], "a", snapshot, drawing)
    createKeybindResolver(studioCommands, () => context(engine)).keydown({
      key,
      shiftKey: !!modifiers.shift,
      metaKey: false,
      ctrlKey: !!modifiers.mod,
      altKey: false,
      repeat: false,
      defaultPrevented: false,
      target: null,
      preventDefault,
    })
    return sent
  }

  test("s picks the smudge tool, and shift+s keeps its own command", () => {
    expect(press("s", {})).toEqual([{ type: "setTool", tool: "smudge" }])
    expect(press("S", { shift: true })).not.toEqual([
      { type: "setTool", tool: "smudge" },
    ])
    expect(studioCommands.get("tool.smudge")?.label).toBe("Smudge tool")
  })

  test("m picks the rectangle and shift+m the ellipse", () => {
    expect(press("m", {})).toEqual([{ type: "setTool", tool: "rectSelect" }])
    expect(press("M", { shift: true })).toEqual([
      { type: "setTool", tool: "ellipseSelect" },
    ])
  })

  test("l picks the freehand lasso and shift+l the polygonal one", () => {
    expect(press("l", {})).toEqual([{ type: "setTool", tool: "lasso" }])
    expect(press("L", { shift: true })).toEqual([
      { type: "setTool", tool: "polygonLasso" },
    ])
  })

  test("w picks the magic wand", () => {
    expect(press("w", {})).toEqual([{ type: "setTool", tool: "magicWand" }])
  })

  test("shift+v picks the move-outline tool", () => {
    expect(press("V", { shift: true })).toEqual([
      { type: "setTool", tool: "moveSelection" },
    ])
  })

  const selection = { bounds: { x: 0, y: 0, width: 9, height: 9 }, feather: 0 }

  test("mod+j copies the selection to a new layer", () => {
    expect(press("j", { mod: true }, false, { selection })).toEqual([
      { type: "copySelectionToLayer" },
    ])
  })

  test("escape abandons an outline being drawn, and is free without one", () => {
    expect(press("Escape", {}, true)).toEqual([
      { type: "abandonSelectionGesture" },
    ])
    expect(press("Escape", {})).toEqual([])
  })

  test("select all, deselect and invert have their usual keys", () => {
    expect(press("a", { mod: true })).toEqual([{ type: "selectAll" }])
    expect(press("d", { mod: true }, false, { selection })).toEqual([
      { type: "deselect" },
    ])
    expect(
      press("I", { mod: true, shift: true }, false, { selection })
    ).toEqual([{ type: "invertSelection" }])
  })

  const FOR_A_SELECTION = [
    ["select.deselect", "d", { mod: true }],
    ["select.invert", "I", { mod: true, shift: true }],
    ["select.copyToLayer", "j", { mod: true }],
  ] as const

  test("with nothing selected they say so, and their keys do nothing", () => {
    const none = fakeEngine([raster("a")], "a", { selection: null }).engine
    for (const [id, key, modifiers] of FOR_A_SELECTION) {
      expect(whyNotStudioCommand(id, context(none))).toBe("Needs a selection")
      // Nor are they left to the browser, whose bookmark dialog ⌘D opens.
      const kept = mock()
      expect(press(key, modifiers, false, { selection: null }, kept)).toEqual(
        []
      )
      expect(kept).toHaveBeenCalledTimes(1)
    }
    expect(whyNotStudioCommand("select.feather", context(none))).toBe(
      "Needs a selection"
    )
  })

  test("a shape just let go of counts, and a polygon still open does not", () => {
    const gesture = (shape: string) => ({
      selection: null,
      selectionGesture: { shape, mode: "replace" },
    })
    for (const [, key, modifiers] of FOR_A_SELECTION) {
      expect(press(key, modifiers, true, gesture("lasso"))).toHaveLength(1)
      expect(press(key, modifiers, true, gesture("polygon"))).toEqual([])
    }
  })

  test("so does a wand click still waiting for the painting to load", () => {
    const due = { selection: null, selectionGesture: null, selectionDue: true }
    for (const [, key, modifiers] of FOR_A_SELECTION)
      expect(press(key, modifiers, true, due)).toHaveLength(1)
  })

  test("deselect also lets go of what a vector tool holds", () => {
    const why = (snapshot: Record<string, unknown>) =>
      whyNotStudioCommand(
        "select.deselect",
        context(
          fakeEngine([raster("a")], "a", {
            selection: null,
            vectorNodes: [],
            vectorSelection: [],
            ...snapshot,
          }).engine
        )
      )
    const nodes = { vectorNodes: [{ objectId: "o", index: 0 }] }
    const objects = { vectorSelection: ["o"] }
    expect(why({ tool: "node", ...nodes })).toBeUndefined()
    expect(why({ tool: "node", ...objects })).toBeUndefined()
    expect(why({ tool: "objectSelect", ...objects })).toBeUndefined()
    expect(why({ tool: "objectSelect" })).toBe("Needs a selection")
    // Any other tool leaves them be.
    expect(why({ tool: "brush", ...objects })).toBe("Needs a selection")
    expect(
      press("d", { mod: true }, false, {
        tool: "objectSelect",
        selection: null,
        vectorNodes: [],
        ...objects,
      })
    ).toEqual([{ type: "deselect" }])
  })
})

describe("snapping and alignment", () => {
  test("align commands line the layer up with the canvas", () => {
    const { engine, sent } = fakeEngine([raster("a"), raster("b")], "b")
    for (const anchor of [
      "left",
      "hcenter",
      "right",
      "top",
      "vcenter",
      "bottom",
    ])
      runStudioCommand(`layer.align.canvas.${anchor}`, context(engine))
    expect(sent).toEqual(
      ["left", "hcenter", "right", "top", "vcenter", "bottom"].map(
        (anchor) => ({ type: "alignLayer", id: "b", anchor, to: "canvas" })
      ) as EngineCommand[]
    )
  })

  test("feathering asks for a radius, and only with a selection", () => {
    const feather = studioCommands.get("select.feather")!
    expect(feather.label).toBe("Feather selection")
    const without = fakeEngine([raster("a")])
    const asked = mock(() => {})
    const ask = (engine: Engine) => ({
      ...context(engine),
      openFeather: asked,
    })
    expect(feather.unavailable!(ask(without.engine))).toBe("Needs a selection")
    runStudioCommand("select.feather", ask(without.engine))
    expect(asked).not.toHaveBeenCalled()

    const withSelection = fakeEngine([raster("a")], "a", {
      selection: { bounds: { x: 0, y: 0, width: 5, height: 5 } },
    })
    expect(feather.unavailable!(ask(withSelection.engine))).toBeUndefined()
    runStudioCommand("select.feather", ask(withSelection.engine))
    expect(asked).toHaveBeenCalledTimes(1)
    // The radius is the prompt's to give; nothing is sent until it is.
    expect(withSelection.sent).toEqual([])
  })

  test("aligning to the selection needs a selection", () => {
    const without = fakeEngine([raster("a")])
    runStudioCommand("layer.align.selection.left", context(without.engine))
    expect(without.sent).toEqual([])
    const withSelection = fakeEngine([raster("a")], "a", {
      selection: { bounds: { x: 0, y: 0, width: 5, height: 5 } },
    })
    runStudioCommand(
      "layer.align.selection.left",
      context(withSelection.engine)
    )
    expect(withSelection.sent).toEqual([
      { type: "alignLayer", id: "a", anchor: "left", to: "selection" },
    ])
  })

  test("groups are not aligned", () => {
    const group = {
      id: "g",
      kind: "group",
      name: "g",
      visible: true,
      children: [raster("a")],
    } as unknown as LayerSummary
    const { engine, sent } = fakeEngine([group])
    runStudioCommand("layer.align.canvas.left", context(engine, "g"))
    expect(sent).toEqual([])
  })

  test("the snapping toggle flips what the engine holds", () => {
    const on = fakeEngine([raster("a")], "a", { snapping: true })
    runStudioCommand("view.toggleSnapping", context(on.engine))
    const off = fakeEngine([raster("a")], "a", { snapping: false })
    runStudioCommand("view.toggleSnapping", context(off.engine))
    expect([...on.sent, ...off.sent]).toEqual([
      { type: "setSnapping", enabled: false },
      { type: "setSnapping", enabled: true },
    ])
  })

  test("the straight-edge toggle lays one in the middle of the window, or lifts it", () => {
    const seen = (view: Partial<CanvasView>, straightEdge: object | null) => {
      const { engine, sent } = fakeEngine([raster("a")], "a", {
        straightEdge,
        width: 200,
        height: 100,
        view: { ...DEFAULT_VIEW, ...view },
      })
      runStudioCommand("view.toggleStraightEdge", context(engine))
      return sent
    }
    expect([
      ...seen({}, null),
      // Panned 60 right at twice the size, so 30 left of the paper's middle.
      ...seen({ panX: 60, zoom: 2 }, null),
      ...seen({}, { x: 1, y: 2, angle: 0.5 }),
    ]).toEqual([
      { type: "setStraightEdge", edge: { x: 100, y: 50, angle: 0 } },
      { type: "setStraightEdge", edge: { x: 70, y: 50, angle: 0 } },
      { type: "setStraightEdge", edge: null },
    ])
  })

  test("the ruler and guide toggles flip what the engine holds", () => {
    const shown = fakeEngine([raster("a")], "a", {
      rulersVisible: true,
      guidesVisible: true,
    })
    runStudioCommand("view.toggleRulers", context(shown.engine))
    runStudioCommand("view.toggleGuides", context(shown.engine))
    const hidden = fakeEngine([raster("a")], "a", {
      rulersVisible: false,
      guidesVisible: false,
    })
    runStudioCommand("view.toggleRulers", context(hidden.engine))
    runStudioCommand("view.toggleGuides", context(hidden.engine))
    expect([...shown.sent, ...hidden.sent]).toEqual([
      { type: "setRulersVisible", visible: false },
      { type: "setGuidesVisible", visible: false },
      { type: "setRulersVisible", visible: true },
      { type: "setGuidesVisible", visible: true },
    ])
  })

  test("clearing guides is offered only when there are some", () => {
    const none = fakeEngine([raster("a")], "a", { guides: [] })
    const some = fakeEngine([raster("a")], "a", {
      guides: [{ id: "guide-1", axis: "x", position: 1 }],
    })
    const why = (engine: Engine) =>
      whyNotStudioCommand("view.clearGuides", context(engine))
    expect(why(none.engine)).toBe("No guides to clear")
    expect(why(some.engine)).toBeUndefined()
    runStudioCommand("view.clearGuides", context(some.engine))
    expect(some.sent).toEqual([{ type: "clearGuides" }])
  })
})

describe("filter commands", () => {
  const kinds = ["hsl", "brightnessContrast", "blur"] as const

  test("each opens its filter on the active paintable layer", () => {
    const { engine, sent } = fakeEngine([raster("a"), raster("b")], "b")
    for (const kind of kinds)
      runStudioCommand(`filter.${kind}`, context(engine))
    expect(sent).toEqual(
      kinds.map((kind) => ({ type: "beginFilter", id: "b", kind }))
    )
  })

  test("say what is wrong with a layer they are not for", () => {
    const group = {
      id: "g",
      kind: "group",
      name: "g",
      visible: true,
      children: [],
    } as unknown as LayerSummary
    const { engine } = fakeEngine([
      raster("locked", { locked: true }),
      raster("image", { image: {} } as Partial<LayerSummary>),
      raster("hidden", { visible: false }),
      raster("bare", { empty: true }),
      group,
      raster("ok"),
    ])
    for (const kind of kinds) {
      const why = (id: string) =>
        whyNotStudioCommand(`filter.${kind}`, context(engine, id))
      expect(why("locked")).toBe("locked is locked")
      expect(why("image")).toBe("image is a placed image")
      expect(why("hidden")).toBe("hidden is hidden")
      expect(why("bare")).toBe("Nothing on bare yet")
      expect(why("g")).toBe("g is a group")
      expect(why("ok")).toBeUndefined()
    }
  })

  test("the arrows nudge selected nodes on the node tool, a held key as one", () => {
    const { engine, sent } = fakeEngine([raster("a")], "a", {
      tool: "node",
      vectorNodes: [{ objectId: "p", index: 0 }],
      view: { zoom: 4 },
    })
    const resolver = createKeybindResolver(studioCommands, () =>
      context(engine)
    )
    const key = (
      key: string,
      mods: { shiftKey?: boolean; altKey?: boolean; repeat?: boolean } = {}
    ) =>
      resolver.keydown({
        key,
        shiftKey: false,
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        repeat: false,
        defaultPrevented: false,
        target: null,
        preventDefault: () => {},
        ...mods,
      })
    key("ArrowLeft")
    key("ArrowLeft", { repeat: true })
    key("ArrowDown", { shiftKey: true })
    key("ArrowRight", { altKey: true })
    expect(sent).toEqual([
      { type: "nudgeVectorNodes", dx: -2, dy: 0, repeat: false },
      { type: "nudgeVectorNodes", dx: -2, dy: 0, repeat: true },
      { type: "nudgeVectorNodes", dx: 0, dy: 20, repeat: false },
      { type: "nudgeVectorNodes", dx: 0.25, dy: 0, repeat: false },
    ])
  })

  test("Delete keeps the shape of selected nodes, Ctrl+Delete does not, objects otherwise", () => {
    const run = (extra: Record<string, unknown>) => {
      const { engine, sent } = fakeEngine([raster("a")], "a", extra)
      const resolver = createKeybindResolver(studioCommands, () =>
        context(engine)
      )
      for (const [key, ctrlKey] of [
        ["Delete", false],
        ["Backspace", true],
      ] as const)
        resolver.keydown({
          key,
          shiftKey: false,
          metaKey: false,
          ctrlKey,
          altKey: false,
          repeat: false,
          defaultPrevented: false,
          target: null,
          preventDefault: () => {},
        })
      return sent
    }
    expect(
      run({ tool: "node", vectorNodes: [{ objectId: "p", index: 0 }] })
    ).toEqual([
      { type: "deleteVectorNode" },
      { type: "deleteVectorNode", refit: false },
    ])
    expect(
      run({
        layers: [{ ...raster("v"), kind: "vector" }],
        activeLayerId: "v",
        tool: "objectSelect",
        vectorNodes: [],
        vectorSelection: ["p"],
      })
    ).toEqual([{ type: "deleteVectorObjects" }])
  })

  test("Insert and Shift+B insert and break at the selected nodes, and only then", () => {
    const run = (vectorNodes: unknown[]) => {
      const { engine, sent } = fakeEngine([raster("a")], "a", {
        tool: "node",
        vectorNodes,
      })
      const resolver = createKeybindResolver(studioCommands, () =>
        context(engine)
      )
      for (const [key, shiftKey] of [
        ["Insert", false],
        ["B", true],
      ] as const)
        resolver.keydown({
          key,
          shiftKey,
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          repeat: false,
          defaultPrevented: false,
          target: null,
          preventDefault: () => {},
        })
      return sent
    }
    expect(run([{ objectId: "p", index: 0 }])).toEqual([
      { type: "insertVectorNodes" },
      { type: "breakVectorNodes" },
    ])
    expect(run([])).toEqual([])
  })

  test("Shift+J, Alt+J and Alt+Delete join ends and delete segments when they fit", () => {
    const line = {
      id: "p",
      transform: [1, 0, 0, 1, 0, 0],
      geometry: {
        kind: "path",
        closed: false,
        nodes: [0, 1, 2].map((x) => ({ x, y: 0, in: null, out: null })),
      },
    }
    const run = (vectorNodes: unknown[]) => {
      const { engine, sent } = fakeEngine([raster("a")], "a", {
        tool: "node",
        vectorNodes,
        vectorPaths: [line],
      })
      const resolver = createKeybindResolver(studioCommands, () =>
        context(engine)
      )
      for (const [key, mods] of [
        ["J", { shiftKey: true }],
        ["j", { altKey: true }],
        ["Delete", { altKey: true }],
      ] as const)
        resolver.keydown({
          key,
          shiftKey: false,
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          repeat: false,
          defaultPrevented: false,
          target: null,
          preventDefault: () => {},
          ...mods,
        })
      return sent
    }
    // The two ends: joinable, but no segment between them.
    expect(
      run([
        { objectId: "p", index: 0 },
        { objectId: "p", index: 2 },
      ])
    ).toEqual([
      { type: "joinVectorNodes" },
      { type: "joinVectorNodes", segment: true },
    ])
    // A segment of the open path: its own ends join, closing it.
    expect(
      run([
        { objectId: "p", index: 0 },
        { objectId: "p", index: 1 },
      ])
    ).toEqual([
      { type: "joinVectorNodes" },
      { type: "joinVectorNodes", segment: true },
      { type: "deleteVectorSegments" },
    ])
  })

  test("< > [ ] H V transform selected nodes, and do what they did without", () => {
    const run = (vectorNodes: unknown[]) => {
      const { engine, sent } = fakeEngine([raster("a")], "a", {
        tool: "node",
        vectorNodes,
        shapeStyle: { ...DEFAULT_SHAPE_STYLE, stroke: true },
        view: { zoom: 4 },
      })
      const resolver = createKeybindResolver(studioCommands, () =>
        context(engine)
      )
      for (const [key, mods] of [
        ["<", { shiftKey: true }],
        ["]", {}],
        ["h", {}],
        ["v", {}],
        ["≥", { altKey: true }],
        ["[", { altKey: true, repeat: true }],
      ] as const)
        resolver.keydown({
          key,
          shiftKey: false,
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          repeat: false,
          defaultPrevented: false,
          target: null,
          preventDefault: () => {},
          ...mods,
        })
      return sent
    }
    const step = (transform: NodeTransform, repeat = false) => ({
      type: "transformVectorNodes" as const,
      transform,
      repeat,
    })
    expect(run([{ objectId: "p", index: 0 }])).toEqual([
      step({ kind: "scale", by: -2 }),
      step({ kind: "rotate", angle: Math.PI / 12 }),
      step({ kind: "flip", axis: "horizontal" }),
      step({ kind: "flip", axis: "vertical" }),
      step({ kind: "scale", by: 0.25 }),
      step({ kind: "rotate", arc: -0.25 }, true),
    ])
    expect(run([]).map((c) => c.type)).toEqual([
      "rotateView",
      "setShapeStyle",
      "flipView",
      "setTool",
    ])
  })

  test("Shift+C, S, Y and A set the selected nodes' type, and only then", () => {
    const run = (vectorNodes: unknown[]) => {
      const { engine, sent } = fakeEngine([raster("a")], "a", {
        tool: "node",
        vectorNodes,
      })
      const resolver = createKeybindResolver(studioCommands, () =>
        context(engine)
      )
      for (const key of ["C", "S", "Y", "A"])
        resolver.keydown({
          key,
          shiftKey: true,
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          repeat: false,
          defaultPrevented: false,
          target: null,
          preventDefault: () => {},
        })
      return sent
    }
    expect(run([{ objectId: "p", index: 0 }])).toEqual(
      (["cusp", "smooth", "symmetric", "auto"] as const).map((nodeType) => ({
        type: "setVectorNodeType",
        nodeType,
      }))
    )
    expect(run([])).toEqual([])
  })

  test("Shift+L and Shift+U shape selected segments; Shift+L lassos otherwise", () => {
    const line = {
      id: "p",
      transform: [1, 0, 0, 1, 0, 0],
      geometry: {
        kind: "path",
        closed: false,
        nodes: [
          { x: 0, y: 0, in: null, out: null, type: "cusp" },
          { x: 9, y: 0, in: null, out: null, type: "cusp" },
        ],
      },
    }
    const run = (vectorNodes: unknown[]) => {
      const { engine, sent } = fakeEngine([raster("a")], "a", {
        tool: "node",
        vectorPaths: [line],
        vectorNodes,
      })
      const resolver = createKeybindResolver(studioCommands, () =>
        context(engine)
      )
      for (const key of ["L", "U"])
        resolver.keydown({
          key,
          shiftKey: true,
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          repeat: false,
          defaultPrevented: false,
          target: null,
          preventDefault: () => {},
        })
      return sent
    }
    const both = [
      { objectId: "p", index: 0 },
      { objectId: "p", index: 1 },
    ]
    expect(run(both)).toEqual([
      { type: "setVectorSegmentShape", shape: "line" },
      { type: "setVectorSegmentShape", shape: "curve" },
    ])
    expect(run(both.slice(0, 1))).toEqual([
      { type: "setTool", tool: "polygonLasso" },
    ])
    // From the palette, the lasso is the lasso whatever is selected.
    const { engine, sent } = fakeEngine([raster("a")], "a", {
      tool: "node",
      vectorPaths: [line],
      vectorNodes: both,
    })
    runStudioCommand("tool.polygonLasso", context(engine))
    expect(sent).toEqual([{ type: "setTool", tool: "polygonLasso" }])
  })
})

test("the clean brush command asks the engine to discard its load", () => {
  const { engine, sent } = fakeEngine([raster("a")], "a", { brushDirty: true })
  runStudioCommand("brush.clean", context(engine))
  expect(sent).toEqual([{ type: "cleanBrush" }])
})

describe("undo and redo", () => {
  const press = (steps: Record<string, unknown>) => {
    const { engine, sent } = fakeEngine([raster("a")], "a", steps)
    const event = {
      key: "y",
      shiftKey: false,
      metaKey: false,
      ctrlKey: true,
      altKey: false,
      repeat: false,
      defaultPrevented: false,
      target: null,
      preventDefault: mock(() => {}),
    }
    createKeybindResolver(studioCommands, () => context(engine)).keydown(event)
    return { event, sent }
  }

  test("say when there is nothing to take back or put back", () => {
    const why = (id: string, steps: Record<string, unknown>) =>
      whyNotStudioCommand(
        id,
        context(fakeEngine([raster("a")], "a", steps).engine)
      )
    expect(why("edit.undo", { canUndo: false })).toBe("Nothing to undo")
    expect(why("edit.redo", { canRedo: false })).toBe("Nothing to redo")
    expect(why("edit.undo", { canUndo: true })).toBeUndefined()
    expect(why("edit.redo", { canRedo: true })).toBeUndefined()
  })

  test("their keys reach the engine all the same, and never the browser", () => {
    const { event, sent } = press({ canRedo: false })
    expect(sent).toEqual([{ type: "redo" }])
    expect(event.preventDefault).toHaveBeenCalled()
  })

  test("nothing is taken back while an earlier version is on the canvas", () => {
    const { event, sent } = press({ canRedo: true, previewingVersion: true })
    expect(sent).toEqual([])
    expect(event.preventDefault).toHaveBeenCalled()
  })
})

describe("with an earlier version on the canvas", () => {
  const preview = () =>
    fakeEngine([raster("a")], "a", {
      previewingVersion: true,
      guides: [{}],
      selection: {},
      view: { zoom: 1 },
    })

  test("only what leaves the painting alone works", () => {
    const { engine } = preview()
    const working = studioCommands
      .list()
      .filter(({ id }) => canRunStudioCommand(id, context(engine)))
    expect([...new Set(working.map(({ category }) => category))]).toEqual([
      "General",
      "View",
      "Document",
    ])
    const ids = working.map(({ id }) => id)
    expect(ids).toContain("view.fit")
    expect(ids).toContain("document.versionHistory")
    expect(ids).not.toContain("view.clearGuides")
    expect(ids).not.toContain("document.shareExport")
    expect(whyNotStudioCommand("tool.brush", context(engine))).toBe(
      "Not while an earlier version is shown"
    )
  })

  test("a command run past its reason does nothing either", () => {
    const { engine, sent } = preview()
    for (const { id, category, run } of studioCommands.list())
      if (category !== "View") run(context(engine))
      else if (id === "view.clearGuides") run(context(engine))
    expect(sent).toEqual([])
  })

  test("the held eyedropper does not start, and still ends", () => {
    const setSampling = mock(() => {})
    const { momentary } = studioCommands.get("tool.eyedropper")!
    const held = { ...context(preview().engine), setSampling }
    momentary!.start(held)
    expect(setSampling).not.toHaveBeenCalled()
    momentary!.end(held)
    expect(setSampling).toHaveBeenCalledWith(false)
  })
})

describe("the version history", () => {
  test("opens from its command, or says why it cannot", () => {
    const { engine } = fakeEngine([raster("a")], "a")
    const toggleHistory = mock(() => {})
    const open = { ...context(engine), toggleHistory }
    runStudioCommand("document.versionHistory", open)
    expect(toggleHistory).toHaveBeenCalledTimes(1)

    const signedOut = {
      ...open,
      whyNoHistory: () => "Sign in to keep earlier versions",
    }
    runStudioCommand("document.versionHistory", signedOut)
    expect(toggleHistory).toHaveBeenCalledTimes(1)
    expect(whyNotStudioCommand("document.versionHistory", signedOut)).toBe(
      "Sign in to keep earlier versions"
    )
  })
})

describe("Enter on a vector layer", () => {
  const entered = (tool: string, nodes = 0) => {
    const { engine, sent } = fakeEngine([raster("a")], "a", {
      tool,
      penNodes: Array.from({ length: nodes }, () => ({})),
    })
    if (canRunStudioCommand("path.closePolygon", context(engine)))
      runStudioCommand("path.closePolygon", context(engine))
    return sent
  }

  test("ends what is being drawn: a polygon closed, a pen path left open", () => {
    expect(entered("polygon")).toEqual([{ type: "closePolygon" }])
    expect(entered("pen", 2)).toEqual([{ type: "finishPenPath" }])
  })

  test("does nothing with a single node, or another tool", () => {
    expect(entered("pen", 1)).toEqual([])
    expect(entered("node", 3)).toEqual([])
  })
})

describe("reasons", () => {
  test("every command that can be refused says why, in a few words", () => {
    // Nothing selected, nothing drawn, on a group: refused all it can be.
    const group = {
      id: "g",
      kind: "group",
      name: "Trees",
      visible: true,
      children: [],
    } as unknown as LayerSummary
    const nothing = {
      canUndo: false,
      canRedo: false,
      guides: [],
      penNodes: [],
      selection: null,
      vectorNodes: [],
      vectorPaths: [],
      vectorSelection: [],
      wet: false,
    }
    const { engine } = fakeEngine([group], "g", nothing)
    const reasons = studioCommands
      .list()
      .flatMap(({ id }) => whyNotStudioCommand(id, context(engine)) ?? [])
    expect(reasons.length).toBeGreaterThan(40)
    for (const reason of reasons) {
      expect(reason).toMatch(/^[A-Z][^.…]*[^.…\s]$/)
      expect(reason.length).toBeLessThanOrEqual(45)
    }
    expect(whyNotStudioCommand("node.delete", context(engine))).toBe(
      "Needs the node tool and a selected node"
    )
  })
})
