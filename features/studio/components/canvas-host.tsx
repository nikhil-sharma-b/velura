"use client"

import { ImageIcon } from "@phosphor-icons/react"
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { useComposedRefs } from "radix-ui/internal"

import { PANEL } from "@/components/ui/styles"
import {
  type CloudOptions,
  createEngine,
  type Engine,
  INITIAL_SNAPSHOT,
  isSelectionTool,
  isVectorTool,
  type NodeUnder,
  type Paper,
  type RemoteIndex,
} from "@/engine"
import { DEFAULT_LIBRARY_BRUSH_ID } from "@/engine/brush/presets"
import { isViewPanButton } from "@/engine/input/view-gestures"
import { DEFAULT_DOCUMENT_NAME } from "@/convex/lib/documents"
import { ColorPanel } from "@/features/color/components/color-panel"
import { createLocalPaletteStore } from "@/features/color/lib/local-palette-store"
import type { PaletteStore } from "@/features/color/lib/palette-store"
import { CommandPalette } from "@/features/commands/components/command-palette"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import {
  useKeybindLabel,
  useKeybinds,
} from "@/features/commands/hooks/use-keybinds"
import { SettingsDialog } from "@/features/settings/components/settings-dialog"
import type { SettingsSection } from "@/features/settings/lib/sections"
import { lastInputWasPointer } from "@/lib/input-modality"
import { leaves } from "@/lib/motion"
import { useOnline } from "@/hooks/use-online"
import { useUnclaimedEscape } from "@/hooks/use-unclaimed-escape"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"

import { resolveLibraryBrush } from "../lib/brush-shelf"
import type { BrushStore } from "../lib/brush-store"
import { canvasTheme, DOCUMENT_PAPER } from "../lib/canvas-theme"
import {
  dragCarriesFile,
  firstImageFile,
  placeImageFile,
} from "../lib/image-import"
import { findSummary } from "../lib/layer-tree"
import { createLocalBrushStore } from "../lib/local-brush-store"
import { createLocalPenSettingsStore } from "../lib/local-pen-settings"
import { createLocalVectorBrushStore } from "../lib/local-vector-brush-store"
import { useRasterMagnification } from "../lib/magnification-preference"
import { useRulersVisible } from "../lib/ruler-preference"
import type { ShareLink } from "../lib/share-link"
import { KRITA_TEXTURES } from "../lib/shipped-textures"
import { whereItLives } from "../lib/palette-places"
import {
  canRunStudioCommand,
  PALETTE_COMMAND,
  runStudioCommand,
  studioCommands,
  type StudioContext,
  transformCommand,
  whyNotStudioCommand,
} from "../lib/studio-commands"
import {
  BOTTOM_EDGE_PANELS,
  TOP_EDGE_CARDS,
  useStudioPanels,
} from "../lib/studio-panels"
import { syncState } from "../lib/sync-state"
import {
  hasTip,
  NODE_INSERT_CURSOR,
  NOTHING_WET_CURSOR,
  selectionCursor,
  VECTOR_CURSORS,
} from "../lib/tool-cursor"
import { editorRefusal, markTarget, toolSize } from "../lib/tool-settings"
import { useBrushInHand } from "../lib/use-brush-in-hand"
import { useEyedropper } from "../lib/use-eyedropper"
import { useHeldMode } from "../lib/use-held-mode"
import { backingPoint, usePointerAt } from "../lib/use-pointer-at"
import { useStudioEdges } from "../lib/use-studio-edges"
import { useVersionHistory } from "../lib/use-version-history"
import type { VectorBrushStore } from "../lib/vector-brush-store"
import { BottomEdge } from "./bottom-edge"
import { BrushEditorPanel } from "./brush-editor-panel"
import { VectorBrushEditorPanel } from "./vector-brush-editor-panel"
import {
  ConfirmLayerDialog,
  type LayerConfirmation,
} from "./confirm-layer-dialog"
import { DrawnShape } from "./drawn-shape"
import { EraserTrail } from "./eraser-trail"
import { EyedropperLoupe } from "./eyedropper-loupe"
import { FeatherCard, LayerFilterCard } from "./filter-card"
import {
  ImageTransform,
  LayerTransform,
  VectorTransform,
} from "./image-transform"
import { LassoPath } from "./lasso-path"
import { LeftEdge } from "./left-edge"
import { RightEdge } from "./right-edge"
import { RULER_SIZE, RulersAndGuides } from "./rulers-and-guides"
import { SelectionBar } from "./selection-bar"
import { SizeCursor } from "./size-cursor"
import { StraightEdgeOverlay } from "./straight-edge"
import { StudioChrome, StudioVeils, ZenHint } from "./studio-chrome"
import { StudioNotices } from "./studio-notices"
import type { NewDocumentDialog } from "./document-name"
import { TopEdge } from "./top-edge"
import { CanvasStopped } from "./canvas-stopped"
import { OpeningScreen } from "./opening-screen"
import { UnsupportedBrowser } from "./unsupported-browser"
import { VectorBar } from "./vector-bar"
import { PathNodes, PenPath } from "./vector-nodes"
import { RestoreVersionDialog, VersionPreviewBar } from "./version-preview"

/** What is closed for an earlier version of the painting, only looked at. */
const PAINTING_PANELS = [
  ...BOTTOM_EDGE_PANELS,
  "brushEditor",
  "layers",
] as const

const getInitialSnapshot = () => INITIAL_SNAPSHOT
const subscribeToNothing = () => () => {}

/**
 * The colour around the document, as the theme's stylesheet has it: the page
 * shows it until the engine starts, and the engine paints it from then on.
 */
const surroundOf = (canvas: HTMLCanvasElement) =>
  getComputedStyle(canvas).getPropertyValue("--canvas-matting").trim()

/**
 * Whether a blot brush in the hand is over paper with nothing wet on it
 * (fluid brushes 17), where a stroke would take nothing up: asked of the
 * engine as the pointer moves, a tile at a time, and again as paint dries.
 * The answer changes only at a tile's border, so the canvas re-renders only
 * there.
 */
function useNothingWetUnder(
  engine: Engine | null,
  canvas: HTMLCanvasElement | null,
  active: boolean,
  wet: boolean
): boolean {
  const [nothingWet, setNothingWet] = useState(false)
  // Kept across paint drying, which asks again where the pointer rests.
  const at = usePointerAt(canvas)
  useEffect(() => {
    // Off, the answer is not read: see the return below.
    if (!engine || !canvas || !active) return
    const ask = () => {
      if (!at.current) return
      const { x, y } = backingPoint(canvas, at.current)
      setNothingWet(!engine.wetUnder(x, y))
    }
    canvas.addEventListener("pointermove", ask)
    canvas.addEventListener("pointerdown", ask)
    // Where the pointer already rests, once the brush or the paint under it
    // has changed: on the next frame, as the engine's own news comes.
    const frame = requestAnimationFrame(ask)
    return () => {
      cancelAnimationFrame(frame)
      canvas.removeEventListener("pointermove", ask)
      canvas.removeEventListener("pointerdown", ask)
    }
  }, [engine, canvas, at, active, wet])
  return active && nothingWet
}

