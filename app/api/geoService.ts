/**
 * GeoService API client (port 8002)
 * Handles TIF → PNG tile rendering via the Python GeoService.
 */
import axios from "axios"
import { GEO_SERVICE_BASE_URL } from "@/lib/utils"
import type { SceneLayer } from "@/components/scene/types"

const geoClient = axios.create({ baseURL: GEO_SERVICE_BASE_URL })

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RenderTifRequest {
  /** HTTP URL to download the TIF from (used instead of path) */
  url?: string
  /** Absolute server path (alternative to url) */
  path?: string
  band?: number
  colormap?: string
  vmin?: number
  vmax?: number
  nodata?: number
}

export interface RenderTifResponse {
  tile_id: string
  /** Relative URL like /tiles/<uuid>.png  — use geoTileUrl() to make it absolute */
  url: string
  /** Mapbox image source corners [[W,N],[E,N],[E,S],[W,S]] */
  coordinates: [[number, number], [number, number], [number, number], [number, number]]
  /** [west, south, east, north] */
  bbox: [number, number, number, number]
  width: number
  height: number
  vmin: number
  vmax: number
  crs_native: string
  colormap: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Convert a relative /tiles/… path returned by GeoService to an absolute URL */
export function geoTileUrl(relativePath: string): string {
  if (relativePath.startsWith("http://") || relativePath.startsWith("https://")) {
    return relativePath
  }
  const normalized = relativePath.startsWith("/") ? relativePath : `/${relativePath}`
  return `${GEO_SERVICE_BASE_URL}${normalized}`
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const geoService = {
  /**
   * Check whether GeoService is reachable and GDAL is available.
   */
  health: async (): Promise<{ gdal_available: boolean; matplotlib_available: boolean }> => {
    const res = await geoClient.get("/")
    return res.data
  },

  /**
   * Render a TIF band to a PNG overlay tile.
   * Returns a RenderTifResponse; use geoTileUrl(res.url) to build the image URL.
   */
  renderTif: async (req: RenderTifRequest): Promise<RenderTifResponse> => {
    const res = await geoClient.post<RenderTifResponse>("/api/geo/tif/render", req)
    return res.data
  },

  /**
   * Get TIF metadata without rendering.
   */
  tifInfo: async (path: string) => {
    const res = await geoClient.get("/api/geo/tif/info", { params: { path } })
    return res.data
  },

  /**
   * Remove a rendered tile from the GeoService cache.
   */
  deleteTile: async (tileId: string) => {
    await geoClient.delete(`/api/geo/tiles/${tileId}`)
  },

  /**
   * Build the rasterTile object ready to be stored in a SceneLayer,
   * given a raw RenderTifResponse from geoService.renderTif().
   */
  toRasterTile: (res: RenderTifResponse): NonNullable<SceneLayer["rasterTile"]> => ({
    tileId: res.tile_id,
    url: geoTileUrl(res.url),
    coordinates: res.coordinates,
    bbox: res.bbox,
    vmin: res.vmin,
    vmax: res.vmax,
    colormap: res.colormap,
  }),
}
