"use client"

import * as React from "react"
import type {
  SceneFileEntry,
  SceneLayer,
  LayerType,
  LayerGroup,
  LayerStyle,
  FileDataType,
  GeoJSONFeatureCollection,
  ChatMessage,
  MapViewState,
  BasemapStyle,
  SceneSnapshot,
  PanelLayout,
} from "./types"
import { MOCK_AGENTS, defaultStyle } from "./types"

// ── Colour palette ─────────────────────────────────────────────────────────────
const LAYER_COLORS = [
  "#e41a1c", "#377eb8", "#4daf4a", "#984ea3",
  "#ff7f00", "#a65628", "#f781bf", "#17becf",
]
let colorCursor = 0
function nextColor() {
  return LAYER_COLORS[colorCursor++ % LAYER_COLORS.length]
}

// ── Default map view ─────────────────────────────────────────────────────────
const DEFAULT_MAP_VIEW: MapViewState = {
  longitude: 116.4,
  latitude: 39.9,
  zoom: 10,
  bearing: 0,
  pitch: 0,
}

// ── localStorage helpers ──────────────────────────────────────────────────────
const STORAGE_KEY_PREFIX = "geosrf:scene:"

function loadSnapshot(sceneId: string): SceneSnapshot | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${sceneId}`)
    if (!raw) return null
    const snap = JSON.parse(raw) as SceneSnapshot
    return snap.version === 1 ? snap : null
  } catch {
    return null
  }
}

function serializeMessages(
  msgs: ChatMessage[]
): SceneSnapshot["chatMessages"] {
  return msgs
    .filter((m) => !m.isStreaming)
    .map((m) => ({
      ...m,
      timestamp:
        m.timestamp instanceof Date
          ? m.timestamp.toISOString()
          : String(m.timestamp),
      isStreaming: undefined,
    }))
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function extensionToDataType(name: string): FileDataType {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  if (["geojson", "json"].includes(ext)) return "geojson"
  if (["tif", "tiff"].includes(ext)) return "tiff"
  if (ext === "shp") return "shp"
  if (["kml", "kmz"].includes(ext)) return "kml"
  if (ext === "gpkg") return "gpkg"
  if (ext === "csv") return "csv"
  return "other"
}

function fileToLayerType(dataType: FileDataType): LayerType {
  if (dataType === "tiff") return "raster"
  if (["geojson", "shp", "kml", "gpkg"].includes(dataType)) return "vector"
  return "vector"
}

// ── Context value type ─────────────────────────────────────────────────────────
export interface SceneContextValue {
  files: SceneFileEntry[]
  layers: SceneLayer[]   // ordered: index 0 = topmost z-order

  /** Import a file from the global Assets module into this scene */
  importFile: (assetKey: string, name: string, size?: number) => SceneFileEntry | null
  removeFile: (id: string) => void

  /**
   * Add a layer for a scene file.  Caller is responsible for fetching geoData
   * (GeoJSON) and passing it in; pass null/undefined for rasters / SHP.
   * For TIF layers pass rasterTile (rendered by GeoService).
   */
  addLayer: (
    fileEntry: SceneFileEntry,
    geoData?: GeoJSONFeatureCollection | null,
    rasterUrl?: string,
    rasterTile?: SceneLayer["rasterTile"]
  ) => void
  removeLayer: (id: string) => void
  toggleLayerVisibility: (id: string) => void
  changeLayerOpacity: (id: string, opacity: number) => void
  updateLayerStyle: (id: string, patch: Partial<LayerStyle>) => void
  moveLayerUp: (id: string) => void
  moveLayerDown: (id: string) => void
  reorderLayer: (sourceId: string, targetId: string) => void

  // ── Layer groups ──
  groups: LayerGroup[]
  addLayerGroup: (name: string) => string
  removeLayerGroup: (id: string) => void
  updateLayerGroup: (id: string, patch: Partial<Omit<LayerGroup, "id">>) => void
  setLayerGroup: (layerId: string, groupId: string | undefined) => void

  /** The layer id the map should fly-to next (null = no pending focus) */
  focusLayerId: string | null
  /** Signal MapboxView to zoom/fit to this layer's bounds */
  focusLayer: (id: string) => void
  /** Called by MapboxView after it has handled the focus (clears the signal) */
  clearFocusLayer: () => void

  // ── Chat ──
  chatMessages: ChatMessage[]
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
  selectedAgent: string
  setSelectedAgent: (id: string) => void

  // ── Map view ──
  mapViewState: MapViewState
  setMapViewState: (v: MapViewState) => void
  basemap: BasemapStyle
  setBasemap: (b: BasemapStyle) => void

  // ── Panel layout ──
  panelLayout: PanelLayout
  setPanelLayout: (patch: Partial<PanelLayout>) => void

  // ── Persistence ──
  saveScene: () => boolean
  lastSaved: Date | null
}

// ── Context ───────────────────────────────────────────────────────────────────
export const SceneContext = React.createContext<SceneContextValue | null>(null)

export function useSceneContext() {
  const ctx = React.useContext(SceneContext)
  if (!ctx) throw new Error("useSceneContext must be used within <SceneProvider>")
  return ctx
}

// ── Provider ──────────────────────────────────────────────────────────────────
export function SceneProvider({
  children,
  sceneId,
}: {
  children: React.ReactNode
  sceneId?: string
}) {
  // ── Geo state – start empty on both server & client (SSR-safe) ──
  const [files, setFiles] = React.useState<SceneFileEntry[]>([])
  const [layers, setLayers] = React.useState<SceneLayer[]>([])
  const [groups, setGroups] = React.useState<LayerGroup[]>([])
  const [focusLayerId, setFocusLayerId] = React.useState<string | null>(null)

  // ── Chat state ──
  const [chatMessages, setChatMessages] = React.useState<ChatMessage[]>([])
  const [selectedAgent, setSelectedAgentRaw] = React.useState<string>(MOCK_AGENTS[0].id)

  // ── Map view state ──
  const [mapViewState, setMapViewState] = React.useState<MapViewState>(DEFAULT_MAP_VIEW)
  const [basemap, setBasemapRaw] = React.useState<BasemapStyle>("satellite-streets")

  // ── Panel layout ──
  const DEFAULT_PANEL_LAYOUT: PanelLayout = { filesOpen: true, rightOpen: true, sizes: [22, 44, 34], leftSizes: [45, 55] }
  const [panelLayout, setPanelLayoutRaw] = React.useState<PanelLayout>(DEFAULT_PANEL_LAYOUT)

  // ── Persistence ──
  const [lastSaved, setLastSaved] = React.useState<Date | null>(null)

  // ── Restore from localStorage after hydration ─────────────────────────────
  // Using a ref so the restore itself doesn't trigger auto-save.
  const restoredRef = React.useRef(false)
  React.useEffect(() => {
    if (!sceneId || restoredRef.current) return
    restoredRef.current = true
    const snap = loadSnapshot(sceneId)
    if (!snap) return
    if (snap.files)       setFiles(snap.files)
    if (snap.layers)      setLayers(snap.layers)
    if (snap.groups)      setGroups(snap.groups)
    if (snap.chatMessages) {
      setChatMessages(
        snap.chatMessages.map((m) => ({
          ...m,
          timestamp: new Date(m.timestamp),
          isStreaming: false,
        }))
      )
    }
    if (snap.selectedAgent) setSelectedAgentRaw(snap.selectedAgent)
    if (snap.mapViewState)  setMapViewState(snap.mapViewState)
    if (snap.basemap)       setBasemapRaw(snap.basemap)
    if (snap.panelLayout)   setPanelLayoutRaw(snap.panelLayout)
    if (snap.savedAt)       setLastSaved(new Date(snap.savedAt))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId])

  const setSelectedAgent = React.useCallback(
    (id: string) => setSelectedAgentRaw(id),
    []
  )
  const setBasemap = React.useCallback(
    (b: BasemapStyle) => setBasemapRaw(b),
    []
  )
  const setPanelLayout = React.useCallback(
    (patch: Partial<PanelLayout>) => setPanelLayoutRaw((prev) => ({ ...prev, ...patch })),
    []
  )
  const focusLayer = React.useCallback((id: string) => setFocusLayerId(id), [])
  const clearFocusLayer = React.useCallback(() => setFocusLayerId(null), [])

  // ── Save to localStorage ──────────────────────────────────────────────────
  const doSave = React.useCallback((): boolean => {
    if (!sceneId) return false
    const snap: SceneSnapshot = {
      version: 1,
      savedAt: new Date().toISOString(),
      files,
      layers,
      groups,
      chatMessages: serializeMessages(chatMessages),
      selectedAgent,
      mapViewState,
      basemap,
      panelLayout,
    }
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${sceneId}`, JSON.stringify(snap))
      setLastSaved(new Date())
      return true
    } catch (e) {
      console.warn("[SceneProvider] save failed:", e)
      return false
    }
  }, [sceneId, files, layers, groups, chatMessages, selectedAgent, mapViewState, basemap, panelLayout])

  const saveScene = doSave

  // ── Auto-save (debounced 1.5 s); only runs after restore has completed so
  //    we never overwrite localStorage with the empty initial state.
  React.useEffect(() => {
    if (!restoredRef.current) return
    const t = setTimeout(doSave, 1500)
    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, layers, groups, chatMessages, selectedAgent, mapViewState, basemap, panelLayout, sceneId])

  // ── File operations ──────────────────────────────────────────────────────
  const importFile = React.useCallback(
    (assetKey: string, name: string, size?: number): SceneFileEntry | null => {
      let result: SceneFileEntry | null = null
      setFiles((prev) => {
        if (prev.some((f) => f.assetKey === assetKey)) {
          result = prev.find((f) => f.assetKey === assetKey) ?? null
          return prev
        }
        const entry: SceneFileEntry = {
          id: assetKey,
          name,
          dataType: extensionToDataType(name),
          size,
          assetKey,
          addedToMap: false,
        }
        result = entry
        return [...prev, entry]
      })
      return result
    },
    []
  )

  const removeFile = React.useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
    // also remove any linked layer
    setLayers((prev) => prev.filter((l) => l.fileId !== id))
  }, [])

  // ── Layer operations ─────────────────────────────────────────────────────
  const addLayer = React.useCallback(
    (
      fileEntry: SceneFileEntry,
      geoData?: GeoJSONFeatureCollection | null,
      rasterUrl?: string,
      rasterTile?: SceneLayer["rasterTile"]
    ) => {
      const layerId = `layer-${fileEntry.id}`
      setLayers((prev) => {
        if (prev.some((l) => l.id === layerId)) return prev
        const layerType = fileToLayerType(fileEntry.dataType)
        const layerColor = nextColor()
        const layer: SceneLayer = {
          id: layerId,
          name: fileEntry.name,
          type: layerType,
          visible: true,
          opacity: 1,
          fileId: fileEntry.id,
          geoData: geoData ?? null,
          rasterUrl: rasterUrl ?? undefined,
          rasterTile: rasterTile ?? undefined,
          color: layerColor,
          style: defaultStyle(layerType, layerColor),
        }
        return [layer, ...prev] // inserted at top = highest z-order
      })
      setFiles((prev) =>
        prev.map((f) => (f.id === fileEntry.id ? { ...f, addedToMap: true } : f))
      )
    },
    []
  )

  const removeLayer = React.useCallback((id: string) => {
    setLayers((prev) => prev.filter((l) => l.id !== id))
    const fileId = layers.find((l) => l.id === id)?.fileId
    if (fileId) {
      setFiles((prev) =>
        prev.map((f) => (f.id === fileId ? { ...f, addedToMap: false } : f))
      )
    }
  }, [layers])

  const toggleLayerVisibility = React.useCallback((id: string) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)))
  }, [])

  const changeLayerOpacity = React.useCallback((id: string, opacity: number) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, opacity } : l)))
  }, [])

  const updateLayerStyle = React.useCallback((id: string, patch: Partial<LayerStyle>) => {
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l
        const base = l.style ?? defaultStyle(l.type, l.color)
        return { ...l, style: { ...base, ...patch } as LayerStyle }
      })
    )
  }, [])

  // ── Group operations ──────────────────────────────────────────────────────
  const addLayerGroup = React.useCallback((name: string): string => {
    const id = `group-${Date.now()}`
    setGroups((prev) => [...prev, { id, name, collapsed: false }])
    return id
  }, [])

  const removeLayerGroup = React.useCallback((id: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== id))
    // Unassign layers from the deleted group
    setLayers((prev) => prev.map((l) => (l.group === id ? { ...l, group: undefined } : l)))
  }, [])

  const updateLayerGroup = React.useCallback(
    (id: string, patch: Partial<Omit<LayerGroup, "id">>) => {
      setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)))
    },
    []
  )

  const setLayerGroup = React.useCallback((layerId: string, groupId: string | undefined) => {
    setLayers((prev) => prev.map((l) => (l.id === layerId ? { ...l, group: groupId } : l)))
  }, [])

  const moveLayerUp = React.useCallback((id: string) => {
    setLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id)
      if (idx <= 0) return prev
      const next = [...prev]
      ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
      return next
    })
  }, [])

  const moveLayerDown = React.useCallback((id: string) => {
    setLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id)
      if (idx < 0 || idx >= prev.length - 1) return prev
      const next = [...prev]
      ;[next[idx], next[idx + 1]] = [next[idx + 1], next[idx]]
      return next
    })
  }, [])

  const reorderLayer = React.useCallback((sourceId: string, targetId: string) => {
    setLayers((prev) => {
      const from = prev.findIndex((l) => l.id === sourceId)
      const to   = prev.findIndex((l) => l.id === targetId)
      if (from === -1 || to === -1 || from === to) return prev
      const next = [...prev]
      const [item] = next.splice(from, 1)
      const insertAt = next.findIndex((l) => l.id === targetId)
      next.splice(insertAt, 0, item)
      return next
    })
  }, [])

  const value: SceneContextValue = React.useMemo(
    () => ({
      files,
      layers,
      importFile,
      removeFile,
      addLayer,
      removeLayer,
      toggleLayerVisibility,
      changeLayerOpacity,
      updateLayerStyle,
      moveLayerUp,
      moveLayerDown,
      reorderLayer,
      groups,
      addLayerGroup,
      removeLayerGroup,
      updateLayerGroup,
      setLayerGroup,
      focusLayerId,
      focusLayer,
      clearFocusLayer,
      chatMessages,
      setChatMessages,
      selectedAgent,
      setSelectedAgent,
      mapViewState,
      setMapViewState,
      basemap,
      setBasemap,
      panelLayout,
      setPanelLayout,
      saveScene,
      lastSaved,
    }),
    [
      files, layers,
      importFile, removeFile,
      addLayer, removeLayer,
      toggleLayerVisibility, changeLayerOpacity, updateLayerStyle,
      moveLayerUp, moveLayerDown, reorderLayer,
      groups, addLayerGroup, removeLayerGroup, updateLayerGroup, setLayerGroup,
      focusLayerId, focusLayer, clearFocusLayer,
      chatMessages, setChatMessages,
      selectedAgent, setSelectedAgent,
      mapViewState, setMapViewState,
      basemap, setBasemap,
      panelLayout, setPanelLayout,
      saveScene, lastSaved,
    ]
  )

  return <SceneContext.Provider value={value}>{children}</SceneContext.Provider>
}
