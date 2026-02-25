// Scene domain types

// ── Layer Group ────────────────────────────────────────────────────────────────
export interface LayerGroup {
  id: string
  name: string
  collapsed: boolean
}

// ── Layer Style (per-type paint overrides) ─────────────────────────────────────
export interface LayerStyleRaster {
  kind: "raster"
  opacity: number           // 0–1
  brightnessMin: number     // 0–1
  brightnessMax: number     // 0–1
  saturation: number        // -1–1
  contrast: number          // -1–1
  hueRotate: number         // 0–360
}

export interface LayerStyleVector {
  kind: "vector"
  fillColor: string
  fillOpacity: number       // 0–1
  outlineColor: string
  lineWidth: number         // 0–10
  lineOpacity: number       // 0–1
}

export interface LayerStylePoint {
  kind: "point"
  circleRadius: number      // 1–20
  circleColor: string
  circleOpacity: number     // 0–1
  circleStrokeWidth: number // 0–5
  circleStrokeColor: string
}

export interface LayerStyleHeatmap {
  kind: "heatmap"
  intensity: number         // 1–5
  radius: number            // 5–50
  opacity: number           // 0–1
}

export type LayerStyle =
  | LayerStyleRaster
  | LayerStyleVector
  | LayerStylePoint
  | LayerStyleHeatmap

// ── Default styles factory ─────────────────────────────────────────────────────
export function defaultStyle(type: LayerType, color?: string): LayerStyle {
  switch (type) {
    case "raster":
      return { kind: "raster", opacity: 1, brightnessMin: 0, brightnessMax: 1, saturation: 0, contrast: 0, hueRotate: 0 }
    case "vector":
    case "result":
      return { kind: "vector", fillColor: color ?? "#377eb8", fillOpacity: 0.4, outlineColor: color ?? "#377eb8", lineWidth: 1.5, lineOpacity: 1 }
    case "point":
      return { kind: "point", circleRadius: 5, circleColor: color ?? "#377eb8", circleOpacity: 1, circleStrokeWidth: 1, circleStrokeColor: "#ffffff" }
    case "heatmap":
      return { kind: "heatmap", intensity: 1, radius: 20, opacity: 0.8 }
    default:
      return { kind: "raster", opacity: 1, brightnessMin: 0, brightnessMax: 1, saturation: 0, contrast: 0, hueRotate: 0 }
  }
}

export interface Scene {
  id: string
  name: string
  description: string
  thumbnail?: string
  createdAt: string
  updatedAt: string
  layerCount: number
  tags?: string[]
}

export type LayerType = "raster" | "vector" | "point" | "result" | "heatmap" | "wms"

export interface SceneLayer {
  id: string
  name: string
  type: LayerType
  visible: boolean
  opacity: number
  source?: string
  // File linkage
  fileId?: string
  /** Loaded GeoJSON data for vector layers */
  geoData?: GeoJSONFeatureCollection | null
  /** Download URL for raster / preview layers */
  rasterUrl?: string
  /** Hex fill colour assigned when layer is created */
  color?: string
  /** Layer group id (undefined = ungrouped) */
  group?: string
  /** Per-layer paint style overrides */
  style?: LayerStyle
  /**
   * Rendered TIF tile produced by GeoService.
   * Present only for TIF raster layers.
   */
  rasterTile?: {
    tileId: string
    /** Absolute URL of the PNG, e.g. http://localhost:8002/tiles/<uuid>.png */
    url: string
    /** Mapbox image source corners: [[W,N],[E,N],[E,S],[W,S]] */
    coordinates: [[number, number], [number, number], [number, number], [number, number]]
    /** [west, south, east, north] in EPSG:4326 */
    bbox: [number, number, number, number]
    vmin: number
    vmax: number
    colormap: string
  }
}

/** A minimal GeoJSON FeatureCollection (avoids importing @types/geojson) */
export type GeoJSONGeometryType =
  | "Point" | "MultiPoint"
  | "LineString" | "MultiLineString"
  | "Polygon" | "MultiPolygon"
  | "GeometryCollection"

export interface GeoJSONFeature {
  type: "Feature"
  geometry: { type: GeoJSONGeometryType; coordinates: unknown } | null
  properties: Record<string, unknown> | null
}

export interface GeoJSONFeatureCollection {
  type: "FeatureCollection"
  features: GeoJSONFeature[]
}

export type FileNodeType = "file" | "folder"
export type FileDataType = "geojson" | "tiff" | "shp" | "csv" | "kml" | "gpkg" | "other"

/** A file that has been imported into the scene workspace (copied from Assets) */
export interface SceneFileEntry {
  /** Uses the assetKey as stable id */
  id: string
  name: string
  dataType: FileDataType
  size?: number
  /** Original key in the Assets module */
  assetKey: string
  /** Whether the file has already been pushed to the layer list */
  addedToMap: boolean
}

/** Geo-spatial data types that can be rendered on the map */
export const GEO_DATA_TYPES: FileDataType[] = ["geojson", "shp", "tiff", "kml", "gpkg"]

export interface FileNode {
  id: string
  name: string
  type: FileNodeType
  dataType?: FileDataType
  size?: number
  children?: FileNode[]
  expanded?: boolean
}

export type PlanTaskStatus = "pending" | "running" | "done" | "failed" | "skipped"

