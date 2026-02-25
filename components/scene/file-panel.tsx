"use client"

import * as React from "react"
import { useSession } from "next-auth/react"
import {
  FileJson,
  FileImage,
  FileSpreadsheet,
  File,
  Import,
  MoreVertical,
  Trash2,
  Eye,
  MapPin,
  MapPinOff,
  Loader2,
  FolderSymlink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { FileDataType, SceneFileEntry, GeoJSONFeatureCollection } from "./types"
import { GEO_DATA_TYPES } from "./types"
import { useSceneContext } from "./scene-context"
import { AssetPickerDialog } from "@/components/assets/asset-picker-dialog"
import { FilePreviewDialog } from "./file-preview-dialog"
import { assetService } from "@/app/api/assetService"
import { geoService } from "@/app/api/geoService"
import { toast } from "sonner"

function formatBytes(bytes?: number): string {
  if (!bytes) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function FileIcon({ dataType, className }: { dataType?: FileDataType; className?: string }) {
  switch (dataType) {
    case "geojson":
    case "kml":
    case "gpkg":
      return <FileJson className={cn("h-3.5 w-3.5 text-orange-500", className)} />
    case "tiff":
      return <FileImage className={cn("h-3.5 w-3.5 text-blue-500", className)} />
    case "csv":
      return <FileSpreadsheet className={cn("h-3.5 w-3.5 text-green-500", className)} />
    case "shp":
      return <FileJson className={cn("h-3.5 w-3.5 text-purple-500", className)} />
    default:
      return <File className={cn("h-3.5 w-3.5 text-muted-foreground", className)} />
  }
}

// ── File Row ──────────────────────────────────────────────────────────────────
interface FileRowProps {
  file: SceneFileEntry
  selected: boolean
  loading: boolean
  onSelect: () => void
  onAddToMap: () => void
  onRemoveFromMap: () => void
  onPreview: () => void
  onRemove: () => void
}

function FileRow({
  file,
  selected,
  loading,
  onSelect,
  onAddToMap,
  onRemoveFromMap,
  onPreview,
  onRemove,
}: FileRowProps) {
  const isGeo = GEO_DATA_TYPES.includes(file.dataType)

  return (
    <div className="w-full min-w-0">
      <div
        className={cn(
          "group flex items-center gap-1 w-full rounded-md px-2 py-1 text-sm cursor-pointer hover:bg-muted/50 transition-colors",
          selected && "bg-muted text-foreground",
          !selected && "text-muted-foreground hover:text-foreground"
        )}
        onClick={onSelect}
      >
        <span className="h-3 w-3 shrink-0" />
        <FileIcon dataType={file.dataType} />
        <span className="flex-1 min-w-0 truncate text-xs leading-5">{file.name}</span>

        {file.addedToMap && (
          <Badge
            variant="outline"
            className="text-[9px] px-1 py-0 h-3.5 shrink-0 border-primary/40 text-primary"
          >
            map
          </Badge>
        )}

        {file.size && !file.addedToMap && (
          <span className="text-[10px] text-muted-foreground/60 shrink-0 mr-1">
            {formatBytes(file.size)}
          </span>
        )}

        {loading && <Loader2 className="h-3 w-3 animate-spin shrink-0 text-primary" />}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="text-xs">
            {isGeo && !file.addedToMap && (
              <DropdownMenuItem className="text-xs gap-2" onClick={onAddToMap}>
                <MapPin className="h-3 w-3" /> Add to map
              </DropdownMenuItem>
            )}
            {isGeo && file.addedToMap && (
              <DropdownMenuItem className="text-xs gap-2" onClick={onRemoveFromMap}>
                <MapPinOff className="h-3 w-3" /> Remove from map
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="text-xs gap-2" onClick={onPreview}>
              <Eye className="h-3 w-3" /> Preview
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-xs gap-2 text-destructive focus:text-destructive"
              onClick={onRemove}
            >
              <Trash2 className="h-3 w-3" /> Remove from scene
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ onImport }: { onImport: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3 px-4 py-8 text-center">
      <FolderSymlink className="h-8 w-8 text-muted-foreground/30" />
      <p className="text-xs text-muted-foreground">
        No files in this scene yet.
        <br />
        Import files from your Assets library.
      </p>
      <Button variant="outline" size="sm" className="text-xs h-7" onClick={onImport}>
        <Import className="h-3 w-3 mr-1" />
        Import from Assets
      </Button>
    </div>
  )
}

// ── Main Panel ────────────────────────────────────────────────────────────────
interface FilePanelProps {
  className?: string
}

export function FilePanel({ className }: FilePanelProps) {
  const { data: session } = useSession()
  const backendToken = (session as any)?.backendToken as string | undefined

  const { files, importFile, removeFile, addLayer, removeLayer } = useSceneContext()

  const [selected, setSelected] = React.useState<string | null>(null)
  const [assetPickerOpen, setAssetPickerOpen] = React.useState(false)
  const [loadingFileId, setLoadingFileId] = React.useState<string | null>(null)
  const [previewFile, setPreviewFile] = React.useState<SceneFileEntry | null>(null)

  // ── Import from asset picker ────────────────────────────────────────────
  const handleAssetSelect = React.useCallback(
    (assetKey: string, name: string) => {
      setAssetPickerOpen(false)
      const entry = importFile(assetKey, name)
      if (!entry) {
        toast.info("File already in scene")
      } else {
        toast.success(`Imported "${name}"`)
      }
    },
    [importFile]
  )

  // ── Add geo file to map ─────────────────────────────────────────────────
  const handleAddToMap = React.useCallback(
    async (file: SceneFileEntry) => {
      if (file.addedToMap) return
      setLoadingFileId(file.id)
      try {
        if (file.dataType === "tiff") {
          // ── TIF: render via GeoService ─────────────────────────────────
          const detail = await assetService.getAssetDetail(file.assetKey, backendToken)
          const rawUrl = detail?.url as string | undefined
          if (!rawUrl) throw new Error("No download URL from server")
          const fullUrl = assetService.buildAssetUrl(rawUrl)
          toast.loading(`Rendering "${file.name}"…`, { id: `render-${file.id}` })
          const renderRes = await geoService.renderTif({ url: fullUrl })
          toast.dismiss(`render-${file.id}`)
          const rasterTile = geoService.toRasterTile(renderRes)
          addLayer(file, null, undefined, rasterTile)

        } else if (file.dataType === "geojson") {
          // ── GeoJSON: parse and load ────────────────────────────────────
          const detail = await assetService.getAssetDetail(file.assetKey, backendToken)
          const url = detail?.url as string | undefined
          if (!url) throw new Error("No download URL from server")
          const text = await assetService.downloadText(assetService.buildAssetUrl(url))
          const geoData = JSON.parse(text) as GeoJSONFeatureCollection
          addLayer(file, geoData)

        } else {
          // ── Other geo formats: add without data (future: shp converter)
          addLayer(file, null)
        }

        toast.success(`Added "${file.name}" to map`)
      } catch (err: any) {
        toast.dismiss(`render-${file.id}`)
        toast.error(`Failed to load "${file.name}": ${err.message ?? "Unknown error"}`)
      } finally {
        setLoadingFileId(null)
      }
    },
    [backendToken, addLayer]
  )

  // ── Remove from map ─────────────────────────────────────────────────────
  const handleRemoveFromMap = React.useCallback(
    (file: SceneFileEntry) => {
      removeLayer(`layer-${file.id}`)
      toast.success(`Removed "${file.name}" from map`)
    },
    [removeLayer]
  )

  return (
    <TooltipProvider delayDuration={400}>
      <div className={cn("flex h-full flex-col", className)}>
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Files
          </span>
          <div className="flex items-center gap-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setAssetPickerOpen(true)}
                >
                  <Import className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Import from Assets</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* File list */}
        {files.length === 0 ? (
          <EmptyState onImport={() => setAssetPickerOpen(true)} />
        ) : (
          <ScrollArea className="flex-1">
            <div className="py-1 overflow-x-hidden">
              {files.map((file) => (
                <FileRow
                  key={file.id}
                  file={file}
                  selected={selected === file.id}
                  loading={loadingFileId === file.id}
                  onSelect={() => setSelected(file.id)}
                  onAddToMap={() => handleAddToMap(file)}
                  onRemoveFromMap={() => handleRemoveFromMap(file)}
                  onPreview={() => setPreviewFile(file)}
                  onRemove={() => {
                    toast.warning(`Remove "${file.name}" from scene?`, {
                      action: {
                        label: "Remove",
                        onClick: () => {
                          removeFile(file.id)
                          if (selected === file.id) setSelected(null)
                          toast.success(`Removed "${file.name}"`)
                        },
                      },
                      cancel: { label: "Cancel", onClick: () => {} },
                      duration: 7000,
                    })
                  }}
                />
              ))}
            </div>
          </ScrollArea>
        )}

        {/* Import from Assets dialog */}
        <AssetPickerDialog
          open={assetPickerOpen}
          onClose={() => setAssetPickerOpen(false)}
          onSelect={handleAssetSelect}
          mode="file"
          title="Import file into scene"
        />

        {/* File preview dialog */}
        {previewFile && (
          <FilePreviewDialog
            open={!!previewFile}
            onClose={() => setPreviewFile(null)}
            assetKey={previewFile.assetKey}
            name={previewFile.name}
          />
        )}
      </div>
    </TooltipProvider>
  )
}
