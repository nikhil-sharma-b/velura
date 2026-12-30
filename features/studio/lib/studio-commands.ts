import {
  FILTER_LABELS,
  type AlignAnchor,
  type Engine,
  type EngineCommand,
  type EngineSnapshot,
  type FilterKind,
  type LayerSummary,
  filterRefusal,
  type NodeTransform,
  canJoin,
  docToScreen,
  invertMatrix,
  type JoinMode,
  selectedSegments,
} from "@/engine"
import { createRegistry, type Command } from "@/features/commands/lib/registry"

import type { SettingsSection } from "@/features/settings/lib/sections"

import { findSummary, leafCount } from "./layer-tree"
import { writeRulersVisible } from "./ruler-preference"
import { markTarget, steppedSize, toolSize } from "./tool-settings"

/** One press of a zoom key or button, which is a comfortable step by eye. */
export const ZOOM_STEP = 1.25
/** One press of a rotate key: fifteen degrees, so a quarter turn is six. */
export const ROTATE_STEP = Math.PI / 12
/** One press of an arrow key, in CSS pixels: a nudge, not a leap. */
const PAN_STEP = 40
/** One arrow press on selected nodes, in document pixels, and with Shift. */
const NODE_NUDGE = 2
const NODE_NUDGE_FAR = 20

/** Document px a scale key grows the selected nodes' bounds by each side. */
const NODE_SCALE_STEP = 2
/** A rotate key's turn of the selected nodes: 15°, as in Inkscape. */
const NODE_ROTATE_STEP = Math.PI / 12

/** What the studio's commands act on, read fresh each time one runs. */
export interface StudioContext {
  engine: Engine | null
  /**
   * The layer a layer command acts on: the row whose button was pressed, or,
   * from a key, the active layer.
   */
  layerId?: string
  /** How much of the right of the window fitting and resetting leaves clear. */
  occludedRight: () => number
  /** The eyedropper is held: the next click on the canvas samples. */
  setSampling: (sampling: boolean) => void
  /** Opens the command palette, or closes it when it is open. */
  togglePalette: () => void
  /** Opens the Settings dialog at one of its sections. */
  openSettings: (section: SettingsSection) => void
  /** Hides every control so only the canvas is left, or brings them back. */
  toggleZen: () => void
  /** Shows the tools on every edge, or hides them all when all are showing. */
  toggleEdges: () => void
  /** Opens the Share & export card, or closes it when it is open. */
  toggleShareExport: () => void
  /** Opens the version history, or closes it when it is open. */
  toggleHistory: () => void
  /** Why the version history cannot be opened right now, if it cannot. */
  whyNoHistory: () => string | undefined
  /**
   * Opens the feather card (04), which asks how far to feather the
   * selection and feathers it once the artist says; cancelling asks nothing
   * of the engine.
   */
  openFeather: () => void
  /**
   * Asks the artist to confirm emptying a layer, and clears it only once they
   * do; cancelling asks nothing of the engine.
   */
  confirmClear: (layer: LayerSummary) => void
  /** As `confirmClear`, for deleting a layer or a group. */
  confirmDelete: (layer: LayerSummary) => void
}

type StudioCommand = Command<StudioContext>
/** What a command does, and why it can't where it can't. */
type Rule = Pick<StudioCommand, "unavailable" | "run">

/** The command that opens the palette, which the palette itself leaves out. */
export const PALETTE_COMMAND = "palette.toggle"

const NO_CANVAS = "The canvas isn't ready"
export const STILL_LOADING = "The painting is still loading"
const NO_SELECTION = "Needs a selection"
const NO_NODES = "Needs the node tool and a selected node"

const needsEngine = ({ engine }: StudioContext) =>
  engine ? undefined : NO_CANVAS

function dispatching(
  command: EngineCommand | ((context: StudioContext) => EngineCommand)
): Rule {
  return {
    unavailable: needsEngine,
    run: (context) =>
      void context.engine?.dispatch(
        typeof command === "function" ? command(context) : command
      ),
  }
}

/** An earlier version is on the canvas in place of the painting. */
const previewing = ({ engine }: StudioContext) =>
  !!engine?.getSnapshot().previewingVersion

/** What still works then, as it leaves the painting alone. */
const worksInPreview = ({ category, id }: StudioCommand) =>
  category === "General" ||
  (category === "View" && id !== "view.clearGuides") ||
  id === "document.versionHistory"

/** The commands, with every other one of them doing nothing in a preview. */
const offInPreview = (commands: readonly StudioCommand[]): StudioCommand[] =>
  commands.map((command) => {
    if (worksInPreview(command)) return command
    const { momentary } = command
    return {
      ...command,
      unavailable: (context) =>
        previewing(context)
          ? "Not while an earlier version is shown"
          : command.unavailable?.(context),
      run: (context, input) => {
        if (!previewing(context)) command.run(context, input)
      },
      ...(momentary && {
        momentary: {
          start: (context: StudioContext) => {
            if (!previewing(context)) momentary.start(context)
          },
          end: momentary.end,
        },
      }),
    }
  })

/**
 * Undo or redo. Their keys always reach the engine: a stroke, a transform or
 * an outline under way is undo's to take back before there is any step, and a
 * step just made may not have been counted yet.
 */
function history(type: "undo" | "redo"): Rule & { ownsKeys: true } {
  return {
    ownsKeys: true,
    unavailable: ({ engine }) => {
      if (!engine) return NO_CANVAS
      const { canUndo, canRedo, loading } = engine.getSnapshot()
      if (loading) return STILL_LOADING
      if (!(type === "undo" ? canUndo : canRedo)) return `Nothing to ${type}`
    },
    run: ({ engine }) => void engine?.dispatch({ type }),
  }
}

const needsSelection = ({ engine }: StudioContext) =>
  engine?.getSnapshot().selection ? undefined : NO_SELECTION

/**
 * A command for the selection there is, or for what else it says is `held`.
 * Its keys are the browser's own for a bookmark, the downloads and the
 * inspector, so with nothing selected they are kept, and do nothing.
 */
