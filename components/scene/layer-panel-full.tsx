"use client"

import * as React from "react"
import {
  Layers,
  Eye,
  EyeOff,
  GripVertical,
  MoreVertical,
  Trash2,
  Settings2,
  MoveUp,
  MoveDown,
  Focus,
  FolderPlus,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  X,
  Pencil,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { SceneLayer, LayerType, LayerGroup } from "./types"
import { useSceneContext } from "./scene-context"
import { LayerStylePanel } from "./layer-style-panel"

// ── Layer type badge colours ───────────────────────────────────────────────────
const LAYER_TYPE_COLORS: Record<LayerType, string> = {
  raster: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20",
  vector: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20",
  point: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/20",
  result: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/20",
  heatmap: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20",
  wms: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/20",
}

// ── Layer row ─────────────────────────────────────────────────────────────────

interface LayerRowProps {
  layer: SceneLayer
  groups: LayerGroup[]
  isDragOver: boolean
  onToggleVisibility: (id: string) => void
  onDelete: (id: string) => void
  onMoveUp: (id: string) => void
  onMoveDown: (id: string) => void
  onFocus: (id: string) => void
  onOpenStyle: (layer: SceneLayer) => void
  onSetGroup: (layerId: string, groupId: string | undefined) => void
  onDragStart: (id: string) => void
  onDragOver: (id: string) => void
  onDrop: (id: string) => void
  onDragEnd: () => void
}

function LayerRow({
  layer,
  groups,
  isDragOver,
  onToggleVisibility,
  onDelete,
  onMoveUp,
  onMoveDown,
  onFocus,
  onOpenStyle,
  onSetGroup,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: LayerRowProps) {
  return (
    <div
      className={cn(
        "group w-full min-w-0 rounded-md transition-colors",
        isDragOver && "ring-1 ring-primary/50 bg-primary/5"
      )}
      draggable
      onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; onDragStart(layer.id) }}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; onDragOver(layer.id) }}
      onDrop={(e) => { e.preventDefault(); onDrop(layer.id) }}
      onDragEnd={onDragEnd}
    >
      <div
        className={cn(
          "flex items-center gap-1.5 w-full rounded-md px-2 py-1.5 hover:bg-muted/40 transition-colors cursor-pointer",
          !layer.visible && "opacity-50"
        )}
        onClick={() => onFocus(layer.id)}
      >
        {/* Drag handle */}
        <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 cursor-grab" aria-hidden />

        {/* Visibility toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          onClick={(e) => { e.stopPropagation(); onToggleVisibility(layer.id) }}
        >
          {layer.visible ? (
            <Eye className="h-3.5 w-3.5 text-primary" />
          ) : (
            <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
          )}
        </Button>

        {/* Colour swatch */}
        {layer.color && (
          <span
            className="h-2.5 w-2.5 rounded-sm shrink-0 border border-border/40"
            style={{ background: layer.color }}
          />
        )}

        {/* Name */}
        <span className="flex-1 min-w-0 truncate text-xs">{layer.name}</span>

        {/* Type badge */}
        <Badge
          variant="outline"
          className={cn("text-[10px] px-1.5 py-0 h-4 shrink-0", LAYER_TYPE_COLORS[layer.type])}
        >
          {layer.type}
        </Badge>

        {/* Context menu */}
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
          <DropdownMenuContent align="end" className="text-xs w-44">
            <DropdownMenuItem className="text-xs gap-2" onClick={() => onFocus(layer.id)}>
              <Focus className="h-3 w-3" /> Zoom to layer
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-xs gap-2"
              onClick={(e) => { e.stopPropagation(); onOpenStyle(layer) }}
            >
              <Settings2 className="h-3 w-3" /> Layer style
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-xs gap-2" onClick={() => onMoveUp(layer.id)}>
              <MoveUp className="h-3 w-3" /> Move up
            </DropdownMenuItem>
            <DropdownMenuItem className="text-xs gap-2" onClick={() => onMoveDown(layer.id)}>
              <MoveDown className="h-3 w-3" /> Move down
            </DropdownMenuItem>
            {/* Assign to group sub-menu */}
            {groups.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="text-xs gap-2">
                    <Folder className="h-3 w-3" /> Move to group
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {layer.group && (
                      <DropdownMenuItem
                        className="text-xs gap-2"
                        onClick={() => onSetGroup(layer.id, undefined)}
                      >
                        <X className="h-3 w-3" /> Remove from group
                      </DropdownMenuItem>
                    )}
                    {groups.map((g) => (
                      <DropdownMenuItem
                        key={g.id}
                        className="text-xs gap-2"
                        onClick={() => onSetGroup(layer.id, g.id)}
                      >
                        <Folder className="h-3 w-3" />
                        {g.name}
                        {layer.group === g.id && <Check className="h-3 w-3 ml-auto" />}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-xs gap-2 text-destructive focus:text-destructive"
              onClick={() => onDelete(layer.id)}
            >
              <Trash2 className="h-3 w-3" /> Remove layer
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

// ── Group section ─────────────────────────────────────────────────────────────

interface GroupSectionProps {
  group: LayerGroup
  layers: SceneLayer[]
  allGroups: LayerGroup[]
  dragOverId: string | null
  isGroupDragOver: boolean
  onToggleCollapse: (id: string) => void
  onRenameGroup: (id: string, name: string) => void
  onDeleteGroup: (id: string) => void
  onToggleVisibility: (id: string) => void
  onDelete: (id: string) => void
  onMoveUp: (id: string) => void
  onMoveDown: (id: string) => void
  onFocus: (id: string) => void
  onOpenStyle: (layer: SceneLayer) => void
  onSetGroup: (layerId: string, groupId: string | undefined) => void
  onDragStart: (id: string) => void
  onDragOver: (id: string) => void
  onDrop: (id: string) => void
  onDragEnd: () => void
  onGroupDragOver: (groupId: string) => void
  onDropOnGroup: (groupId: string) => void
}

function GroupSection({
  group,
  layers,
  allGroups,
  dragOverId,
  isGroupDragOver,
  onToggleCollapse,
  onRenameGroup,
  onDeleteGroup,
  onToggleVisibility,
  onDelete,
  onMoveUp,
  onMoveDown,
  onFocus,
  onOpenStyle,
  onSetGroup,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onGroupDragOver,
  onDropOnGroup,
}: GroupSectionProps) {
  const [editing, setEditing] = React.useState(false)
  const [editName, setEditName] = React.useState(group.name)

  // Derived group visibility: all visible / mixed / none
  const allVisible = layers.length > 0 && layers.every((l) => l.visible)
  const anyVisible = layers.some((l) => l.visible)

  function handleToggleGroupVisibility(e: React.MouseEvent) {
    e.stopPropagation()
    // If all are visible → hide all. Otherwise → show all hidden.
    const targetVisible = !allVisible
    layers.forEach((l) => {
      if (l.visible !== targetVisible) onToggleVisibility(l.id)
    })
  }

  function commitRename() {
    const trimmed = editName.trim()
    if (trimmed) onRenameGroup(group.id, trimmed)
    else setEditName(group.name)
    setEditing(false)
  }

  return (
    <div className="mb-1 w-full min-w-0">
      {/* Group header */}
      <div
        className={cn(
          "group/grp flex items-center gap-1 w-full px-1 py-1 rounded hover:bg-muted/30 transition-colors",
          isGroupDragOver && "ring-1 ring-amber-400/60 bg-amber-400/10"
        )}
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; onGroupDragOver(group.id) }}
        onDrop={(e) => { e.preventDefault(); onDropOnGroup(group.id) }}
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 shrink-0"
          onClick={() => onToggleCollapse(group.id)}
        >
          {group.collapsed
            ? <ChevronRight className="h-3 w-3" />
            : <ChevronDown  className="h-3 w-3" />
          }
        </Button>

        {group.collapsed
          ? <Folder     className="h-3.5 w-3.5 text-amber-500/80 shrink-0" />
          : <FolderOpen className="h-3.5 w-3.5 text-amber-500/80 shrink-0" />
        }

        {/* Group-level visibility toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 shrink-0"
          onClick={handleToggleGroupVisibility}
          title={allVisible ? "Hide all layers" : "Show all layers"}
        >
          {allVisible ? (
            <Eye className="h-3 w-3 text-primary" />
          ) : anyVisible ? (
            <Eye className="h-3 w-3 text-muted-foreground/60" />
          ) : (
            <EyeOff className="h-3 w-3 text-muted-foreground/40" />
          )}
        </Button>

        {editing ? (
          <form
            className="flex-1 flex items-center gap-1"
            onSubmit={(e) => { e.preventDefault(); commitRename() }}
          >
            <Input
              autoFocus
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
              className="h-5 text-[11px] px-1 flex-1"
            />
          </form>
        ) : (
          <span
            className="flex-1 min-w-0 text-[11px] font-medium truncate cursor-pointer select-none"
            onDoubleClick={() => setEditing(true)}
          >
            {group.name}
          </span>
        )}

        <span className="text-[10px] text-muted-foreground/60 shrink-0">
          {layers.length}
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 shrink-0"
            >
              <MoreVertical className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 text-xs">
            <DropdownMenuItem className="text-xs gap-2" onClick={() => setEditing(true)}>
              <Pencil className="h-3 w-3" /> Rename
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-xs gap-2 text-destructive focus:text-destructive"
              onClick={() => onDeleteGroup(group.id)}
            >
              <Trash2 className="h-3 w-3" /> Delete group
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Group layers */}
      {!group.collapsed && (
        <div className="ml-3 pl-2 border-l border-border/40 space-y-0.5">
          {layers.length === 0 ? (
            <p className="text-[10px] text-muted-foreground/50 px-2 py-1 italic">Empty</p>
          ) : (
            layers.map((layer) => (
              <LayerRow
                key={layer.id}
                layer={layer}
                groups={allGroups}
                isDragOver={dragOverId === layer.id}
                onToggleVisibility={onToggleVisibility}
                onDelete={onDelete}
                onMoveUp={onMoveUp}
                onMoveDown={onMoveDown}
                onFocus={onFocus}
                onOpenStyle={onOpenStyle}
                onSetGroup={onSetGroup}
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onDrop={onDrop}
                onDragEnd={onDragEnd}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}

// ── Add-group inline form ──────────────────────────────────────────────────────

interface AddGroupFormProps {
  onAdd: (name: string) => void
  onCancel: () => void
}

function AddGroupForm({ onAdd, onCancel }: AddGroupFormProps) {
  const [name, setName] = React.useState("")

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed) { onAdd(trimmed); setName("") }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-1.5 px-2 py-1.5 border-b bg-muted/20"
    >
      <FolderPlus className="h-3.5 w-3.5 text-amber-500/80 shrink-0" />
      <Input
        autoFocus
        placeholder="Group name…"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
        className="flex-1 h-6 text-[11px] px-2"
      />
      <Button type="submit" size="icon" variant="ghost" className="h-6 w-6">
        <Check className="h-3 w-3 text-primary" />
      </Button>
      <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={onCancel}>
        <X className="h-3 w-3" />
      </Button>
    </form>
  )
}

// ── Main panel ────────────────────────────────────────────────────────────────

interface LayerPanelFullProps {
  className?: string
}

export function LayerPanelFull({ className }: LayerPanelFullProps) {
  const {
    layers,
    groups,
    removeLayer,
    toggleLayerVisibility,
    moveLayerUp,
    moveLayerDown,
    reorderLayer,
    focusLayer,
    addLayerGroup,
    removeLayerGroup,
    updateLayerGroup,
    setLayerGroup,
  } = useSceneContext()

  const [addingGroup, setAddingGroup] = React.useState(false)

  // ── Style panel state ──
  const [styleLayerId, setStyleLayerId] = React.useState<string | null>(null)
  // Keep live reference so style panel reflects real-time context changes
  const liveStyleLayer = styleLayerId
    ? (layers.find((l) => l.id === styleLayerId) ?? null)
    : null

  const visibleCount = layers.filter((l) => l.visible).length

  // ── Drag-and-drop ──────────────────────────────────────────────────────────
  const draggedIdRef = React.useRef<string | null>(null)
  const [dragOverId, setDragOverId] = React.useState<string | null>(null)
  const [dragOverGroupId, setDragOverGroupId] = React.useState<string | null>(null)

  const handleDragStart = React.useCallback((id: string) => {
    draggedIdRef.current = id
  }, [])

  const handleDragOver = React.useCallback((id: string) => {
    if (draggedIdRef.current && draggedIdRef.current !== id) {
      setDragOverId(id)
      setDragOverGroupId(null)
    }
  }, [])

  const handleGroupDragOver = React.useCallback((groupId: string) => {
    setDragOverGroupId(groupId)
    setDragOverId(null)
  }, [])

  const handleDrop = React.useCallback((targetId: string) => {
    const sourceId = draggedIdRef.current
    if (!sourceId || sourceId === targetId) return
    reorderLayer(sourceId, targetId)
    draggedIdRef.current = null
    setDragOverId(null)
    setDragOverGroupId(null)
  }, [reorderLayer])

  const handleDropOnGroup = React.useCallback((groupId: string) => {
    const sourceId = draggedIdRef.current
    if (!sourceId) return
    setLayerGroup(sourceId, groupId)
    draggedIdRef.current = null
    setDragOverId(null)
    setDragOverGroupId(null)
  }, [setLayerGroup])

  const handleDragEnd = React.useCallback(() => {
    draggedIdRef.current = null
    setDragOverId(null)
    setDragOverGroupId(null)
  }, [])

  // ── Partition layers: grouped buckets + ungrouped ──
  const { layersByGroup, ungrouped } = React.useMemo(() => {
    const map = new Map<string, SceneLayer[]>()
    for (const g of groups) map.set(g.id, [])
    const ungrouped: SceneLayer[] = []
    for (const layer of layers) {
      if (layer.group && map.has(layer.group)) {
        map.get(layer.group)!.push(layer)
      } else {
        ungrouped.push(layer)
      }
    }
    return { layersByGroup: map, ungrouped }
  }, [layers, groups])

  const handleAddGroup = React.useCallback((name: string) => {
    addLayerGroup(name)
    setAddingGroup(false)
  }, [addLayerGroup])

  const handleToggleCollapse = React.useCallback((id: string) => {
    const g = groups.find((g) => g.id === id)
    if (g) updateLayerGroup(id, { collapsed: !g.collapsed })
  }, [groups, updateLayerGroup])

  return (
    <TooltipProvider delayDuration={400}>
      <div className={cn("flex h-full flex-col relative", className)}>
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-semibold">Layers</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
              {visibleCount}/{layers.length}
            </Badge>
          </div>
          <div className="flex items-center gap-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setAddingGroup((v) => !v)}
                >
                  <FolderPlus className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Add layer group</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* ── Inline add-group form ── */}
        {addingGroup && (
          <AddGroupForm
            onAdd={handleAddGroup}
            onCancel={() => setAddingGroup(false)}
          />
        )}

        {/* ── Layer list ── */}
        <ScrollArea className="flex-1">
          {layers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 px-4 py-6 text-center">
              <Layers className="h-6 w-6 text-muted-foreground/30" />
              <p className="text-[11px] text-muted-foreground">
                No layers yet.
                <br />
                Import a file and use <span className="text-primary">"Add to map"</span>.
              </p>
            </div>
          ) : (
            <div className="py-1 space-y-0.5 px-1 overflow-x-hidden">
              {/* Group sections */}
              {groups.map((group) => (
                <GroupSection
                  key={group.id}
                  group={group}
                  layers={layersByGroup.get(group.id) ?? []}
                  allGroups={groups}
                  dragOverId={dragOverId}
                  isGroupDragOver={dragOverGroupId === group.id}
                  onToggleCollapse={handleToggleCollapse}
                  onRenameGroup={(id, name) => updateLayerGroup(id, { name })}
                  onDeleteGroup={removeLayerGroup}
                  onToggleVisibility={toggleLayerVisibility}
                  onDelete={removeLayer}
                  onMoveUp={moveLayerUp}
                  onMoveDown={moveLayerDown}
                  onFocus={focusLayer}
                  onOpenStyle={(layer) => setStyleLayerId(layer.id)}
                  onSetGroup={setLayerGroup}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onDragEnd={handleDragEnd}
                  onGroupDragOver={handleGroupDragOver}
                  onDropOnGroup={handleDropOnGroup}
                />
              ))}

              {/* Ungrouped layers */}
              {ungrouped.map((layer) => (
                <LayerRow
                  key={layer.id}
                  layer={layer}
                  groups={groups}
                  isDragOver={dragOverId === layer.id}
                  onToggleVisibility={toggleLayerVisibility}
                  onDelete={removeLayer}
                  onMoveUp={moveLayerUp}
                  onMoveDown={moveLayerDown}
                  onFocus={focusLayer}
                  onOpenStyle={(l) => setStyleLayerId(l.id)}
                  onSetGroup={setLayerGroup}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onDragEnd={handleDragEnd}
                />
              ))}
            </div>
          )}
        </ScrollArea>

        {/* ── Floating layer style panel (fixed / viewport-level) ── */}
        {liveStyleLayer && (
          <LayerStylePanel
            layer={liveStyleLayer}
            onClose={() => setStyleLayerId(null)}
          />
        )}
      </div>
    </TooltipProvider>
  )
}

