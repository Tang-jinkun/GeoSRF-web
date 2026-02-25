"use client"

import * as React from "react"
import Map, {
  Source,
  Layer,
  type MapRef,
  type MapMouseEvent,
} from "react-map-gl/mapbox"
import "mapbox-gl/dist/mapbox-gl.css"
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Compass,
  Satellite,
  Map as MapIcon,
  CrosshairIcon,
  Globe2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { SceneContext } from "./scene-context"
import type { GeoJSONFeatureCollection, BasemapStyle, MapViewState, LayerStyleVector, LayerStylePoint, LayerStyleRaster } from "./types"

// ── Bbox helper ────────────────────────────────────────────────────────────────
function computeBBox(
  geoData: GeoJSONFeatureCollection
): [[number, number], [number, number]] | null {
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity

  function walk(c: unknown): void {
    if (!Array.isArray(c)) return
    if (typeof c[0] === "number") {
      const [lng, lat] = c as number[]
      if (lng < minLng) minLng = lng
      if (lat < minLat) minLat = lat
      if (lng > maxLng) maxLng = lng
      if (lat > maxLat) maxLat = lat
    } else {
      for (const child of c) walk(child)
    }
  }

  for (const f of geoData.features) {
    if (!f.geometry) continue
    walk((f.geometry as any).coordinates)
  }

  if (!isFinite(minLng)) return null
  return [[minLng, minLat], [maxLng, maxLat]]
}

const BASEMAPS: { id: BasemapStyle; label: string; color: string; url: string }[] = [
  { id: "satellite",         label: "Satellite",          color: "#1a3a2a", url: "mapbox://styles/mapbox/satellite-v9" },
  { id: "satellite-streets", label: "Satellite + Streets", color: "#1a2e3a", url: "mapbox://styles/mapbox/satellite-streets-v12" },
  { id: "streets",           label: "Streets",             color: "#f5f5f0", url: "mapbox://styles/mapbox/streets-v12" },
  { id: "outdoors",          label: "Outdoors",            color: "#e8f0d8", url: "mapbox://styles/mapbox/outdoors-v12" },
  { id: "dark",              label: "Dark",                color: "#1a1a2e", url: "mapbox://styles/mapbox/dark-v11" },
  { id: "light",             label: "Light",               color: "#f8f8f8", url: "mapbox://styles/mapbox/light-v11" },
]

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ""

interface MapboxViewProps {
  className?: string
  sceneId?: string
}