function onSelection(
  command: EngineCommand,
  held: (snapshot: EngineSnapshot) => boolean = () => false
): Rule & { ownsKeys: true } {
  return {
    ownsKeys: true,
    unavailable: (context) =>
      context.engine && held(context.engine.getSnapshot())
        ? undefined
        : needsSelection(context),
    run: ({ engine }) => {
      if (!engine) return
      const snapshot = engine.getSnapshot()
      const { selection, selectionGesture, selectionDue } = snapshot
      // A shape just let go of may not have been made the selection yet, which
      // the engine does before it runs a command. A polygon is not let go of.
      // Nor may a wand click on a painting still loading, which it does first.
      const landing =
        selectionDue ||
        (selectionGesture && selectionGesture.shape !== "polygon")
      if (selection || landing || held(snapshot)) void engine.dispatch(command)
    },
  }
}

/** Whether a vector tool holds nodes or objects, which Deselect lets go of. */
const holdsObjects = ({ tool, vectorNodes, vectorSelection }: EngineSnapshot) =>
  (tool === "node" && vectorNodes.length > 0) ||
  ((tool === "node" || tool === "objectSelect") && vectorSelection.length > 0)

/** A command for the node tool only, so its keys stay free elsewhere. */
function onNodeTool(command: EngineCommand): Rule {
  return {
    ...dispatching(command),
    unavailable: ({ engine }) =>
      engine?.getSnapshot().tool === "node" &&
      engine.getSnapshot().vectorPaths.length > 0
        ? undefined
        : "Needs the node tool and a shape",
  }
}

/** Whether the arrows would move nodes: the node tool, with some selected. */
const nodesSelected = (engine: Engine | null) =>
  !!engine &&
  engine.getSnapshot().tool === "node" &&
  engine.getSnapshot().vectorNodes.length > 0

const needsNodes = ({ engine }: StudioContext) =>
  nodesSelected(engine) ? undefined : NO_NODES

/**
 * Nudges the selected nodes by `step` document pixels in the direction
 * (`x`, `y`); a held key's repeats join the first press as one undo step.
 */
function nudging(x: number, y: number, step: (engine: Engine) => number): Rule {
  return {
    unavailable: needsNodes,
    run: ({ engine }, input) => {
      if (!engine) return
      const by = step(engine)
      void engine.dispatch({
        type: "nudgeVectorNodes",
        dx: x * by,
        dy: y * by,
        repeat: input?.repeat,
      })
    },
  }
}

/**
 * An arrow: nudges the selected nodes on the node tool by `step`, pans the
 * view otherwise, as the arrows always have with or without a modifier.
 */
function panOrNudge(
  x: number,
  y: number,
  step: (engine: Engine) => number = () => NODE_NUDGE
): Rule {
  const nudge = nudging(x, y, step)
  return {
    unavailable: needsEngine,
    run: (context, input) =>
      nodesSelected(context.engine)
        ? nudge.run(context, input)
        : void context.engine?.dispatch({
            type: "panView",
            dx: -x * PAN_STEP,
            dy: -y * PAN_STEP,
          }),
  }
}

/** A command for the selected nodes, unavailable with none selected. */
function onSelectedNodes(command: EngineCommand): Rule {
  return {
    ...dispatching(command),
    unavailable: needsNodes,
  }
}

/** Whether the node tool has a segment selected: both its ends. */
function segmentsSelected(engine: Engine | null): boolean {
  if (!nodesSelected(engine)) return false
  const { vectorPaths, vectorNodes } = engine!.getSnapshot()
  return selectedSegments(vectorPaths, vectorNodes).length > 0
}

/** A command for the selected segments, unavailable with none selected. */
function onSelectedSegments(command: EngineCommand): Rule {
  return {
    ...dispatching(command),
    unavailable: ({ engine }) =>
      segmentsSelected(engine)
        ? undefined
        : "Needs the node tool and a selected segment",
  }
}

/** The pen has a path under way with enough of it to be left open. */
function penPathOpen(engine: Engine | null) {
  const snapshot = engine?.getSnapshot()
  return snapshot?.tool === "pen" && snapshot.penNodes.length >= 2
}

/** `command` with nodes selected, else what `otherwise` does. */
function nodesOr(command: EngineCommand | Rule, otherwise: Rule): Rule {
  const nodes = "type" in command ? onSelectedNodes(command) : command
  return {
    unavailable: (context) =>
      nodesSelected(context.engine)
        ? undefined
        : otherwise.unavailable?.(context),
    run: (context, input) =>
      nodesSelected(context.engine)
        ? nodes.run(context, input)
        : otherwise.run(context, input),
  }
}

/**
 * Transforms the selected nodes by `step` (`<` `>` `[` `]` `H` `V`); a held
 * key's repeats join the first press as one undo step.
 */
function transforming(step: (engine: Engine) => NodeTransform): Rule {
  return {
    unavailable: needsNodes,
    run: ({ engine }, input) =>
      void engine?.dispatch({
        type: "transformVectorNodes",
        transform: step(engine),
        repeat: input?.repeat,
      }),
  }
}

/** One screen pixel, in document pixels. */
const screenPixel = (engine: Engine) => 1 / engine.getSnapshot().view.zoom

/** A join of the two selected end nodes, available only when they fit. */
function onJoinableEnds(command: EngineCommand, mode: JoinMode): Rule {
  return {
    ...dispatching(command),
    unavailable: ({ engine }) => {
      if (!engine) return NO_CANVAS
      const { vectorPaths, vectorNodes, vectorSelection, tool } =
        engine.getSnapshot()
      // Picked nodes say which ends only while the node tool is held.
      const joins = canJoin(
        vectorPaths,
        tool === "node" ? vectorNodes : [],
        mode,
        vectorSelection
      )
      return joins ? undefined : "Needs two open ends"
    },
  }
}

function onVectorSelection(command: EngineCommand): Rule {
  return {
    ...dispatching(command),
    unavailable: ({ engine }) => {
      if (!engine) return NO_CANVAS
      const snapshot = engine.getSnapshot()
      const layer = findSummary(snapshot.layers, snapshot.activeLayerId)
      if (layer?.kind !== "vector") return "Needs a vector layer"
      if (layer.locked) return `${layer.name} is locked`
      if (!snapshot.vectorSelection.length) return "Needs a selected object"
    },
  }
}