export interface PlanTask {
  id: string
  label: string
  status: PlanTaskStatus
}

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  thinking?: string
  tasks?: PlanTask[]
  timestamp: Date
  isStreaming?: boolean
}

// ── Map view state ─────────────────────────────────────────────────────────────
export interface MapViewState {
  longitude: number
  latitude: number
  zoom: number
  bearing: number
  pitch: number
}

export type BasemapStyle =
  | "satellite"
  | "satellite-streets"
  | "streets"
  | "outdoors"
  | "dark"
  | "light"

/** Panel layout persisted as part of the scene snapshot */
export interface PanelLayout {
  filesOpen: boolean
  rightOpen: boolean
  /** react-resizable-panels sizes: [left%, center%, right%] when both panels open */
  sizes: number[]
  /** vertical split inside the left panel: [files%, layers%] */
  leftSizes: number[]
}

/** Serialisable shape stored in localStorage */
export interface SceneSnapshot {
  version: 1
  savedAt: string
  files: SceneFileEntry[]
  layers: SceneLayer[]
  groups: LayerGroup[]
  /** ChatMessage with timestamp serialised to ISO string */
  chatMessages: Array<Omit<ChatMessage, "timestamp"> & { timestamp: string }>
  selectedAgent: string
  mapViewState: MapViewState
  basemap: BasemapStyle
  panelLayout?: PanelLayout
}

export interface GeoAgent {
  id: string
  name: string
  description: string
  icon: string
}

// ── Mock data helpers ──────────────────────────────────────────────────────────

export const MOCK_AGENTS: GeoAgent[] = [
  {
    id: "geo-analyst",
    name: "GeoAnalyst",
    description: "Spatial analysis & overlay operations",
    icon: "🗺️",
  },
  {
    id: "remote-sensing",
    name: "RemoteSensing AI",
    description: "Satellite imagery interpretation & classification",
    icon: "🛰️",
  },
  {
    id: "invest-runner",
    name: "InVEST Runner",
    description: "Ecosystem services modelling (natcap.invest)",
    icon: "🌿",
  },
  {
    id: "data-engineer",
    name: "DataEngineer",
    description: "Data ingestion, cleaning & format conversion",
    icon: "⚙️",
  },
]

export const MOCK_SCENES: Scene[] = [
  {
    id: "s1",
    name: "Beijing Urban Expansion",
    description: "Land-use change analysis for Beijing metropolitan area 2010-2023.",
    createdAt: "2025-11-20",
    updatedAt: "2026-01-15",
    layerCount: 6,
    tags: ["urban", "land-use"],
  },
  {
    id: "s2",
    name: "Yangtze River Basin Flood Risk",
    description: "Flood susceptibility mapping using DEM and precipitation layers.",
    createdAt: "2025-12-05",
    updatedAt: "2026-02-10",
    layerCount: 9,
    tags: ["hydrology", "risk"],
  },
  {
    id: "s3",
    name: "Sichuan Carbon Monitoring",
    description: "Forest carbon stock and sequestration estimation for Sichuan province.",
    createdAt: "2026-01-08",
    updatedAt: "2026-02-18",
    layerCount: 4,
    tags: ["carbon", "forest"],
  },
  {
    id: "s4",
    name: "Coastal Erosion Monitoring",
    description: "Shoreline change detection along Bohai Sea coast 2015-2025.",
    createdAt: "2026-02-01",
    updatedAt: "2026-02-20",
    layerCount: 5,
    tags: ["coastal", "change-detection"],
  },
]

export const MOCK_LAYERS: SceneLayer[] = [
  { id: "l1", name: "Satellite Imagery", type: "raster", visible: true, opacity: 1 },
  { id: "l2", name: "Administrative Boundary", type: "vector", visible: true, opacity: 0.8 },
  { id: "l3", name: "Road Network", type: "vector", visible: true, opacity: 1 },
  { id: "l4", name: "DEM (30m)", type: "raster", visible: false, opacity: 0.7 },
  { id: "l5", name: "POI Markers", type: "point", visible: true, opacity: 1 },
  { id: "l6", name: "Analysis Output", type: "result", visible: true, opacity: 0.9 },
  { id: "l7", name: "Heatmap Overlay", type: "heatmap", visible: false, opacity: 0.6 },
]

export const MOCK_FILES: FileNode[] = [
  {
    id: "f1",
    name: "Inputs",
    type: "folder",
    expanded: true,
    children: [
      { id: "f1-1", name: "boundary.geojson", type: "file", dataType: "geojson", size: 42_000 },
      { id: "f1-2", name: "dem_30m.tiff", type: "file", dataType: "tiff", size: 158_200_000 },
      { id: "f1-3", name: "roads.shp", type: "file", dataType: "shp", size: 6_700_000 },
    ],
  },
  {
    id: "f2",
    name: "Outputs",
    type: "folder",
    expanded: false,
    children: [
      { id: "f2-1", name: "analysis_result.geojson", type: "file", dataType: "geojson", size: 890_000 },
      { id: "f2-2", name: "report.csv", type: "file", dataType: "csv", size: 12_000 },
    ],
  },
  {
    id: "f3",
    name: "Styles",
    type: "folder",
    expanded: false,
    children: [
      { id: "f3-1", name: "choropleth.json", type: "file", dataType: "other", size: 3_400 },
    ],
  },
]