/**
 * `documentId` names where the work is kept. Every document is stored locally
 * under its id — the cloud copy is made from that, never instead of it — so a
 * host that omits one gets a session whose pixels do not outlive the tab.
 */
export function CanvasHost({
  documentId,
  documentName,
  onRename,
  newDocumentDialog,
  shareLink,
  libraryHref,
  openingPreview,
  documentSize,
  paper,
  remote,
  onPreview,
  onSyncStatus,
  palettes,
  brushes,
  vectorBrushes,
  openElsewhere = false,
}: {
  documentId?: string
  /** The title shown above the canvas, where the host is what keeps it. */
  documentName?: string
  /**
   * Saves a new title, and rejects when it could not be; the title changes
   * once it is. A host that passes none has the name kept on this device,
   * with the painting.
   */
  onRename?(name: string): Promise<unknown>
  /** What starts another document; a host with no library passes none. */
  newDocumentDialog?: NewDocumentDialog
  /** The painting's unlisted link; a host with no account passes none. */
  shareLink?: ShareLink
  /** Where "Back to documents" goes; a host with no library passes none. */
  libraryHref?: string
  /** A picture of the painting as last saved, to show while it opens. */
  openingPreview?: string | null
  /** Fixed authored size supplied by the document created in the library. */
  documentSize?: { width: number; height: number }
  /** The paper the document opens on, until what is stored says otherwise. */
  paper?: Paper
  /**
   * Where palettes are kept. The cloud host passes an account-backed store so
   * they follow the artist between machines; a host that passes none — the
   * anonymous studio, which mounts outside the Convex provider — gets one
   * backed by this browser.
   */
  palettes?: PaletteStore
  /**
   * Where brushes are kept (25). As with palettes, the cloud host passes an
   * account-backed store so they follow the artist between machines and the
   * anonymous one gets this browser.
   */
  brushes?: BrushStore
  vectorBrushes?: VectorBrushStore
  /** The cloud-sync backend, when this document has an owned Convex row to sync to. */
  remote?: RemoteIndex
  /** Each preview the engine encodes for the library, before it is uploaded. */
  onPreview?: CloudOptions["onPreview"]
  /** The sync status, including a last flush that outlives this canvas. */
  onSyncStatus?: CloudOptions["onSyncStatus"]
  /** Whether another tab or device currently has this same document open. */
  openElsewhere?: boolean
}) {
  const [engine, setEngine] = useState<Engine | null>(null)
  const { open: openPanels, setOpen: setPanelOpen } = useStudioPanels()
  /** The sync icon, which the version history opens under. */
  const syncIcon = useRef<HTMLButtonElement>(null)
  /** Why the history cannot be opened right now, if it cannot. */
  function whyNoHistory() {
    if (!remote) return "Sign in to keep earlier versions"
    if (history.doing) return "A version is opening"
    // The tiles still on their way would land on a version looked at now, and
    // restoring it would keep that mix.
    if (
      !openPanels.history &&
      (snapshot.status !== "ready" || snapshot.loading)
    )
      return "The painting is still loading"
  }
  /** It is in the top edge, which zen has away, and its cards stand there. */
  function toggleHistory() {
    if (openPanels.history) return void history.close()
    setZen(false)
    for (const panel of TOP_EDGE_CARDS) setPanelOpen(panel, false)
    setPanelOpen("history", true)
  }
  /** The history stands where the card goes, and is closed for it. */
  function openDocumentCard(open: boolean) {
    // What is chosen in it would go into the version on its way in or out.
    if (open && history.doing) return
    if (open && openPanels.history) void history.close()
    setPanelOpen("documentCard", open)
  }
  /** The brush editor and the open layers lie over its button, and go. */
  function openShareExport(open: boolean) {
    if (open) {
      setZen(false)
      setPanelOpen("brushEditor", false)
      setPanelOpen("layers", false)
      setPanelOpen("documentCard", false)
    }
    setPanelOpen("shareExport", open)
  }
  /**
   * The brush editor and the open layers stand in the same place, so one
   * gives way to the other: the layers are their thumbnails again when the
   * editor goes.
   */
  function openBrushEditor() {
    setPanelOpen("brushCard", false)
    setPanelOpen("layers", false)
    setPanelOpen("brushEditor", true)
  }
  function openLayers(open: boolean) {
    if (open) setPanelOpen("brushEditor", false)
    setPanelOpen("layers", open)
  }
  /** What the brush editor was opened from, by way of its card. */
  const brushDot = useRef<HTMLButtonElement>(null)
  /** The editor's sheet, whose strip fitting the view has to avoid. */
  const brushPanel = useRef<HTMLElement>(null)
  const brushPanelRef = useComposedRefs(brushPanel, leaves)
  function closeBrushEditor() {
    setPanelOpen("brushEditor", false)
    // As the popovers do: focus back for the keyboard only, or the button's
    // tooltip opens under a moved-on pointer.
    if (!lastInputWasPointer()) brushDot.current?.focus()
  }
  /** What the colour picker was opened from. */
  const colourSwatch = useRef<HTMLButtonElement>(null)
  function closePicker() {
    setPanelOpen("color", false)
    if (!lastInputWasPointer()) colourSwatch.current?.focus()
  }
  /**
   * One Escape, one of them: the eyedropper, which the picker is hidden for,
   * then the picker, then the editor's sheet behind it.
   */
  function closeInFront() {
    if (eyedropper.armed) eyedropper.arm(false)
    else if (openPanels.color) setPanelOpen("color", false)
    else closeBrushEditor()
  }
  /** Hidden while the eyedropper is up, the picker is not there to close. */
  function togglePicker() {
    setPanelOpen("color", (was) => eyedropper.armed || !was)
    eyedropper.arm(false)
  }
  /** The size is being dragged on the brush dot. */
  const [sizing, setSizing] = useState(false)
  const [featherRadius, setFeatherRadius] = useState(10)
  const [featherOpen, setFeatherOpen] = useState(false)
  const [confirming, setConfirming] = useState<LayerConfirmation | null>(null)
  const inHand = useBrushInHand(engine)
  const { pickUp } = inHand
  /** Why the last dropped or pasted image did not come in, if it did not. */
  const [imageProblem, setImageProblem] = useState<string | null>(null)
  /** An image is over the canvas and would land if let go of. */
  const [imageOverCanvas, setImageOverCanvas] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  /** The section Settings is open at, or null while it is closed. */
  const [settings, setSettings] = useState<SettingsSection | null>(null)
  // Zen hides the controls rather than unmounting them, so the panels the
  // artist had open are open again when they come back.
  const [zen, setZen] = useState(false)
  /** The Drying paused pill, while there is one. */
  const [dryingPill, setDryingPill] = useState<HTMLElement | null>(null)
  const [rulerLayer, setRulerLayer] = useState<HTMLDivElement | null>(null)
  const rulersVisible = useRulersVisible()
  const rasterMagnification = useRasterMagnification()
  /** The canvas the engine presents into; the transform box sits over it. */
  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(
    null
  )
  /** Where a transform box puts its bar, in place of the tool's. */
  const [barSlot, setBarSlot] = useState<HTMLDivElement | null>(null)
  const [studio, setStudio] = useState<HTMLElement | null>(null)
  const documentWidth = documentSize?.width
  const documentHeight = documentSize?.height
  // As it was when the document opened: a change to it later is the engine's
  // own, coming back, and no reason to start the engine again.
  const [openingPaper] = useState(paper)
  // Created once per host: the store owns the subscription the picker reads
  // through, so a new one each render would resubscribe on every keystroke.
  const localPalettes = useMemo(() => createLocalPaletteStore(), [])
  const paletteStore = palettes ?? localPalettes
  // Held in a ref so that swapping the store — which happens when anonymous
  // work is carried into an account — does not tear the engine down and take
  // the document with it.
  const paletteRef = useRef(paletteStore)
  paletteRef.current = paletteStore
  // Read through a ref, like the palette, so a host passing a fresh callback
  // each render does not tear the engine down and rebuild it.
  const previewRef = useRef(onPreview)
  previewRef.current = onPreview
  const syncStatusRef = useRef(onSyncStatus)
  syncStatusRef.current = onSyncStatus
  const localBrushes = useMemo(() => createLocalBrushStore(), [])
  const brushStore = brushes ?? localBrushes
  const localVectorBrushes = useMemo(() => createLocalVectorBrushStore(), [])
  const vectorBrushStore = vectorBrushes ?? localVectorBrushes
  const vectorBrushLibrary = vectorBrushStore.useVectorBrushLibrary()
  const penStore = useMemo(() => createLocalPenSettingsStore(), [])
  const pen = penStore.usePenSettings()
  const library = brushStore.useBrushLibrary(documentId)
  const snapshot = useSyncExternalStore(
    engine?.subscribe ?? subscribeToNothing,
    engine?.getSnapshot ?? getInitialSnapshot,
    getInitialSnapshot
  )
  /** An earlier version is on the canvas, or on its way there or back. */
  const previewing = snapshot.previewingVersion
  const history = useVersionHistory({
    engine,
    previewing,
    saved: snapshot.syncStatus === "fully-synced",
    open: openPanels.history,
    onClose: () => setPanelOpen("history", false),
  })
  // Read by the canvas as it goes, which must not go for a new one of these.
  const leaveHistory = useRef(history.leave)
  leaveHistory.current = history.leave
  /**
   * The editor steps aside for a tool that has no use for the brush it shapes:
   * the next stroke would not show the change.
   */
  const editingBrush = openPanels.brushEditor && !editorRefusal(snapshot.tool)
  const sync = syncState(snapshot.syncStatus, useOnline())
  /**
   * That syncs fail, from the first to the one that lands: the attempts in
   * between, which Velura makes by itself, are not news. One the artist asks
   * for starts over, once it is under way.
   */
  const [failure, setFailure] = useState<"unseen" | "seen" | "retried" | null>(
    null
  )
  /** Asked again for, from when that is under way until a sync lands. */
  const [retried, setRetried] = useState(false)
  if (sync === "failed" && !failure) setFailure("unseen")
  if (
    failure &&
    (sync === "saved" || (sync === "saving" && failure === "retried"))
  ) {
    setFailure(null)
    if (sync === "saving") setRetried(true)
  }
  if (retried && sync === "saved") setRetried(false)
  /** The connection went, and what was painted since has not all gone yet. */
  const [wasOffline, setWasOffline] = useState(false)
  if (sync === "offline" && !wasOffline) setWasOffline(true)
  if (wasOffline && (sync === "saved" || sync === "failed"))
    setWasOffline(false)
  // A selection that goes while the card is up (an undo by key) takes the
  // question with it, rather than leaving it to reappear with the next one.
  const [featherFor, setFeatherFor] = useState(snapshot.selection)
  if (featherFor !== snapshot.selection) {
    setFeatherFor(snapshot.selection)
    if (!snapshot.selection && featherOpen) setFeatherOpen(false)
  }

  // The rulers follow the preference (08): this device's copy as soon as
  // the engine is ready, so a reload keeps them, and the account's when it
  // arrives or another tab changes it.
  useEffect(() => {
    if (snapshot.status !== "ready" || !engine) return
    if (engine.getSnapshot().rulersVisible === rulersVisible) return
    void engine.dispatch({ type: "setRulersVisible", visible: rulersVisible })
  }, [engine, snapshot.status, rulersVisible])

  // How raster layers look magnified follows this device's preference
  // (sharp-zoom 03), from the first ready frame and as it changes.
  useEffect(() => {
    if (snapshot.status !== "ready" || !engine) return
    if (engine.getSnapshot().rasterMagnification === rasterMagnification) return
    void engine.dispatch({
      type: "setRasterMagnification",
      mode: rasterMagnification,
    })
  }, [engine, snapshot.status, rasterMagnification])

  // The surround follows the theme. The class on the page is watched rather
  // than `useTheme`, whose value changes a moment before the class does, when
  // the stylesheet would still give the old theme's colour.
  useEffect(() => {
    if (!engine || !canvasElement) return
    const observer = new MutationObserver(() => {
      void engine.dispatch({
        type: "setSurround",
        color: surroundOf(canvasElement),
      })
    })
    observer.observe(document.documentElement, { attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [engine, canvasElement])

  // React 19 ref cleanup also covers Strict Mode's attach/detach rehearsal.
  const attach = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return
      // Kept so the transform box can be laid out over exactly the pixels the
      // engine is presenting into.
      setCanvasElement(canvas)
      const attached = createEngine(canvas, {
        surround: surroundOf(canvas),
        resolveTexture: (id) => KRITA_TEXTURES.load(id),
        ...(documentWidth !== undefined && documentHeight !== undefined
          ? { documentSize: { width: documentWidth, height: documentHeight } }
          : {}),
        ...(openingPaper ? { paper: openingPaper } : {}),
        ...(documentId ? { persistence: { documentId } } : {}),
        ...(remote
          ? {
              cloud: {
                remote,
                onPreview: (preview) => previewRef.current?.(preview),
                onSyncStatus: (status) => syncStatusRef.current?.(status),
              },
            }
          : {}),
        // What "recent" means: a colour that reached the canvas. A recents
        // list fed by the picker instead records colours dialled past and
        // never used, and misses every colour actually painted with.
        onStrokeCommitted: (hex) => {
          void paletteRef.current.recordUsed(hex).catch(() => {
            // A recent colour is a convenience, not work. Losing one is not
            // worth interrupting a stroke to report.
          })
        },
      })
      setEngine(attached)
      const resize = () => {
        const bounds = canvas.getBoundingClientRect()
        void attached.dispatch({
          type: "resize",
          width: bounds.width,
          height: bounds.height,
          devicePixelRatio: window.devicePixelRatio || 1,
        })
      }
      const observer = new ResizeObserver(resize)
      observer.observe(canvas)
      let density = window.devicePixelRatio
      let frame: number
      // Density can change without layout or media-query events (e.g. emulation).
      // Only a change issues a command; steady frames never touch React state.
      const watchDensity = () => {
        if (density !== window.devicePixelRatio) {
          density = window.devicePixelRatio
          resize()
        }
        frame = requestAnimationFrame(watchDensity)
      }
      resize()
      frame = requestAnimationFrame(watchDensity)
      void attached.dispatch({ type: "initialize", frame: true })
      return () => {
        observer.disconnect()
        cancelAnimationFrame(frame)
        // A version left on the canvas goes back before the engine goes, or
        // the last sync would send it as the document.
        const pending = leaveHistory.current(attached)
        if (pending) void pending.finally(() => attached.dispose())
        else attached.dispose()
      }
    },
    [documentHeight, documentId, documentWidth, openingPaper, remote]
  )

  // Completed strokes are already on disk; this is for the save that a commit
  // queued and the tab is about to outrun. `pagehide` covers the close and the
  // navigation, `visibilitychange` the switch away that never comes back.
  //
  // The cloud flush this also triggers is a multi-round-trip upload, which a
  // browser tearing down the page can outrun before it settles — there is no
  // `sendBeacon`-shaped way to do a presigned multi-tile PUT plus a signed
  // mutation call. That is not data loss: local storage already has the
  // stroke, the flush is replication, and the next session's own flush (idle,
  // its own tab-hide, or a future open) picks up whatever this one missed.
  // The stored calibration is there from the moment there is an engine to take
  // it, and what Settings changes reaches the next stroke.
  const { pressureCurve, tiltEnabled } = pen
  useEffect(() => {
    void engine?.dispatch({ type: "setPressureCurve", curve: pressureCurve })
  }, [engine, pressureCurve])
  useEffect(() => {
    void engine?.dispatch({ type: "setTiltEnabled", enabled: tiltEnabled })
  }, [engine, tiltEnabled])

  // A link with no larger picture, made here or in the library, is sent one as
  // soon as the account holds what is on screen.
  const needsPicture = shareLink?.current?.needsPicture
  useEffect(() => {
    if (needsPicture && snapshot.syncStatus === "fully-synced")
      void engine?.sendSharedPicture()
  }, [engine, needsPicture, snapshot.syncStatus, snapshot.loading])

  useEffect(() => {
    if (!engine) return
    const flush = () => {
      void engine.save()
    }
    // What a lost connection kept here goes as soon as it is back.
    const send = () => {
      void engine.sync()
    }
    window.addEventListener("pagehide", flush)
    document.addEventListener("visibilitychange", flush)
    window.addEventListener("online", send)
    return () => {
      window.removeEventListener("pagehide", flush)
      document.removeEventListener("visibilitychange", flush)
      window.removeEventListener("online", send)
    }
  }, [engine])

  // Undo and navigation are keystrokes before they are buttons, and the canvas
  // has no focus of its own to hang them off: the artist's hand is on the pen,
  // not on the page.
  /**
   * An image from anywhere outside the app — dropped off the desktop, pasted
   * off the clipboard — onto a layer of its own. Three routes reach this (the
   * layer sheet's button is the third) and they differ only in where the file
   * came from, so the placement itself lives in one place.
   */
  const placeImage = useCallback(
    (file: File) => {
      if (!engine) return
      if (engine.getSnapshot().previewingVersion) {
        toast.info("Go back to now to place an image.", { id: "previewing" })
        return
      }
      setImageProblem(null)
      void placeImageFile(engine, file).catch((error: unknown) =>
        setImageProblem(
          error instanceof Error
            ? error.message
            : "That image could not be placed."
        )
      )
    },
    [engine]
  )

  // Pasting is bound on the window rather than on the canvas: the canvas
  // cannot hold focus while the pen is drawing on it, and an artist who has
  // just copied a screenshot expects Cmd-V to work wherever they last clicked.
  useEffect(() => {
    if (!engine) return
    const onPaste = (event: ClipboardEvent) => {
      // A field being typed in owns its own paste, and this is not it.
      const target = event.target as HTMLElement | null
      if (
        target?.isContentEditable ||
        ["INPUT", "TEXTAREA"].includes(target?.tagName ?? "")
      )
        return
      const file = firstImageFile(event.clipboardData)
      if (!file) return
      event.preventDefault()
      placeImage(file)
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [engine, placeImage])

  /**
   * How much of the right of the window fitting and resetting should leave
   * clear. Only the brush editor counts: the artist is testing strokes
   * beside it, so the piece must not sit under it. The other floating controls
   * are small enough that the artwork keeps the full window beneath them.
   */
  const occludedRight = useCallback(() => {
    const panel = brushPanel.current
    // A hidden panel measures as a zero rect at the left edge, which would
    // read as covering the whole window.
    if (!panel || !panel.getClientRects().length) return 0
    return Math.max(0, window.innerWidth - panel.getBoundingClientRect().left)
  }, [])

  const eyedropper = useEyedropper(engine, canvasElement, snapshot)
  const heldMode = useHeldMode(canvasElement, isSelectionTool(snapshot.tool))
  /**
   * What a shape does to the selection: one under way keeps the mode it was
   * begun in, whatever is held since, and the keys go before the mode picked.
   */
  const selectionMode =
    snapshot.selectionGesture?.mode ?? heldMode ?? snapshot.selectionMode
  /** Something is being moved, scaled and turned, by a box over it. */
  const boxUp =
    !!snapshot.imageTransform ||
    !!snapshot.layerTransform ||
    !!snapshot.vectorTransform
  /**
   * Whether a press on the canvas would mark it: the navigation buttons and
   * the eyedropper never do. This is the sampler's own rule, in
   * engine/input/pointer-sampler.ts.
   */
  const paints = (
    event: Pick<
      PointerEvent,
      "altKey" | "button" | "isPrimary" | "pointerType"
    > &
      Parameters<typeof isViewPanButton>[0]
  ) =>
    event.isPrimary &&
    !(event.pointerType === "mouse" && event.button !== 0) &&
    !isViewPanButton(event) &&
    !eyedropper.over &&
    !event.altKey &&
    !previewing
  /** A filter's settings are being chosen, or a feather's. */
  const cardUp = !!snapshot.filter || featherOpen
  const edges = useStudioEdges({
    studio,
    canvas: canvasElement,
    inset: snapshot.rulersVisible ? RULER_SIZE : 0,
    zen,
    // The version history stays until it is closed, a failed sync until it has
    // been seen, and the top edge says how far the painting has loaded until
    // it has. The Share & export card can be opened by its key, with
    // nobody at the edge. The filter card stands on the bottom edge, and while
    // an earlier version is on the canvas that edge says painting is off.
    held: {
      top:
        openPanels.history ||
        openPanels.shareExport ||
        snapshot.loading ||
        (failure === "unseen" && sync !== "offline"),
      bottom: cardUp || previewing,
    },
    paints,
  })
  const controlsAway = zen && !edges.peeking

  // The sheet goes for good with its edge, unless that is pinned, and so only
  // away for a while.
  if (openPanels.layers && !edges.shown.right && !edges.pinned.right)
    setPanelOpen("layers", false)
  /** It lies over the corners the top and bottom edges have controls in. */
  const layersUp = openPanels.layers && edges.shown.right

  // These belong to the bottom edge, and go for good when it does. The filter
  // card takes the place they stand in.
  if (!edges.shown.bottom || cardUp)
    for (const panel of BOTTOM_EDGE_PANELS)
      if (openPanels[panel]) setPanelOpen(panel, false)

  // Nothing that changes the painting is of use to an earlier version of it.
  if (previewing) {
    for (const panel of PAINTING_PANELS)
      if (openPanels[panel]) setPanelOpen(panel, false)
    if (featherOpen) setFeatherOpen(false)
  }

  // So do the cards of the top one.
  if (!edges.shown.top)
    for (const panel of TOP_EDGE_CARDS)
      if (openPanels[panel]) setPanelOpen(panel, false)

  useUnclaimedEscape(() => {
    setZen(false)
    return true
  }, zen)
  // From the canvas too, after a stroke to try the brush. Not in zen, where
  // the editor is out of sight and Escape is the way back to it.
  useUnclaimedEscape(
    () => {
      closeInFront()
      return true
    },
    (editingBrush || openPanels.color) && !zen
  )

  useUnclaimedEscape(
    () => {
      if (history.shown) void history.backToNow()
      else void history.close()
      return true
    },
    openPanels.history && !editingBrush && !openPanels.color && !zen
  )

  // Undo, navigation and size are keystrokes before they are buttons, and
  // every one of them — keys, buttons and tooltips — goes through the studio's
  // command registry, so they agree about what a key does.
  const commandContext: StudioContext = {
    engine,
    occludedRight,
    setSampling: eyedropper.hold,
    togglePalette: () => setPaletteOpen((open) => !open),
    openSettings: setSettings,
    toggleZen: () => setZen((on) => !on),
    toggleEdges: () => edges.toggleAll(),
    toggleShareExport: () => openShareExport(!openPanels.shareExport),
    toggleHistory,
    whyNoHistory,
    openFeather: () => setFeatherOpen(true),
    confirmClear: (layer) => setConfirming({ layer, action: "clear" }),
    confirmDelete: (layer) => setConfirming({ layer, action: "delete" }),
  }
  // One function for good, reading whichever context is current when it runs,
  // as the shape options are memoised on it.
  const latestContext = useRef(commandContext)
  useEffect(() => {
    latestContext.current = commandContext
  })
  /** Runs a studio command, on `layerId` where given, else the active layer. */
  const runCommand = useCallback(
    (id: string, layerId?: string) =>
      runStudioCommand(id, { ...latestContext.current, layerId }),
    []
  )
  /** Puts the pen on a layer's mask, giving it one if it has none. */
  async function paintMask(id: string) {
    // What offers it can outlast the layer.
    const layer = engine && findSummary(engine.getSnapshot().layers, id)
    if (!layer) return
    if (!layer.mask) await engine.dispatch({ type: "addMask", id })
    else if (!layer.mask.enabled)
      await engine.dispatch({ type: "setMaskEnabled", id, enabled: true })
    await engine.dispatch({ type: "selectMask", id })
  }
  const handLayer = findSummary(snapshot.layers, snapshot.activeLayerId)
  const { intoMask, onVectorLayer } = markTarget(snapshot)
  /** What the node tool's pointer is on. */
  const [nodeUnder, setNodeUnder] = useState<NodeUnder["kind"] | null>(null)
  // It comes with a vector layer, or with its tools wherever they are held.
  const vectorBarUp =
    !isSelectionTool(snapshot.tool) &&
    (onVectorLayer || isVectorTool(snapshot.tool))
  // The artist's own keybinds over the defaults. While Settings is open the
  // keys are being rebound, not used.
  const commands = useBoundRegistry(studioCommands)
  const brushKey = useKeybindLabel(commands, "tool.brush")
  useKeybinds(commands, commandContext, settings === null)

  /**
   * Frames the document the first time it is ready to be looked at.
   *
   * The engine opens on the identity view, which is the honest default for
   * geometry but shows an 8192px piece at 8192px. Fitting is the host's call
   * so the artwork uses the full viewport beneath floating controls. It waits for
   * `ready`, by which point the resize dispatched on attach has told the
   * engine how big the window is.
   */
  const framed = useRef<string | undefined>(undefined)
  const documentKey = documentId ?? "session"
  useEffect(() => {
    if (!engine || snapshot.status !== "ready") return
    if (framed.current === documentKey) return
    framed.current = documentKey
    void engine.dispatch({
      type: "fitView",
      occludedRight: 0,
    })
    // Only on the way in: re-fitting when the artist opens a panel would throw
    // away the zoom they had chosen to work at.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, snapshot.status, documentKey])

  // A brush names its textures and never carries them (24), so a library
  // synced from another machine arrives as definitions pointing at assets this
  // engine has never seen. Registering them is what makes those brushes
  // paintable here rather than refused as naming nothing.
  useEffect(() => {
    if (!engine) return
    for (const texture of library.textures)
      void engine
        .dispatch({
          type: "registerTexture",
          id: texture.id,
          texture: texture.texture,
        })
        .catch(() => {
          // One unreadable asset must not stop the rest of the library
          // loading; a brush naming it will say so when it is picked up.
        })
  }, [engine, library.textures])

  /**
   * The brush this session starts with (25): the one this document was last
   * painted with, or a ready-made one if it has never been painted in.
   *
   * The engine's own default is the plain round brush of ticket 04 — no tip,
   * no paper, no dynamics — which is a starting point for the renderer and not
   * a brush anyone would choose. Putting a shipped brush in the hand here is
   * what "opens to a set of ready-made brushes and can work immediately"
   * actually means at the moment the canvas appears.
   *
   * Once per document. After this, what is in the hand is whatever the artist
   * has since picked up, and re-applying a remembered brush because a query
   * re-resolved would take the pen out of their hand mid-session.
   */
  const restoredFor = useRef<string | null>(null)
  useEffect(() => {
    if (!engine || !documentId || !library.loaded) return
    if (restoredFor.current === documentId) return
    restoredFor.current = documentId
    const last = library.lastUsed
    // The smudge's own size and strength come back whatever brush does.
    if (last?.smudge)
      void engine
        .dispatch({ type: "setSmudge", ...last.smudge })
        .catch(() => {})
    // A remembered brush that has since been deleted falls back to the
    // ready-made one rather than leaving the session on the engine's default.
    const entry =
      (last ? resolveLibraryBrush(last.brushId, library.brushes) : undefined) ??
      resolveLibraryBrush(DEFAULT_LIBRARY_BRUSH_ID, library.brushes)
    if (!entry) return
    const restored =
      // The size is restored beside the brush, since size is adjusted
      // constantly and almost never saved into one — the brush without it is
      // still the wrong tool.
      last && entry.id === last.brushId
        ? {
            ...entry.brush,
            shape: { ...entry.brush.shape, radius: last.radius },
          }
        : entry.brush
    void pickUp(restored).catch(() => {})
  }, [engine, documentId, library, pickUp])

  /**
   * Remembers what is in the hand, so the next session can put it back.
   *
   * Settled rather than continuous: size is a dragged slider, and a write per
   * frame of that drag would be a mutation per frame. Waiting for the hand to
   * stop costs nothing an artist can perceive — the value written is the one
   * they left it at either way.
   */
  const currentBrushId = snapshot.brush.id
  const currentRadius = snapshot.brush.shape.radius
  const smudgeRadius = snapshot.smudge.radius
  const smudgeStrength = snapshot.smudge.strength
  useEffect(() => {
    // Never before the restore has run: writing on the way in would record
    // the default brush over the one this document was actually left with.
    if (!documentId || !library.loaded || restoredFor.current !== documentId)
      return
    const timer = setTimeout(() => {
      void brushStore
        .recordLastUsed(documentId, currentBrushId, currentRadius, {
          radius: smudgeRadius,
          strength: smudgeStrength,
        })
        .catch(() => {
          // Which brush was in the hand is a convenience, not the painting.
        })
    }, 1_000)
    return () => clearTimeout(timer)
  }, [
    brushStore,
    documentId,
    library.loaded,
    currentBrushId,
    currentRadius,
    smudgeRadius,
    smudgeStrength,
  ])

  /** A blot brush in the hand (fluid brushes 17), which takes up wet paint. */
  const blotting = snapshot.tool === "brush" && !!snapshot.brush.rendering.blot
  const nothingWet = useNothingWetUnder(
    engine,
    canvasElement,
    blotting,
    snapshot.wet
  )

  // Once there is a painting, what lies on it is read against its paper, a
  // graphics device that stops included. Before that there is only the theme.
  const [painted, setPainted] = useState(false)
  if (snapshot.status === "ready" && !painted) setPainted(true)

  const unavailable = snapshot.status === "unavailable"
  const failed = snapshot.status === "failed"
  const loadingName =
    documentName || snapshot.documentName || DEFAULT_DOCUMENT_NAME
  /**
   * The canvas and its edges are there, and so they are while an open filter
   * waits for a lost graphics device: its card says what happened (25d).
   */
  const standing = snapshot.status === "ready" || !!snapshot.filter?.stopped
  return (
    <main
      ref={setStudio}
      className="fixed inset-0 overflow-hidden bg-canvas-matting"
      data-engine-status={snapshot.status}
      data-paper={painted ? canvasTheme(DOCUMENT_PAPER) : undefined}
      onDragOver={(event) => {
        // A drag's contents cannot be read until it is dropped, so a file of
        // any kind is welcomed here and the drop says whether it was an image.
        // Text and links are left alone: the browser's own answer to those is
        // better than a canvas swallowing them.
        if (!dragCarriesFile(event.dataTransfer)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = "copy"
        setImageOverCanvas(true)
      }}
      onDragLeave={(event) => {
        // Crossing between the panels and the canvas is not leaving: only a
        // pointer that has left the window entirely puts the hint away.
        if (event.currentTarget.contains(event.relatedTarget as Node | null))
          return
        setImageOverCanvas(false)
      }}
      onDrop={(event) => {
        if (!dragCarriesFile(event.dataTransfer)) return
        event.preventDefault()
        setImageOverCanvas(false)
        const file = firstImageFile(event.dataTransfer)
        // Told, rather than nothing happening: a dropped file that vanished
        // without a word is indistinguishable from a bug.
        if (!file) setImageProblem("That file is not an image.")
        else placeImage(file)
      }}
    >
      <canvas
        ref={attach}
        role="img"
        aria-label="Drawing canvas"
        onPointerDownCapture={(event) => {
          // A number still being typed is set now, before the engine hears of
          // the press: set after, it would cancel the stroke that began.
          const typing = document.activeElement
          if (typing instanceof HTMLInputElement) typing.blur()
          // Asked now too: a press that picks a colour puts the eyedropper
          // down. Only input that would have painted is worth a refusal.
          if (!paints(event)) return
          // Pinned, the edge stays for a stroke, but what it opened does not.
          for (const panel of BOTTOM_EDGE_PANELS) setPanelOpen(panel, false)
          for (const panel of TOP_EDGE_CARDS) setPanelOpen(panel, false)
          const selected = findSummary(snapshot.layers, snapshot.activeLayerId)
          // The engine refuses these strokes without a word, so the refusal
          // is said here. Fixed ids keep repeated taps to one toast each.
          if (!selected || selected.kind === "group") return
          // Shapes go on a vector layer (19), and paint does not.
          const shapes = isVectorTool(snapshot.tool)
          if (shapes && selected.kind !== "vector") {
            toast.info("Shapes are drawn on a vector layer.", {
              id: "shape-layer",
              action: {
                label: "Add vector layer",
                onClick: () =>
                  runStudioCommand("layer.addVector", commandContext),
              },
            })
            return
          }
          if (
            !shapes &&
            // The eraser takes whole objects from a vector layer (19).
            snapshot.tool !== "eraser" &&
            selected.kind === "vector" &&
            !selected.locked &&
            !isSelectionTool(snapshot.tool) &&
            !intoMask
          ) {
            toast.info(
              <>
                <strong>{selected.name}</strong> holds shapes. Draw on it with
                the shape and pen tools.
              </>,
              { id: "vector-layer" }
            )
            return
          }
          if (selected.locked && !snapshot.maskedGroupId)
            toast.info(
              <>
                <strong>{selected.name}</strong> is locked. Unlock it to paint.
              </>,
              { id: "locked-layer" }
            )
          else if (selected.kind === "raster" && selected.image && !intoMask)
            // The refusal is where most artists meet this, so it carries the
            // way through rather than only naming the wall. The mask is named
            // too, and offered first: it hides part of a picture and leaves
            // the picture as it was, which the conversion does not (22k).
            toast.info(
              <>
                {selected.name} is a placed photo. Paint on it and your marks
                change the photo. A mask hides parts without changing it.
              </>,
              {
                id: "image-layer",
                icon: <ImageIcon className="size-4 text-ink-2" />,
                cancel: {
                  label: "Add mask",
                  onClick: () => void paintMask(selected.id),
                },
                action: {
                  label: "Paint on it",
                  onClick: () => runCommand("layer.makePaintable", selected.id),
                },
              }
            )
        }}
        // Touch and pen gestures belong to the stroke, not to the scroller.
        className="block h-full w-full touch-none"
        style={{
          cursor: eyedropper.over
            ? // The loupe is the cursor: see `EyedropperLoupe`.
              "none"
            : previewing
              ? "default"
              : hasTip(snapshot.tool)
                ? // The ring is the cursor: see `SizeCursor`.
                  nothingWet
                  ? NOTHING_WET_CURSOR
                  : "none"
                : isSelectionTool(snapshot.tool)
                  ? selectionCursor(snapshot.tool, selectionMode)
                  : isVectorTool(snapshot.tool)
                    ? nodeUnder === "segment" && snapshot.tool === "node"
                      ? NODE_INSERT_CURSOR
                      : VECTOR_CURSORS[snapshot.tool]
                    : "crosshair",
        }}
      />
      {standing && (
        <StudioVeils
          hidden={controlsAway}
          rulersVisible={snapshot.rulersVisible}
          edges={edges}
        />
      )}
      {/* Guides and the straight-edge (16, 17) are drawn with the canvas, so
          before the controls: every panel and edge sits over them (07), and
          they stay when zen puts the controls away. The rulers are controls,
          drawn into a layer after them, and go with zen. */}
      {/* What is on the canvas itself, selection and transform boxes, comes
          first, so the guides are over it and can be taken hold of there. It
          is the artwork's, not a control, so it stays in zen. */}
      {standing && (
        <>
          {engine && !previewing && (
            <>
              {snapshot.tool === "pen" && (
                <PenPath
                  engine={engine}
                  snapshot={snapshot}
                  canvas={canvasElement}
                />
              )}
              {snapshot.tool === "node" && (
                <PathNodes
                  engine={engine}
                  snapshot={snapshot}
                  canvas={canvasElement}
                  onUnder={setNodeUnder}
                />
              )}
              <DrawnShape
                engine={engine}
                snapshot={snapshot}
                canvas={canvasElement}
              />
              {(snapshot.tool === "lasso" ||
                snapshot.tool === "polygonLasso") && (
                <LassoPath
                  engine={engine}
                  snapshot={snapshot}
                  canvas={canvasElement}
                />
              )}
            </>
          )}
          {engine && !previewing && (
            <VectorTransform
              engine={engine}
              snapshot={snapshot}
              canvas={canvasElement}
              barSlot={barSlot}
            />
          )}
          {engine && snapshot.imageTransform && (
            <ImageTransform
              engine={engine}
              snapshot={snapshot}
              canvas={canvasElement}
              barSlot={barSlot}
            />
          )}
          {engine && snapshot.layerTransform && (
            <LayerTransform
              engine={engine}
              snapshot={snapshot}
              canvas={canvasElement}
              barSlot={barSlot}
            />
          )}
        </>
      )}
      {standing && engine && (
        <>
          <RulersAndGuides
            engine={engine}
            snapshot={snapshot}
            canvas={canvasElement}
            rulerLayer={rulerLayer}
            rulersAway={controlsAway}
          />
          {snapshot.straightEdge && (
            <StraightEdgeOverlay
              engine={engine}
              snapshot={snapshot}
              canvas={canvasElement}
            />
          )}
          <EraserTrail
            canvas={canvasElement}
            active={
              snapshot.tool === "eraser" && !eyedropper.over && !previewing
            }
          />
          <SizeCursor
            canvas={canvasElement}
            active={hasTip(snapshot.tool) && !eyedropper.over && !previewing}
            centred={sizing}
            radius={toolSize(snapshot).value / 2}
            zoom={snapshot.view.zoom}
          />
          <EyedropperLoupe
            engine={engine}
            canvas={canvasElement}
            eyedropper={eyedropper}
            hex={snapshot.color.hex}
          />
        </>
      )}
      {standing && engine && (
        <StudioChrome
          hidden={controlsAway}
          rulersVisible={snapshot.rulersVisible}
        >
          <LeftEdge
            snapshot={snapshot}
            layer={handLayer}
            intoMask={intoMask}
            edges={edges}
            picking={eyedropper.armed}
            onPicking={eyedropper.arm}
            canTransform={canRunStudioCommand(
              transformCommand(handLayer),
              commandContext
            )}
            off={previewing}
            runCommand={runCommand}
          />
          <RightEdge
            engine={engine}
            snapshot={snapshot}
            layersOpen={openPanels.layers}
            onLayersOpen={openLayers}
            covered={editingBrush}
            off={previewing}
            edges={edges}
            onPlaceImage={placeImage}
            canRun={(id, layerId) =>
              canRunStudioCommand(id, { ...commandContext, layerId })
            }
            runCommand={runCommand}
          />
          <BottomEdge
            engine={engine}
            snapshot={snapshot}
            intoMask={intoMask}
            onVectorLayer={onVectorLayer}
            palettes={paletteStore}
            open={openPanels}
            setOpen={setPanelOpen}
            colourPanel={
              <ColorPanel
                engine={engine}
                snapshot={snapshot}
                store={paletteStore}
                picking={eyedropper.armed}
                onEyedropper={() => eyedropper.arm(true)}
                onClose={closePicker}
              />
            }
            onToggleColour={togglePicker}
            colourRef={colourSwatch}
            library={library}
            brushStore={brushStore}
            onPickBrush={pickUp}
            vectorBrushLibrary={vectorBrushLibrary}
            vectorBrushStore={vectorBrushStore}
            onSizing={setSizing}
            onEditBrush={openBrushEditor}
            brushDotRef={brushDot}
            covered={layersUp}
            off={previewing}
            edges={edges}
            runCommand={runCommand}
          />
          <TopEdge
            engine={engine}
            documentId={documentId}
            snapshot={snapshot}
            documentName={
              documentName || snapshot.documentName || DEFAULT_DOCUMENT_NAME
            }
            onRename={onRename ?? engine.renameDocument}
            newDocumentDialog={newDocumentDialog}
            cardOpen={openPanels.documentCard}
            onCardOpen={openDocumentCard}
            shareLink={shareLink}
            shareExportOpen={openPanels.shareExport}
            onShareExportOpen={openShareExport}
            synced={!!remote}
            libraryHref={libraryHref}
            sync={sync}
            retried={retried}
            reconnected={wasOffline}
            onRetrySync={() => {
              setFailure("retried")
              void engine.sync()
            }}
            onSyncFailureSeen={() => setFailure("seen")}
            covered={editingBrush || layersUp}
            barUp={boxUp || isSelectionTool(snapshot.tool) || vectorBarUp}
            pillRef={setDryingPill}
            history={history}
            historyOpen={openPanels.history}
            onToggleHistory={toggleHistory}
            onCloseHistory={() => void history.close()}
            syncRef={syncIcon}
            edges={edges}
            whyNot={(id) => whyNotStudioCommand(id, commandContext)}
            runCommand={runCommand}
          />
          <StudioNotices
            snapshot={snapshot}
            openElsewhere={openElsewhere}
            imageProblem={imageProblem}
            inLine={!!history.shown}
            synced={!!remote}
            pill={dryingPill}
            bar={
              previewing ? (
                <VersionPreviewBar history={history} />
              ) : boxUp ? (
                <div ref={setBarSlot} className="contents" />
              ) : isSelectionTool(snapshot.tool) ? (
                <SelectionBar
                  engine={engine}
                  snapshot={snapshot}
                  mode={selectionMode}
                  whyNoFeather={whyNotStudioCommand(
                    "select.feather",
                    commandContext
                  )}
                  runCommand={runCommand}
                />
              ) : vectorBarUp ? (
                <VectorBar
                  engine={engine}
                  snapshot={snapshot}
                  usable={
                    onVectorLayer &&
                    !(handLayer?.kind === "vector" && handLayer.locked)
                  }
                  empty={
                    handLayer?.kind === "vector" && handLayer.objects === 0
                  }
                  nodeUnder={nodeUnder}
                  runCommand={runCommand}
                />
              ) : null
            }
          />
          {/* No edge's, and so there while they hide: a brush is shaped by
              painting beside it. It lies over the right edge and is clear of
              the bottom one, and leaves half of a narrow window to paint on. */}
          {editingBrush && (
            <aside
              ref={brushPanelRef}
              className={cn(
                "pointer-events-auto absolute top-7 right-7 bottom-23 flex w-90 max-w-[calc(50vw-2.5rem)] flex-col rounded-xl raised slide-in-from-bottom-2 slide-out-to-bottom-1",
                PANEL
              )}
            >
              {/* The one the bottom edge shows, so that what is edited is
                  what is named there. */}
              {snapshot.tool === "pressure" || onVectorLayer ? (
                <VectorBrushEditorPanel
                  engine={engine}
                  snapshot={snapshot}
                  library={vectorBrushLibrary}
                  store={vectorBrushStore}
                  onClose={closeBrushEditor}
                  onEscape={closeInFront}
                />
              ) : (
                <BrushEditorPanel
                  engine={engine}
                  snapshot={snapshot}
                  library={library}
                  brushStore={brushStore}
                  inHand={inHand}
                  onClose={closeBrushEditor}
                  onEscape={closeInFront}
                />
              )}
            </aside>
          )}
          {imageOverCanvas && (
            <div
              role="status"
              className="pointer-events-none absolute top-[calc(--spacing(3)+var(--rulers))] right-3 bottom-3 left-[calc(--spacing(3)+var(--rulers))] grid place-items-center rounded-xl border-2 border-dashed border-vermilion bg-paper-raised/20"
            >
              <span className="rounded-lg bg-paper-raised/95 px-4 py-2 text-sm shadow-dialog">
                Drop to place the image on its own layer
              </span>
            </div>
          )}
        </StudioChrome>
      )}
      {/* The rulers' own layer, over the controls; see the guides above. */}
      <div
        ref={setRulerLayer}
        className="pointer-events-none absolute inset-0"
        hidden={controlsAway || !standing}
      />
      {zen && snapshot.status === "ready" && <ZenHint back={edges.peeking} />}
      {!standing &&
        (painted ? (
          <CanvasStopped
            state={
              snapshot.status === "lost"
                ? "stopped"
                : failed || unavailable
                  ? "failed"
                  : "restarting"
            }
            onRestart={() => void engine?.dispatch({ type: "initialize" })}
          />
        ) : unavailable ? (
          <UnsupportedBrowser />
        ) : (
          <OpeningScreen
            name={loadingName}
            preview={openingPreview}
            size={documentSize}
            libraryHref={libraryHref}
            synced={!!remote}
            failed={
              failed
                ? {
                    body: snapshot.problem?.message ?? "",
                    onRetry: () =>
                      void engine?.dispatch({ type: "initialize" }),
                  }
                : undefined
            }
          />
        ))}
      {engine && (
        <>
          <LayerFilterCard engine={engine} snapshot={snapshot} />
          <FeatherCard
            engine={engine}
            snapshot={snapshot}
            open={featherOpen}
            initial={featherRadius}
            onOpenChange={setFeatherOpen}
            onApply={(radius) => {
              setFeatherRadius(radius)
              void engine.dispatch({ type: "featherSelection", radius })
            }}
          />
        </>
      )}
      <RestoreVersionDialog history={history} backTo={syncIcon} />
      <ConfirmLayerDialog
        confirming={confirming}
        onOpenChange={(open) => !open && setConfirming(null)}
        onConfirm={({ layer, action }) =>
          void engine?.dispatch(
            action === "clear"
              ? { type: "clearLayer", id: layer.id }
              : { type: "removeLayer", id: layer.id }
          )
        }
      />
      <SettingsDialog
        section={settings}
        onSectionChange={setSettings}
        commands={studioCommands}
        pen={penStore}
      />
      <CommandPalette
        registry={commands}
        context={commandContext}
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        toggleId={PALETTE_COMMAND}
        whereItLives={(query) => whereItLives(query, brushKey)}
      />
    </main>
  )
}