/** The layer a layer command acts on, if it is still there. */
function targetLayer({ engine, layerId }: StudioContext) {
  if (!engine) return
  const snapshot = engine.getSnapshot()
  return findSummary(snapshot.layers, layerId ?? snapshot.activeLayerId)
}

/**
 * A command on one layer, for as long as that layer exists and nothing
 * `refuses` it; the layer is looked up when it runs, never closed over.
 */
function onLayer(
  command: (layer: LayerSummary) => EngineCommand,
  refuses?: (layer: LayerSummary, context: StudioContext) => string | undefined
): Rule {
  return {
    unavailable: (context) => {
      const layer = targetLayer(context)
      return layer ? refuses?.(layer, context) : "Needs a layer"
    },
    run: (context) => {
      const layer = targetLayer(context)
      if (layer) void context.engine?.dispatch(command(layer))
    },
  }
}

const isPhoto = (layer: LayerSummary) =>
  layer.kind === "raster" && !!layer.image

/** What a layer is, for a command that is not for one of its kind. */
const isA = (layer: LayerSummary) =>
  `${layer.name} is ${
    layer.kind === "group"
      ? "a group"
      : layer.kind === "vector"
        ? "a vector layer"
        : "a placed image"
  }`

/** For what moves pixels: paint, or a photo with its original to redraw from. */
const refusesMoving = (layer: LayerSummary) => {
  if (layer.kind !== "raster") return isA(layer)
  if (layer.image && !layer.placed) return `${layer.name}'s original is missing`
}
const refusesMaskless = (layer: LayerSummary) =>
  layer.mask ? undefined : `${layer.name} has no mask`

export const ALIGN_ANCHORS: readonly [AlignAnchor, string][] = [
  ["left", "left edges"],
  ["hcenter", "horizontal centres"],
  ["right", "right edges"],
  ["top", "top edges"],
  ["vcenter", "vertical centres"],
  ["bottom", "bottom edges"],
]

/**
 * Align commands (15): each anchor against the canvas, and against the
 * selection while there is one. A group has no pixels of its own to move.
 */
function alignCommands(): StudioCommand[] {
  return (["canvas", "selection"] as const).flatMap((to) =>
    ALIGN_ANCHORS.map(([anchor, lines]) => ({
      id: `layer.align.${to}.${anchor}`,
      label: `Align ${lines} to ${to}`,
      category: "Layers",
      ...onLayer(
        (layer): EngineCommand => ({
          type: "alignLayer",
          id: layer.id,
          anchor,
          to,
        }),
        (layer, { engine }) => {
          if (layer.kind !== "raster") return isA(layer)
          if (to === "selection" && !engine?.getSnapshot().selection)
            return NO_SELECTION
        }
      ),
    }))
  )
}

/**
 * Size is read from the engine rather than closed over, so holding the key
 * steps from the size the last press left rather than repeating one.
 */
function resize(direction: 1 | -1): Rule {
  return {
    unavailable: needsEngine,
    run: ({ engine }) => {
      if (!engine) return
      // Whichever tool is in the hand keeps its own size.
      const size = toolSize(engine.getSnapshot())
      const next = size.disabled ? undefined : steppedSize(size, direction)
      if (next === undefined) return
      void engine.dispatch(size.set(next))
    },
  }
}

/** The eraser is in the hand over shapes, which it can take whole. */
function erasingShapes(engine: Engine): boolean {
  const snapshot = engine.getSnapshot()
  return snapshot.tool === "eraser" && markTarget(snapshot).onVectorLayer
}

/**
 * Every action the studio offers, in one place. Navigation and size are
 * unmodified keys: the hand that reaches for them is the one not holding the
 * pen, and it should not have to hold a modifier too.
 */
