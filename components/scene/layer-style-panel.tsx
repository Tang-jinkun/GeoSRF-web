"use client"

/**
 * LayerStylePanel – floating, resizable panel for editing per-layer paint style.
 *
 * Design: schema-driven controls – each layer type has a list of FieldDef
 * descriptors; the panel iterates over them to render sliders / colour pickers.
 *
 * Interaction
 *  • Drag the title bar to reposition.
 *  • Drag the ↘ handle in the bottom-right corner to resize.
 *  • Click × to close.
 */

import * as React from "react"
import { X, GripVertical, Paintbrush2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { SceneLayer, LayerStyle, LayerType } from "./types"
import { defaultStyle } from "./types"
import { useSceneContext } from "./scene-context"

// ── Field schema ───────────────────────────────────────────────────────────────

type FieldType = "slider" | "color" | "select"

interface FieldDef {
  key: string
  label: string
  type: FieldType
  min?: number
  max?: number
  step?: number
  options?: { label: string; value: string }[]
  group?: string
}

const RASTER_FIELDS: FieldDef[] = [
  { key: "opacity",       label: "Opacity",           type: "slider", min: 0, max: 1, step: 0.01, group: "Rendering" },
  { key: "brightnessMin", label: "Brightness Min",    type: "slider", min: 0, max: 1, step: 0.01, group: "Rendering" },
  { key: "brightnessMax", label: "Brightness Max",    type: "slider", min: 0, max: 1, step: 0.01, group: "Rendering" },
  { key: "saturation",    label: "Saturation",        type: "slider", min: -1, max: 1, step: 0.01, group: "Color" },
  { key: "contrast",      label: "Contrast",          type: "slider", min: -1, max: 1, step: 0.01, group: "Color" },
  { key: "hueRotate",     label: "Hue Rotate",        type: "slider", min: 0, max: 360, step: 1,  group: "Color" },
]

const VECTOR_FIELDS: FieldDef[] = [
  { key: "fillColor",    label: "Fill Color",         type: "color",  group: "Fill" },
  { key: "fillOpacity",  label: "Fill Opacity",       type: "slider", min: 0, max: 1, step: 0.01, group: "Fill" },
  { key: "outlineColor", label: "Outline Color",      type: "color",  group: "Outline" },
  { key: "lineWidth",    label: "Outline Width",      type: "slider", min: 0, max: 10, step: 0.5, group: "Outline" },
  { key: "lineOpacity",  label: "Outline Opacity",    type: "slider", min: 0, max: 1, step: 0.01, group: "Outline" },
]

const POINT_FIELDS: FieldDef[] = [
  { key: "circleRadius",      label: "Radius",           type: "slider", min: 1, max: 30, step: 0.5, group: "Circle" },
  { key: "circleColor",       label: "Color",            type: "color",  group: "Circle" },
  { key: "circleOpacity",     label: "Opacity",          type: "slider", min: 0, max: 1, step: 0.01, group: "Circle" },
  { key: "circleStrokeWidth", label: "Stroke Width",     type: "slider", min: 0, max: 8, step: 0.5, group: "Stroke" },
  { key: "circleStrokeColor", label: "Stroke Color",     type: "color",  group: "Stroke" },
]

const HEATMAP_FIELDS: FieldDef[] = [
  { key: "intensity", label: "Intensity", type: "slider", min: 0, max: 5,  step: 0.1, group: "Heatmap" },
  { key: "radius",    label: "Radius",    type: "slider", min: 5, max: 80, step: 1,   group: "Heatmap" },
  { key: "opacity",   label: "Opacity",   type: "slider", min: 0, max: 1,  step: 0.01, group: "Heatmap" },
]

function getFields(type: LayerType): FieldDef[] {
  switch (type) {
    case "raster":         return RASTER_FIELDS
    case "vector":
    case "result":
    case "wms":            return VECTOR_FIELDS
    case "point":          return POINT_FIELDS
    case "heatmap":        return HEATMAP_FIELDS
    default:               return VECTOR_FIELDS
  }
}

function getStyleValue(style: LayerStyle, key: string): unknown {
  return (style as unknown as Record<string, unknown>)[key]
}

// ── Single field renderer ──────────────────────────────────────────────────────

interface FieldRendererProps {
  field: FieldDef
  style: LayerStyle
  onChange: (key: string, value: unknown) => void
}

function FieldRenderer({ field, style, onChange }: FieldRendererProps) {
  const value = getStyleValue(style, field.key)

  if (field.type === "slider") {
    const num = typeof value === "number" ? value : 0
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">{field.label}</Label>
          <span className="text-xs tabular-nums font-mono text-foreground/70 bg-muted px-1.5 py-0.5 rounded min-w-[3rem] text-right">
            {typeof num === "number" ? num.toFixed(field.step && field.step < 1 ? 2 : 0) : "–"}
          </span>
        </div>
        <Slider
          min={field.min ?? 0}
          max={field.max ?? 1}
          step={field.step ?? 0.01}
          value={[num]}
          onValueChange={([v]) => onChange(field.key, v)}
          className="h-4"
        />
      </div>
    )
  }

  if (field.type === "color") {
    const hex = typeof value === "string" ? value : "#000000"
    return (
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs text-muted-foreground">{field.label}</Label>
        <div className="flex items-center gap-2">
          <div className="relative h-7 w-7 rounded cursor-pointer overflow-hidden border border-border/60 shadow-sm">
            <input
              type="color"
              value={hex}
              onChange={(e) => onChange(field.key, e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="absolute inset-0 rounded" style={{ background: hex }} />
          </div>
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wide">{hex}</span>
        </div>
      </div>
    )
  }

  if (field.type === "select" && field.options) {
    return (
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs text-muted-foreground">{field.label}</Label>
        <Select
          value={String(value ?? "")}
          onValueChange={(v) => onChange(field.key, v)}
        >
          <SelectTrigger className="h-7 text-xs w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }

  return null
}

// ── Panel ──────────────────────────────────────────────────────────────────────

interface LayerStylePanelProps {
  layer: SceneLayer
  onClose: () => void
  /** Initial top-left position in viewport coordinates (default: near top-right) */
  initialPos?: { x: number; y: number }
}

const DEFAULT_W = 420
const DEFAULT_H = 540
const MIN_W = 320
const MIN_H = 300
const MAX_W = 720
const MAX_H = 860

export function LayerStylePanel({ layer, onClose, initialPos }: LayerStylePanelProps) {
  const { updateLayerStyle } = useSceneContext()

  // Default: centered in the viewport
  const [pos, setPos] = React.useState(() => {
    if (initialPos) return initialPos
    const vw = typeof window !== "undefined" ? window.innerWidth  : 1280
    const vh = typeof window !== "undefined" ? window.innerHeight : 800
    return {
      x: Math.max(0, Math.round((vw - DEFAULT_W) / 2)),
      y: Math.max(0, Math.round((vh - DEFAULT_H) / 2)),
    }
  })
  const [size, setSize] = React.useState({ w: DEFAULT_W, h: DEFAULT_H })

  // Live style – merge saved style with defaults so all keys are always present
  const liveStyle: LayerStyle = React.useMemo(
    () => ({ ...defaultStyle(layer.type, layer.color), ...(layer.style ?? {}) }),
    [layer.style, layer.type, layer.color]
  )

  // ── Drag to move ──
  const dragRef = React.useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null)

  const handleDragStart = React.useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: pos.x, oy: pos.y }

    function onMove(ev: MouseEvent) {
      if (!dragRef.current) return
      setPos({
        x: Math.max(0, dragRef.current.ox + ev.clientX - dragRef.current.startX),
        y: Math.max(0, dragRef.current.oy + ev.clientY - dragRef.current.startY),
      })
    }
    function onUp() {
      dragRef.current = null
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }, [pos])

  // ── Drag to resize ──
  const resizeRef = React.useRef<{ startX: number; startY: number; ow: number; oh: number } | null>(null)

  const handleResizeStart = React.useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    resizeRef.current = { startX: e.clientX, startY: e.clientY, ow: size.w, oh: size.h }

    function onMove(ev: MouseEvent) {
      if (!resizeRef.current) return
      setSize({
        w: Math.min(MAX_W, Math.max(MIN_W, resizeRef.current.ow + ev.clientX - resizeRef.current.startX)),
        h: Math.min(MAX_H, Math.max(MIN_H, resizeRef.current.oh + ev.clientY - resizeRef.current.startY)),
      })
    }
    function onUp() {
      resizeRef.current = null
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }, [size])

  // ── Handle field change ──
  const handleChange = React.useCallback((key: string, value: unknown) => {
    updateLayerStyle(layer.id, { [key]: value } as Partial<LayerStyle>)
  }, [layer.id, updateLayerStyle])

  const fields = getFields(layer.type)

  // Group fields by their `group` key for sectioned rendering
  const sections = React.useMemo(() => {
    const map = new Map<string, FieldDef[]>()
    for (const f of fields) {
      const g = f.group ?? "General"
      if (!map.has(g)) map.set(g, [])
      map.get(g)!.push(f)
    }
    return [...map.entries()]
  }, [fields])

  return (
    <>
      {/* ── Backdrop ── */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
      />
      {/* ── Panel ── */}
      <div
        className="fixed z-50 flex flex-col rounded-xl border border-border bg-background shadow-2xl select-none overflow-hidden"
        style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
      >
      {/* ── Title bar / drag handle ── */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-3 border-b cursor-grab active:cursor-grabbing shrink-0 bg-muted/40"
        onMouseDown={handleDragStart}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Paintbrush2 className="h-4 w-4 text-primary shrink-0" />
          <span className="text-sm font-semibold truncate">{layer.name}</span>
          <span className="text-xs text-muted-foreground shrink-0 capitalize bg-muted px-1.5 py-0.5 rounded">{layer.type}</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          onClick={onClose}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* ── Scrollable field area ── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 py-4 space-y-5">
        {sections.map(([sectionName, sectionFields]) => (
          <div key={sectionName} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {sectionName}
              </span>
              <div className="flex-1 h-px bg-border/60" />
            </div>
            <div className="space-y-4">
              {sectionFields.map((field) => (
                <FieldRenderer
                  key={field.key}
                  field={field}
                  style={liveStyle}
                  onChange={handleChange}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* ── Resize handle (bottom-right corner) ── */}
      <div
        className="absolute bottom-0 right-0 h-5 w-5 cursor-se-resize flex items-end justify-end pb-1 pr-1 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
        onMouseDown={handleResizeStart}
      >
        <svg width="10" height="10" viewBox="0 0 8 8" fill="currentColor">
          <path d="M0 8L8 0v8H0z" />
        </svg>
      </div>
    </div>
    </>
  )
}
