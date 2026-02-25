"use client"

import * as React from "react"
import * as ReactDOM from "react-dom"
import { X, GripHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import AssetPreview from "@/components/assets/asset-preview"

interface FilePreviewDialogProps {
  open: boolean
  onClose: () => void
  assetKey: string
  name: string
}

export function FilePreviewDialog({ open, onClose, assetKey, name }: FilePreviewDialogProps) {
  const [pos, setPos] = React.useState({ x: 80, y: 80 })
  const dragRef = React.useRef<{
    startX: number
    startY: number
    origX: number
    origY: number
  } | null>(null)

  // Reset position when panel is reopened
  React.useEffect(() => {
    if (open) setPos({ x: 80, y: 80 })
  }, [open])

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y }
  }
  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    setPos({
      x: dragRef.current.origX + e.clientX - dragRef.current.startX,
      y: dragRef.current.origY + e.clientY - dragRef.current.startY,
    })
  }
  const handleDragEnd = () => { dragRef.current = null }

  if (!open) return null

  const panel = (
    <div
      style={{
        position: "fixed",
        left: pos.x,
        top: pos.y,
        width: 760,
        height: 560,
        zIndex: 60,
        resize: "both",
        overflow: "hidden",
        minWidth: 400,
        minHeight: 300,
        maxWidth: "calc(100vw - 40px)",
        maxHeight: "calc(100vh - 40px)",
      }}
      className="flex flex-col rounded-lg border bg-background shadow-2xl"
    >
      {/* ── Title bar / drag handle ── */}
      <div
        className="flex items-center gap-2 px-3 py-2 border-b bg-muted/30 cursor-grab active:cursor-grabbing select-none shrink-0"
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
      >
        <GripHorizontal className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <span className="flex-1 text-xs font-semibold truncate">{name}</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* ── Content area ── */}
      <div className="flex-1 overflow-auto min-h-0">
        <AssetPreview assetKey={assetKey} />
      </div>

      {/* ── Resize hint corner ── */}
      <div className="absolute bottom-0 right-0 h-4 w-4 cursor-se-resize pointer-events-none opacity-30">
        <svg viewBox="0 0 16 16" fill="currentColor" className="text-muted-foreground">
          <path d="M11 13H13V11H11ZM7 13H9V11H7ZM11 9H13V7H11ZM3 13H5V11H3Z" />
        </svg>
      </div>
    </div>
  )

  return typeof document !== "undefined"
    ? ReactDOM.createPortal(panel, document.body)
    : null
}