export const studioCommands = createRegistry<StudioContext>(
  offInPreview([
    {
      id: PALETTE_COMMAND,
      label: "Command palette",
      category: "General",
      keybinds: ["mod+k"],
      repeat: false,
      run: ({ togglePalette }) => togglePalette(),
    },
    {
      // Its id is what a key given to it is stored under, from when it was
      // called Preferences.
      id: "preferences.open",
      label: "Settings",
      category: "General",
      keybinds: ["mod+,"],
      repeat: false,
      run: ({ openSettings }) => openSettings("general"),
    },
    {
      // Sections of Settings, by the names someone looking for them types into
      // the palette.
      id: "preferences.shortcuts",
      label: "Keyboard shortcuts",
      category: "General",
      keybinds: [],
      repeat: false,
      run: ({ openSettings }) => openSettings("shortcuts"),
    },
    {
      id: "preferences.pen",
      label: "Pen settings",
      category: "General",
      keybinds: [],
      repeat: false,
      run: ({ openSettings }) => openSettings("pen"),
    },
    {
      // F, where Photoshop cycles its screen modes. Not Tab: in a browser Tab
      // is how the keyboard moves between the controls, and zen should not
      // cost anyone that.
      id: "view.zen",
      label: "Zen mode",
      category: "View",
      keybinds: ["f"],
      repeat: false,
      run: ({ toggleZen }) => toggleZen(),
    },
    {
      // Tab stays the keyboard's way between the controls, so the tools take
      // the key above it.
      id: "view.toggleEdges",
      label: "Show or hide tools",
      category: "View",
      keybinds: ["`"],
      repeat: false,
      run: ({ toggleEdges }) => toggleEdges(),
    },
    {
      id: "edit.undo",
      label: "Undo",
      category: "Edit",
      keybinds: ["mod+z"],
      ...history("undo"),
    },
    {
      id: "edit.redo",
      label: "Redo",
      category: "Edit",
      keybinds: ["mod+shift+z", "mod+y", "mod+shift+y"],
      ...history("redo"),
    },
    {
      id: "brush.clean",
      label: "Clean brush",
      category: "Tools",
      keybinds: [],
      ...dispatching({ type: "cleanBrush" }),
    },
    {
      id: "tool.brush",
      label: "Brush tool",
      category: "Tools",
      keybinds: ["b"],
      ...dispatching({ type: "setTool", tool: "brush" }),
    },
    {
      id: "tool.eraser",
      label: "Eraser tool",
      category: "Tools",
      keybinds: ["e"],
      // Pressed again over shapes, the key swaps what the eraser takes, as
      // Erases on the brush card does; held down, it does not go on swapping.
      repeat: false,
      unavailable: needsEngine,
      run: ({ engine }, key) => {
        if (!engine) return
        void engine.dispatch(
          key && erasingShapes(engine)
            ? {
                type: "setVectorEraser",
                mode:
                  engine.getSnapshot().vectorEraser === "pixel"
                    ? "object"
                    : "pixel",
              }
            : { type: "setTool", tool: "eraser" }
        )
      },
    },
    {
      // S, free of every other default; Shift+S is the node tool's.
      id: "tool.smudge",
      label: "Smudge tool",
      category: "Tools",
      keybinds: ["s"],
      ...dispatching({ type: "setTool", tool: "smudge" }),
    },
    {
      // M, the marquee in every editor the hand learned on; Shift for the
      // ellipse, since there is no second marquee key to cycle to.
      id: "tool.rectSelect",
      label: "Rectangle selection tool",
      category: "Tools",
      keybinds: ["m"],
      ...dispatching({ type: "setTool", tool: "rectSelect" }),
    },
    {
      id: "tool.ellipseSelect",
      label: "Ellipse selection tool",
      category: "Tools",
      keybinds: ["shift+m"],
      ...dispatching({ type: "setTool", tool: "ellipseSelect" }),
    },
    {
      // L for the lasso, as M is for the marquee; Shift for the polygonal one.
      id: "tool.lasso",
      label: "Lasso selection tool",
      category: "Tools",
      keybinds: ["l"],
      ...dispatching({ type: "setTool", tool: "lasso" }),
    },
    {
      id: "tool.polygonLasso",
      label: "Polygonal lasso selection tool",
      category: "Tools",
      // On the node tool with segments selected, the key makes them lines
      // (Inkscape); everywhere else, and from the palette, it is the lasso.
      keybinds: ["shift+l"],
      unavailable: needsEngine,
      run: (context, key) =>
        void context.engine?.dispatch(
          key && segmentsSelected(context.engine)
            ? { type: "setVectorSegmentShape", shape: "line" }
            : { type: "setTool", tool: "polygonLasso" }
        ),
    },
    {
      // W, the wand in every editor the hand learned on.
      id: "tool.magicWand",
      label: "Magic wand tool",
      category: "Tools",
      keybinds: ["w"],
      ...dispatching({ type: "setTool", tool: "magicWand" }),
    },
    {
      // Shift+V: V is the move tool elsewhere, and this moves only the outline.
      id: "tool.moveSelection",
      label: "Move selection outline tool",
      category: "Tools",
      keybinds: ["shift+v"],
      ...dispatching({ type: "setTool", tool: "moveSelection" }),
    },
    {
      // V, the selection tool in every vector editor the hand learned on.
      id: "tool.objectSelect",
      label: "Object selection tool",
      category: "Tools",
      keybinds: ["v"],
      ...nodesOr(
        transforming(() => ({ kind: "flip", axis: "vertical" })),
        dispatching({ type: "setTool", tool: "objectSelect" })
      ),
    },
    {
      // U, the shape tool in every editor the hand learned on.
      id: "tool.rectangle",
      label: "Rectangle tool",
      category: "Tools",
      keybinds: ["u"],
      ...dispatching({ type: "setTool", tool: "rectangle" }),
    },
    {
      id: "tool.ellipse",
      label: "Ellipse tool",
      category: "Tools",
      ...dispatching({ type: "setTool", tool: "ellipse" }),
    },
    {
      id: "tool.line",
      label: "Line tool",
      category: "Tools",
      ...dispatching({ type: "setTool", tool: "line" }),
    },
    {
      id: "tool.polygon",
      label: "Polygon tool",
      category: "Tools",
      ...dispatching({ type: "setTool", tool: "polygon" }),
    },
    {
      id: "tool.pen",
      label: "Pen tool",
      category: "Tools",
      keybinds: ["p"],
      ...dispatching({ type: "setTool", tool: "pen" }),
    },
    {
      id: "tool.node",
      label: "Node tool",
      category: "Tools",
      keybinds: ["n"],
      ...dispatching({ type: "setTool", tool: "node" }),
    },
    {
      id: "node.next",
      label: "Select next node",
      category: "Nodes",
      keybinds: ["tab"],
      ...onNodeTool({ type: "stepVectorNode", direction: 1 }),
    },
    {
      id: "node.previous",
      label: "Select previous node",
      category: "Nodes",
      keybinds: ["shift+tab"],
      ...onNodeTool({ type: "stepVectorNode", direction: -1 }),
    },
    {
      id: "tool.pressure",
      label: "Vector brush tool",
      category: "Tools",
      ...dispatching({ type: "setTool", tool: "pressure" }),
    },
    {
      id: "path.finish",
      label: "Finish open pen path",
      category: "Tools",
      ...dispatching({ type: "finishPenPath" }),
      unavailable: ({ engine }) =>
        penPathOpen(engine) ? undefined : "Needs the pen tool and an open path",
    },
    {
      id: "path.closePolygon",
      label: "Close polygon",
      category: "Tools",
      keybinds: ["enter"],
      // Enter ends what is being drawn: with the pen, a path left open.
      ...dispatching(({ engine }) => ({
        type: penPathOpen(engine) ? "finishPenPath" : "closePolygon",
      })),
      unavailable: ({ engine }) =>
        engine?.getSnapshot().tool === "polygon" || penPathOpen(engine)
          ? undefined
          : "Needs the polygon tool",
    },
    {
      id: "node.delete",
      label: "Delete selected nodes",
      category: "Nodes",
      ...onSelectedNodes({ type: "deleteVectorNode" }),
    },
    {
      id: "node.deleteWithoutRefit",
      label: "Delete selected nodes without keeping the shape",
      category: "Nodes",
      keybinds: ["mod+delete", "mod+backspace"],
      ...onSelectedNodes({ type: "deleteVectorNode", refit: false }),
    },
    {
      id: "node.insert",
      label: "Insert nodes in selected segments",
      category: "Nodes",
      // Mac keyboards have no Insert key.
      keybinds: ["insert", "shift+i"],
      ...onSelectedNodes({ type: "insertVectorNodes" }),
    },
    {
      id: "node.break",
      label: "Break path at selected nodes",
      category: "Nodes",
      keybinds: ["shift+b"],
      ...onSelectedNodes({ type: "breakVectorNodes" }),
    },
    {
      id: "node.join",
      label: "Join selected curves",
      category: "Nodes",
      keybinds: ["shift+j"],
      ...onJoinableEnds({ type: "joinVectorNodes" }, "merge"),
    },
    {
      id: "node.joinWithSegment",
      label: "Join selected curves with a segment",
      category: "Nodes",
      keybinds: ["alt+j"],
      ...onJoinableEnds({ type: "joinVectorNodes", segment: true }, "segment"),
    },
    {
      id: "segment.delete",
      label: "Delete selected segments",
      category: "Nodes",
      keybinds: ["alt+delete", "alt+backspace"],
      ...onSelectedSegments({ type: "deleteVectorSegments" }),
    },
    {
      id: "segment.line",
      label: "Make selected segments lines",
      category: "Nodes",
      // Shift+L reaches it through the polygonal lasso's binding, above.
      ...onSelectedSegments({ type: "setVectorSegmentShape", shape: "line" }),
    },
    {
      id: "segment.curve",
      label: "Make selected segments curves",
      category: "Nodes",
      keybinds: ["shift+u"],
      ...onSelectedSegments({ type: "setVectorSegmentShape", shape: "curve" }),
    },
    {
      id: "node.cusp",
      label: "Make selected nodes cusp",
      category: "Nodes",
      keybinds: ["shift+c"],
      ...onSelectedNodes({ type: "setVectorNodeType", nodeType: "cusp" }),
    },
    {
      id: "node.smooth",
      label: "Make selected nodes smooth",
      category: "Nodes",
      keybinds: ["shift+s"],
      ...onSelectedNodes({ type: "setVectorNodeType", nodeType: "smooth" }),
    },
    {
      id: "node.symmetric",
      label: "Make selected nodes symmetric",
      category: "Nodes",
      keybinds: ["shift+y"],
      ...onSelectedNodes({ type: "setVectorNodeType", nodeType: "symmetric" }),
    },
    {
      id: "node.auto",
      label: "Make selected nodes auto-smooth",
      category: "Nodes",
      keybinds: ["shift+a"],
      ...onSelectedNodes({ type: "setVectorNodeType", nodeType: "auto" }),
    },
    {
      id: "node.flipHorizontal",
      label: "Flip selected nodes horizontally",
      category: "Nodes",
      // H reaches it through the canvas flip's binding, which hands over to
      // the nodes while any are selected.
      ...transforming(() => ({ kind: "flip", axis: "horizontal" })),
    },
    {
      id: "node.flipVertical",
      label: "Flip selected nodes vertically",
      category: "Nodes",
      // V reaches it through the object selection tool's binding, which hands
      // over to the nodes while any are selected, as H does for the canvas.
      ...transforming(() => ({ kind: "flip", axis: "vertical" })),
    },
    // Alt steps by one screen pixel. A Mac's Option turns these keys into
    // other characters, so those are bound beside the plain ones.
    {
      id: "node.scaleDownPixel",
      label: "Scale selected nodes down one screen pixel",
      category: "Nodes",
      keybinds: ["alt+,", "alt+<", "alt+≤", "alt+¯"],
      ...transforming((engine) => ({
        kind: "scale",
        by: -screenPixel(engine),
      })),
    },
    {
      id: "node.scaleUpPixel",
      label: "Scale selected nodes up one screen pixel",
      category: "Nodes",
      keybinds: ["alt+.", "alt+>", "alt+≥", "alt+˘"],
      ...transforming((engine) => ({ kind: "scale", by: screenPixel(engine) })),
    },
    {
      id: "node.rotateLeftPixel",
      label: "Rotate selected nodes left one screen pixel",
      category: "Nodes",
      keybinds: ["alt+[", "alt+“"],
      ...transforming((engine) => ({
        kind: "rotate",
        arc: -screenPixel(engine),
      })),
    },
    {
      id: "node.rotateRightPixel",
      label: "Rotate selected nodes right one screen pixel",
      category: "Nodes",
      keybinds: ["alt+]", "alt+‘"],
      ...transforming((engine) => ({
        kind: "rotate",
        arc: screenPixel(engine),
      })),
    },
    {
      id: "object.transform",
      label: "Transform objects",
      category: "Objects",
      ...onVectorSelection({ type: "beginVectorTransform" }),
    },
    {
      id: "object.duplicate",
      label: "Duplicate objects",
      category: "Objects",
      ...onVectorSelection({ type: "duplicateVectorObjects" }),
    },
    {
      id: "object.delete",
      label: "Delete objects",
      category: "Objects",
      // With nodes selected the key deletes them, keeping the shape, as the
      // node tool's own Delete does in Inkscape.
      keybinds: ["delete", "backspace"],
      ...nodesOr(
        { type: "deleteVectorNode" },
        onVectorSelection({ type: "deleteVectorObjects" })
      ),
    },
    {
      // Escape lets go of an outline half drawn, the polygonal lasso's above
      // all, as it does in every editor with one. With none, the key is free
      // for what else it does, such as taking down an error.
      id: "select.abandonOutline",
      label: "Cancel selection",
      category: "Select",
      keybinds: ["escape"],
      ...dispatching({ type: "abandonSelectionGesture" }),
      unavailable: ({ engine }) =>
        engine?.canAbandonGesture() ? undefined : "Nothing to cancel",
    },
    {
      id: "select.all",
      label: "Select all",
      category: "Select",
      keybinds: ["mod+a"],
      ...dispatching({ type: "selectAll" }),
    },
    {
      id: "select.deselect",
      label: "Deselect",
      category: "Select",
      keybinds: ["mod+d"],
      ...onSelection({ type: "deselect" }, holdsObjects),
    },
    {
      id: "select.invert",
      label: "Invert selection",
      category: "Select",
      keybinds: ["mod+shift+i"],
      ...onSelection({ type: "invertSelection" }),
    },
    {
      // Unbound by default: shift+f6 elsewhere, which no hand reaches for.
      id: "select.feather",
      label: "Feather selection",
      category: "Select",
      unavailable: needsSelection,
      run: (context) => context.openFeather(),
    },
    {
      // Layer via copy, on the key every editor the hand learned on gives it.
      id: "select.copyToLayer",
      label: "Copy selection to new layer",
      category: "Select",
      keybinds: ["mod+j"],
      ...onSelection({ type: "copySelectionToLayer" }),
    },
    {
      // A held modifier rather than a tool (D-input): the canvas samples while
      // it is down, and painting resumes the moment it is let go.
      id: "tool.eyedropper",
      label: "Eyedropper",
      category: "Tools",
      keybinds: ["alt"],
      run: () => {},
      momentary: {
        start: ({ setSampling }) => setSampling(true),
        end: ({ setSampling }) => setSampling(false),
      },
    },
    // The brackets, because that is where every hand trained on Photoshop,
    // Procreate, Krita or Clip Studio already reaches — a size change is the
    // adjustment made most often, and it should not cost a trip to a panel.
    {
      id: "brush.sizeUp",
      label: "Increase brush size",
      category: "Brush",
      keybinds: ["]"],
      // With nodes selected the brackets turn them, as in Inkscape.
      ...nodesOr(
        transforming(() => ({ kind: "rotate", angle: NODE_ROTATE_STEP })),
        resize(1)
      ),
    },
    {
      id: "brush.sizeDown",
      label: "Decrease brush size",
      category: "Brush",
      keybinds: ["["],
      ...nodesOr(
        transforming(() => ({ kind: "rotate", angle: -NODE_ROTATE_STEP })),
        resize(-1)
      ),
    },
    {
      // Unbound by default: wet paint dries by itself, and this is for the
      // moment a wash looks right.
      id: "brush.dryNow",
      label: "Dry now",
      category: "Brush",
      unavailable: ({ engine }) =>
        engine?.getSnapshot().wet ? undefined : "Nothing is wet",
      run: ({ engine }) => void engine?.dispatch({ type: "dryNow" }),
    },
    {
      // Unbound by default, as Dry now is: a wash kept workable until the
      // artist dries it (fluid brushes 18).
      id: "brush.toggleDryingPaused",
      label: "Pause or resume drying",
      category: "Brush",
      ...dispatching(({ engine }) => ({
        type: "setDryingPaused",
        paused: !engine?.getSnapshot().dryingPaused,
      })),
    },
    {
      id: "layer.add",
      label: "Add layer",
      category: "Layers",
      ...dispatching({ type: "addLayer" }),
    },
    {
      id: "layer.addVector",
      label: "Add vector layer",
      category: "Layers",
      ...dispatching({ type: "addVectorLayer" }),
    },
    {
      id: "layer.group",
      label: "Group active layer",
      category: "Layers",
      ...dispatching({ type: "addGroup" }),
    },
    {
      id: "layer.duplicate",
      label: "Duplicate layer",
      category: "Layers",
      ...onLayer((layer) => ({ type: "duplicateLayer", id: layer.id })),
    },
    {
      id: "layer.clear",
      label: "Clear layer",
      category: "Layers",
      ...onLayer(
        (layer) => ({ type: "clearLayer", id: layer.id }),
        (layer) => {
          if (layer.kind === "group" || isPhoto(layer)) return isA(layer)
          if (layer.locked) return `${layer.name} is locked`
        }
      ),
      // Clearing wipes every mark on the layer, so it waits for a yes.
      run: (context) => {
        const layer = targetLayer(context)
        if (layer) context.confirmClear(layer)
      },
    },
    // Filters (18) open on the layer and wait in a card for their settings;
    // the card is the engine's open filter, not a state of its own.
    ...(Object.keys(FILTER_LABELS) as FilterKind[]).map(
      (kind): StudioCommand => ({
        id: `filter.${kind}`,
        label: `${FILTER_LABELS[kind]}…`,
        category: "Filters",
        ...onLayer(
          (layer) => ({ type: "beginFilter", id: layer.id, kind }),
          (layer) => filterRefusal(layer)?.wrong
        ),
      })
    ),
    {
      // The document keeps at least one layer to paint on, so the last one
      // left — alone or inside a group — cannot go.
      id: "layer.delete",
      label: "Delete layer",
      category: "Layers",
      ...onLayer(
        (layer) => ({ type: "removeLayer", id: layer.id }),
        (layer, { engine }) => {
          const removed = layer.kind === "group" ? leafCount(layer.children) : 1
          if (leafCount(engine!.getSnapshot().layers) <= removed)
            return "The painting needs a layer"
        }
      ),
      // Deleting takes the layer and all on it, so it waits for a yes.
      run: (context) => {
        const layer = targetLayer(context)
        if (layer) context.confirmDelete(layer)
      },
    },
    {
      id: "layer.toggleVisible",
      label: "Show or hide layer",
      category: "Layers",
      ...onLayer((layer) => ({
        type: "setLayer",
        id: layer.id,
        visible: !layer.visible,
      })),
    },
    {
      id: "layer.toggleLock",
      label: "Lock or unlock layer",
      category: "Layers",
      ...onLayer(
        (layer) => ({
          type: "setLayer",
          id: layer.id,
          locked: !(layer.kind !== "group" && layer.locked),
        }),
        (layer) => (layer.kind === "group" ? isA(layer) : undefined)
      ),
    },
    {
      id: "layer.toggleClip",
      label: "Clip to layer below",
      category: "Layers",
      ...onLayer((layer) => ({
        type: "setLayer",
        id: layer.id,
        clip: !layer.clip,
      })),
    },
    {
      // A layer without a mask gets one; one with a mask starts painting it.
      id: "layer.mask",
      label: "Add or paint mask",
      category: "Layers",
      ...onLayer(
        (layer) => ({
          type: layer.mask ? "selectMask" : "addMask",
          id: layer.id,
        }),
        (layer) => {
          if (layer.mask && !layer.mask.enabled) return "Mask is off"
          // A group's is painted beside a layer in it, so it has to hold one.
          if (
            layer.kind === "group" &&
            layer.mask &&
            !leafCount(layer.children)
          )
            return `${layer.name} is empty`
        }
      ),
    },
    {
      id: "layer.toggleMask",
      label: "Enable or disable mask",
      category: "Layers",
      ...onLayer(
        (layer) => ({
          type: "setMaskEnabled",
          id: layer.id,
          enabled: !layer.mask?.enabled,
        }),
        refusesMaskless
      ),
    },
    {
      id: "layer.removeMask",
      label: "Remove mask",
      category: "Layers",
      ...onLayer(
        (layer) => ({ type: "removeMask", id: layer.id }),
        refusesMaskless
      ),
    },
    {
      id: "layer.transform",
      label: "Move, scale or rotate layer",
      category: "Layers",
      keybinds: ["mod+t"],
      ...onLayer(
        (layer) => ({
          type: isPhoto(layer) ? "beginImageTransform" : "beginLayerTransform",
          id: layer.id,
        }),
        refusesMoving
      ),
    },
    {
      id: "layer.flipHorizontal",
      label: "Flip layer horizontally",
      category: "Layers",
      ...onLayer(
        (layer) => ({ type: "flipLayer", id: layer.id, axis: "horizontal" }),
        refusesMoving
      ),
    },
    {
      id: "layer.flipVertical",
      label: "Flip layer vertically",
      category: "Layers",
      ...onLayer(
        (layer) => ({ type: "flipLayer", id: layer.id, axis: "vertical" }),
        refusesMoving
      ),
    },
    ...alignCommands(),
    {
      id: "layer.makePaintable",
      label: "Paint on image (changes the photo)",
      category: "Layers",
      ...onLayer(
        (layer) => ({ type: "makeLayerPaintable", id: layer.id }),
        (layer) =>
          isPhoto(layer) ? undefined : `${layer.name} isn't a placed image`
      ),
    },
    {
      id: "layer.rasterise",
      label: "Rasterise layer",
      category: "Layers",
      ...onLayer(
        (layer) => ({ type: "rasteriseLayer", id: layer.id }),
        (layer) =>
          layer.kind === "vector"
            ? undefined
            : `${layer.name} isn't a vector layer`
      ),
    },
    {
      id: "document.shareExport",
      label: "Share & export",
      category: "Document",
      keybinds: ["mod+shift+e"],
      repeat: false,
      // What is not in yet would be missing from the file.
      unavailable: ({ engine }) =>
        engine?.getSnapshot().loading ? STILL_LOADING : undefined,
      run: ({ toggleShareExport }) => toggleShareExport(),
    },
    {
      id: "document.versionHistory",
      label: "Version history",
      category: "Document",
      repeat: false,
      unavailable: ({ whyNoHistory }) => whyNoHistory(),
      run: ({ toggleHistory }) => toggleHistory(),
    },
    {
      id: "document.clear",
      label: "Clear canvas",
      category: "Document",
      ...dispatching({ type: "clearDocument" }),
    },
    {
      id: "view.zoomIn",
      label: "Zoom in",
      category: "View",
      keybinds: ["=", "+"],
      ...dispatching({ type: "zoomView", factor: ZOOM_STEP }),
    },
    {
      id: "view.zoomOut",
      label: "Zoom out",
      category: "View",
      keybinds: ["-", "_"],
      ...dispatching({ type: "zoomView", factor: 1 / ZOOM_STEP }),
    },
    // The brackets are size; rotation takes the pair beside them, which is
    // where Krita and Blender put a step through an angle too.
    {
      id: "view.rotateLeft",
      label: "Rotate left",
      category: "View",
      keybinds: [",", "<"],
      // With nodes selected the pair scales them, as in Inkscape.
      ...nodesOr(
        transforming(() => ({ kind: "scale", by: -NODE_SCALE_STEP })),
        dispatching({ type: "rotateView", radians: -ROTATE_STEP })
      ),
    },
    {
      id: "view.rotateRight",
      label: "Rotate right",
      category: "View",
      keybinds: [".", ">"],
      ...nodesOr(
        transforming(() => ({ kind: "scale", by: NODE_SCALE_STEP })),
        dispatching({ type: "rotateView", radians: ROTATE_STEP })
      ),
    },
    {
      id: "view.flip",
      label: "Flip canvas horizontally",
      category: "View",
      keybinds: ["h"],
      ...nodesOr(
        transforming(() => ({ kind: "flip", axis: "horizontal" })),
        dispatching({ type: "flipView" })
      ),
    },
    {
      id: "view.toggleSnapping",
      label: "Toggle snapping",
      category: "View",
      keybinds: ["mod+;"],
      ...dispatching(({ engine }) => ({
        type: "setSnapping",
        enabled: !engine?.getSnapshot().snapping,
      })),
    },
    {
      id: "view.toggleRulers",
      label: "Toggle rulers",
      category: "View",
      keybinds: ["shift+r"],
      unavailable: needsEngine,
      // A preference (08), remembered as well as shown, so a reload keeps it.
      run: ({ engine }) => {
        const visible = !engine?.getSnapshot().rulersVisible
        writeRulersVisible(visible)
        void engine?.dispatch({ type: "setRulersVisible", visible })
      },
    },
    {
      id: "view.toggleGuides",
      label: "Show or hide guides",
      category: "View",
      keybinds: ["mod+'"],
      ...dispatching(({ engine }) => ({
        type: "setGuidesVisible",
        visible: !engine?.getSnapshot().guidesVisible,
      })),
    },
    {
      id: "view.clearGuides",
      label: "Clear guides",
      category: "View",
      unavailable: ({ engine }) =>
        engine?.getSnapshot().guides.length ? undefined : "No guides to clear",
      run: ({ engine }) => void engine?.dispatch({ type: "clearGuides" }),
    },
    {
      id: "view.toggleStraightEdge",
      label: "Place or remove the straight-edge",
      category: "View",
      keybinds: ["mod+shift+l"],
      ...dispatching(({ engine }) => {
        const snapshot = engine?.getSnapshot()
        if (!snapshot || snapshot.straightEdge)
          return { type: "setStraightEdge", edge: null }
        // Laid down level in the middle of the window, where it can be seen
        // and picked up; the artist moves and turns it from there.
        const window = { width: 0, height: 0 }
        const [, , , , x, y] = invertMatrix(
          docToScreen(snapshot.view, snapshot, window)
        )
        return { type: "setStraightEdge", edge: { x, y, angle: 0 } }
      }),
    },
    {
      id: "view.fit",
      label: "Fit canvas to window",
      category: "View",
      keybinds: ["0"],
      ...dispatching((context) => ({
        type: "fitView",
        occludedRight: context.occludedRight(),
      })),
    },
    {
      // Fit is the overview; with shift it is the way back to square. The
      // shifted key arrives as `)` on a US layout and as `0` on the layouts that
      // put a digit there unshifted, so both spellings mean the same key.
      id: "view.reset",
      label: "Reset view",
      category: "View",
      keybinds: ["shift+0", ")"],
      ...dispatching((context) => ({
        type: "resetView",
        occludedRight: context.occludedRight(),
      })),
    },
    // The arrows nudge the canvas, for the artist who has no wheel under the
    // hand that is free; with nodes selected on the node tool, they nudge those.
    {
      id: "view.panLeft",
      label: "Pan left",
      category: "View",
      keybinds: ["arrowleft"],
      ...panOrNudge(-1, 0),
    },
    {
      id: "view.panRight",
      label: "Pan right",
      category: "View",
      keybinds: ["arrowright"],
      ...panOrNudge(1, 0),
    },
    {
      id: "view.panUp",
      label: "Pan up",
      category: "View",
      keybinds: ["arrowup"],
      ...panOrNudge(0, -1),
    },
    {
      id: "view.panDown",
      label: "Pan down",
      category: "View",
      keybinds: ["arrowdown"],
      ...panOrNudge(0, 1),
    },
    {
      id: "node.nudgeLeftFar",
      label: "Nudge nodes left far",
      category: "Nodes",
      keybinds: ["shift+arrowleft"],
      ...panOrNudge(-1, 0, () => NODE_NUDGE_FAR),
    },
    {
      id: "node.nudgeLeftPixel",
      label: "Nudge nodes left one screen pixel",
      category: "Nodes",
      keybinds: ["alt+arrowleft"],
      ...panOrNudge(-1, 0, (engine) => 1 / engine.getSnapshot().view.zoom),
    },
    {
      id: "node.nudgeRightFar",
      label: "Nudge nodes right far",
      category: "Nodes",
      keybinds: ["shift+arrowright"],
      ...panOrNudge(1, 0, () => NODE_NUDGE_FAR),
    },
    {
      id: "node.nudgeRightPixel",
      label: "Nudge nodes right one screen pixel",
      category: "Nodes",
      keybinds: ["alt+arrowright"],
      ...panOrNudge(1, 0, (engine) => 1 / engine.getSnapshot().view.zoom),
    },
    {
      id: "node.nudgeUpFar",
      label: "Nudge nodes up far",
      category: "Nodes",
      keybinds: ["shift+arrowup"],
      ...panOrNudge(0, -1, () => NODE_NUDGE_FAR),
    },
    {
      id: "node.nudgeUpPixel",
      label: "Nudge nodes up one screen pixel",
      category: "Nodes",
      keybinds: ["alt+arrowup"],
      ...panOrNudge(0, -1, (engine) => 1 / engine.getSnapshot().view.zoom),
    },
    {
      id: "node.nudgeDownFar",
      label: "Nudge nodes down far",
      category: "Nodes",
      keybinds: ["shift+arrowdown"],
      ...panOrNudge(0, 1, () => NODE_NUDGE_FAR),
    },
    {
      id: "node.nudgeDownPixel",
      label: "Nudge nodes down one screen pixel",
      category: "Nodes",
      keybinds: ["alt+arrowdown"],
      ...panOrNudge(0, 1, (engine) => 1 / engine.getSnapshot().view.zoom),
    },
  ]),
  // Lists read from the everyday to the specialist: what every session uses,
  // then the tools and what they act on, then the vector editing a pen user
  // reaches for, and the rarer document-wide commands last.
  [
    "General",
    "Edit",
    "View",
    "Tools",
    "Select",
    "Brush",
    "Layers",
    "Objects",
    "Nodes",
    "Filters",
    "Document",
  ]
)

/**
 * Runs a studio command by id, as its keybind or the palette would. A layer
 * command acts on `layerId`, or without one on the active layer.
 */
export type RunCommand = (id: string, layerId?: string) => void

/**
 * Why a studio command would do nothing right now, for the tooltip of the
 * button that runs it; nothing when it would do something.
 */
export function whyNotStudioCommand(id: string, context: StudioContext) {
  return studioCommands.get(id)?.unavailable?.(context)
}

/** Whether a studio command would do anything, for the button that runs it. */
export function canRunStudioCommand(id: string, context: StudioContext) {
  return !!studioCommands.get(id) && !whyNotStudioCommand(id, context)
}

/** Runs a studio command by id, as a button does, if it is available. */
export function runStudioCommand(id: string, context: StudioContext) {
  if (canRunStudioCommand(id, context)) studioCommands.get(id)!.run(context)
}

/** The command that moves, scales and turns what is on the layer in hand. */
export function transformCommand(layer: LayerSummary | undefined): string {
  return layer?.kind === "vector" ? "object.transform" : "layer.transform"
}