export function MapboxView({ className }: MapboxViewProps) {
  const mapRef = React.useRef<MapRef>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const mapInnerRef = React.useRef<HTMLDivElement>(null)

  // Context (null-safe: component may be used outside a provider)
  const sceneCtx = React.useContext(SceneContext)

  // Basemap: prefer context value, fall back to local state for standalone use
  const [localBasemap, setLocalBasemap] = React.useState<BasemapStyle>("satellite-streets")
  const basemap = (sceneCtx?.basemap ?? localBasemap) as BasemapStyle
  const setBasemap = React.useCallback((b: BasemapStyle) => {
    if (sceneCtx) sceneCtx.setBasemap(b)
    else setLocalBasemap(b)
  }, [sceneCtx])

  const DEFAULT_VIEW = { longitude: 116.4, latitude: 39.9, zoom: 10, bearing: 0, pitch: 0 }

  const [zoom, setZoom] = React.useState(DEFAULT_VIEW.zoom)
  const [bearing, setBearing] = React.useState(DEFAULT_VIEW.bearing)
  const [coords, setCoords] = React.useState({ lng: DEFAULT_VIEW.longitude, lat: DEFAULT_VIEW.latitude })
  const [fullscreen, setFullscreen] = React.useState(false)
  const [projection, setProjection] = React.useState<"globe" | "mercator">("globe")
  const [mapLoaded, setMapLoaded] = React.useState(false)

  // Initial map view: always use default for SSR consistency.
  // Jump to saved view once BOTH: (1) map is loaded and (2) snapshot has been restored
  // (indicated by lastSaved being non-null — null means brand-new scene with nothing to restore).
  const appliedRestoredView = React.useRef(false)
  React.useEffect(() => {
    if (appliedRestoredView.current) return
    if (!mapLoaded) return
    if (!sceneCtx?.lastSaved) return          // no snapshot → nothing to restore
    const v = sceneCtx.mapViewState
    appliedRestoredView.current = true
    mapRef.current?.jumpTo({
      center: [v.longitude, v.latitude],
      zoom: v.zoom,
      bearing: v.bearing,
      pitch: v.pitch,
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapLoaded, sceneCtx?.lastSaved, sceneCtx?.mapViewState])

  // Drive projection imperatively so we never pass a new object prop every render
  React.useEffect(() => {
    if (!mapLoaded) return
    mapRef.current?.getMap().setProjection({ name: projection })
  }, [projection, mapLoaded])
  // Render layers bottom-to-top: reverse so that layers[0] (topmost in panel) renders last → appears on top
  const renderableLayers = React.useMemo(() => {
    if (!sceneCtx) return []
    return [...sceneCtx.layers].reverse().filter((l) => l.visible)
  }, [sceneCtx])

  // Split for different render paths
  const vectorLayers = React.useMemo(
    () => renderableLayers.filter((l) => l.geoData),
    [renderableLayers]
  )
  const rasterTileLayers = React.useMemo(
    () => renderableLayers.filter((l) => l.rasterTile),
    [renderableLayers]
  )

  // ── Flicker-free resize: freeze canvas + CSS scale during drag, resize() on settle ──
  React.useEffect(() => {
    const container = containerRef.current
    const inner = mapInnerRef.current
    if (!container || !inner) return

    let isDragging = false
    let frozenW = 0
    let frozenH = 0
    let stableTimer: ReturnType<typeof setTimeout> | null = null

    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect

      if (!isDragging) {
        // Start of a new drag sequence – snapshot the current rendered canvas size
        isDragging = true
        const canvas = mapRef.current?.getCanvas()
        frozenW = canvas ? canvas.offsetWidth : width
        frozenH = canvas ? canvas.offsetHeight : height
        // Pin the inner wrapper to the frozen size so Mapbox doesn't see the container change
        inner.style.position = "absolute"
        inner.style.top = "0"
        inner.style.left = "0"
        inner.style.width = frozenW + "px"
        inner.style.height = frozenH + "px"
        inner.style.transformOrigin = "top left"
        inner.style.willChange = "transform"
      }

      // Stretch the frozen canvas to fill the new container size – zero blank area
      inner.style.transform = `scaleX(${width / frozenW}) scaleY(${height / frozenH})`

      // Once the container stops changing, restore layout and do one real resize
      if (stableTimer) clearTimeout(stableTimer)
      stableTimer = setTimeout(() => {
        stableTimer = null
        isDragging = false
        inner.style.position = ""
        inner.style.top = ""
        inner.style.left = ""
        inner.style.width = "100%"
        inner.style.height = "100%"
        inner.style.transform = ""
        inner.style.transformOrigin = ""
        inner.style.willChange = ""
        // Wait one frame so the browser resolves the new layout dimensions
        // before Mapbox reads the canvas size — this keeps the camera state intact.
        requestAnimationFrame(() => { mapRef.current?.resize() })
      }, 120)
    })

    ro.observe(container)
    return () => {
      ro.disconnect()
      if (stableTimer) clearTimeout(stableTimer)
    }
  }, [])

  // ── Zoom to layer when focusLayerId changes ────────────────────────────────
  React.useEffect(() => {
    if (!sceneCtx?.focusLayerId) return
    const layer = sceneCtx.layers.find((l) => l.id === sceneCtx.focusLayerId)
    sceneCtx.clearFocusLayer()
    if (!layer) return

    // Raster tile layer – use pre-computed bbox from GeoService
    if (layer.rasterTile) {
      const [west, south, east, north] = layer.rasterTile.bbox
      mapRef.current?.fitBounds([[west, south], [east, north]], { padding: 60, duration: 800, maxZoom: 18 })
      return
    }

    // Vector layer – compute bbox from GeoJSON
    if (!layer.geoData) return
    const bbox = computeBBox(layer.geoData)
    if (!bbox) return
    mapRef.current?.fitBounds(bbox, { padding: 60, duration: 800, maxZoom: 18 })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneCtx?.focusLayerId])

  const currentStyle = BASEMAPS.find((b) => b.id === basemap)!.url

  const handleMouseMove = React.useCallback((e: MapMouseEvent) => {
    setCoords({ lng: +e.lngLat.lng.toFixed(4), lat: +e.lngLat.lat.toFixed(4) })
  }, [])

  // Sync camera state back to context for persistence
  const handleMoveEnd = React.useCallback(
    (e: { viewState: { longitude: number; latitude: number; zoom: number; bearing: number; pitch: number } }) => {
      const v = e.viewState
      sceneCtx?.setMapViewState({
        longitude: v.longitude,
        latitude: v.latitude,
        zoom: v.zoom,
        bearing: v.bearing,
        pitch: v.pitch,
      })
    },
    [sceneCtx]
  )

  const handleZoomIn      = () => mapRef.current?.zoomIn()
  const handleZoomOut     = () => mapRef.current?.zoomOut()
  const handleResetBearing = () => mapRef.current?.easeTo({ bearing: 0, duration: 400 })

  // ── No token fallback ──────────────────────────────────────────────────────
  if (!TOKEN) {
    return (
      <div className={cn("relative flex h-full w-full items-center justify-center rounded-lg bg-muted/40 border border-dashed", className)}>
        <div className="text-center text-xs text-muted-foreground space-y-1">
          <MapIcon className="h-8 w-8 mx-auto opacity-30" />
          <p className="font-medium">Mapbox token missing</p>
          <p className="opacity-60">Set <code className="font-mono">NEXT_PUBLIC_MAPBOX_TOKEN</code> in .env.local</p>
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider delayDuration={400}>
      <div
        ref={containerRef}
        className={cn("relative h-full w-full overflow-hidden rounded-lg", className)}
      >
        {/* ── Real Mapbox GL map ── */}
        <div ref={mapInnerRef} style={{ width: "100%", height: "100%" }}>
        <Map
          ref={mapRef}
          mapboxAccessToken={TOKEN}
          mapStyle={currentStyle}
          initialViewState={{
            longitude: DEFAULT_VIEW.longitude,
            latitude: DEFAULT_VIEW.latitude,
            zoom: DEFAULT_VIEW.zoom,
            bearing: DEFAULT_VIEW.bearing,
            pitch: DEFAULT_VIEW.pitch,
          }}
          style={{ width: "100%", height: "100%" }}
          onMouseMove={handleMouseMove}
          onZoom={(e) => setZoom(+e.viewState.zoom.toFixed(1))}
          onRotate={(e) => setBearing(+e.viewState.bearing.toFixed(0))}
          onMoveEnd={handleMoveEnd}
          onLoad={() => setMapLoaded(true)}
          attributionControl={false}
        >
          {/* ── GeoJSON (vector) layers from scene context ── */}
          {vectorLayers.map((layer) => {
            const vs = layer.style?.kind === "vector" ? (layer.style as LayerStyleVector) : null
            const ps = layer.style?.kind === "point"  ? (layer.style as LayerStylePoint)  : null
            const fallbackColor = layer.color ?? "#377eb8"
            return (
            <Source
              key={layer.id}
              id={layer.id}
              type="geojson"
              data={layer.geoData as any}
            >
              {/* Fill for polygons */}
              <Layer
                id={`${layer.id}-fill`}
                type="fill"
                filter={["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]]}
                paint={{
                  "fill-color": vs?.fillColor ?? fallbackColor,
                  "fill-opacity": vs?.fillOpacity ?? layer.opacity * 0.4,
                }}
              />
              {/* Outline for polygons + lines */}
              <Layer
                id={`${layer.id}-line`}
                type="line"
                filter={["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon", "LineString", "MultiLineString"]]]}
                paint={{
                  "line-color": vs?.outlineColor ?? fallbackColor,
                  "line-width": vs?.lineWidth ?? 1.5,
                  "line-opacity": vs?.lineOpacity ?? layer.opacity,
                }}
              />
              {/* Circles for points */}
              <Layer
                id={`${layer.id}-circle`}
                type="circle"
                filter={["in", ["geometry-type"], ["literal", ["Point", "MultiPoint"]]]}
                paint={{
                  "circle-color": ps?.circleColor ?? fallbackColor,
                  "circle-radius": ps?.circleRadius ?? 5,
                  "circle-opacity": ps?.circleOpacity ?? layer.opacity,
                  "circle-stroke-width": ps?.circleStrokeWidth ?? 1,
                  "circle-stroke-color": ps?.circleStrokeColor ?? "#fff",
                }}
              />
            </Source>
            )
          })}

          {/* ── TIF raster tile layers (rendered by GeoService → PNG overlay) ── */}
          {rasterTileLayers.map((layer) => {
            const rs = layer.style?.kind === "raster" ? (layer.style as LayerStyleRaster) : null
            return (
            <Source
              key={layer.id}
              id={layer.id}
              type="image"
              url={layer.rasterTile!.url}
              coordinates={layer.rasterTile!.coordinates}
            >
              <Layer
                id={`${layer.id}-raster`}
                type="raster"
                paint={{
                  "raster-opacity": rs?.opacity ?? layer.opacity,
                  "raster-brightness-min": rs?.brightnessMin ?? 0,
                  "raster-brightness-max": rs?.brightnessMax ?? 1,
                  "raster-saturation": rs?.saturation ?? 0,
                  "raster-contrast": rs?.contrast ?? 0,
                  "raster-hue-rotate": rs?.hueRotate ?? 0,
                  "raster-fade-duration": 0,
                }}
              />
            </Source>
            )
          })}
        </Map>
        </div>{/* end mapInnerRef wrapper */}

        {/* ── Controls (top-right) ── */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
          {/* Basemap switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="secondary" className="h-8 w-8 shadow-sm border bg-background/90 backdrop-blur-sm">
                <Satellite className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="text-xs">Basemap Style</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {BASEMAPS.map((bm) => (
                <DropdownMenuItem
                  key={bm.id}
                  onClick={() => setBasemap(bm.id)}
                  className="flex items-center gap-2 text-xs"
                >
                  <div className="h-4 w-4 rounded-sm border shrink-0" style={{ background: bm.color }} />
                  {bm.label}
                  {basemap === bm.id && <span className="ml-auto text-primary">✓</span>}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Projection toggle: Globe ↔ Mercator */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant={projection === "globe" ? "secondary" : "outline"}
                className="h-8 w-8 shadow-sm border bg-background/90 backdrop-blur-sm"
                onClick={() => setProjection((p) => (p === "globe" ? "mercator" : "globe"))}
              >
                <Globe2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">
              {projection === "globe" ? "Switch to flat (Mercator)" : "Switch to globe"}
            </TooltipContent>
          </Tooltip>

          {/* Zoom in */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="secondary" className="h-8 w-8 shadow-sm border bg-background/90 backdrop-blur-sm" onClick={handleZoomIn}>
                <ZoomIn className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">Zoom in</TooltipContent>
          </Tooltip>

          {/* Zoom out */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="secondary" className="h-8 w-8 shadow-sm border bg-background/90 backdrop-blur-sm" onClick={handleZoomOut}>
                <ZoomOut className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">Zoom out</TooltipContent>
          </Tooltip>

          {/* Reset bearing */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="secondary" className="h-8 w-8 shadow-sm border bg-background/90 backdrop-blur-sm" onClick={handleResetBearing}>
                <Compass
                  className="h-3.5 w-3.5 transition-transform duration-300"
                  style={{ transform: `rotate(${-bearing}deg)` }}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">Reset bearing</TooltipContent>
          </Tooltip>

          {/* Fullscreen */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="secondary" className="h-8 w-8 shadow-sm border bg-background/90 backdrop-blur-sm" onClick={() => setFullscreen((f) => !f)}>
                {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">Fullscreen</TooltipContent>
          </Tooltip>
        </div>

        {/* ── Zoom level (top-left) ── */}
        <div className="absolute top-3 left-3 z-10">
          <div className="flex items-center gap-1.5 rounded-md bg-background/80 backdrop-blur-sm border px-2 py-1 text-xs text-muted-foreground">
            <MapIcon className="h-3 w-3" />
            <span>z{zoom}</span>
          </div>
        </div>

        {/* ── Cursor coordinates (bottom-left) ── */}
        <div className="absolute bottom-5 left-3 z-10">
          <div className="flex items-center gap-1 text-xs text-muted-foreground/90 bg-background/70 backdrop-blur-sm px-2 py-0.5 rounded">
            <CrosshairIcon className="h-3 w-3" />
            <span>{coords.lng}°E&nbsp;&nbsp;{coords.lat}°N</span>
          </div>
        </div>

        {/* ── Attribution (bottom-right) ── */}
        <div className="absolute bottom-1.5 right-2 z-10 text-[10px] text-muted-foreground/60 bg-background/50 px-1 rounded">
          ©{" "}
          <a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noreferrer" className="hover:underline">
            Mapbox
          </a>{" "}
          ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="hover:underline">
            OpenStreetMap
          </a>
        </div>
      </div>
    </TooltipProvider>
  )
}

