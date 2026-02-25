"use client"

import * as React from "react"
import { Plus, Search, LayoutGrid, List } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { SceneCard } from "./scene-card"
import type { Scene } from "./types"
import { MOCK_SCENES } from "./types"

export function SceneDashboard() {
  const t = useTranslations("SceneDashboard")
  const [scenes, setScenes] = React.useState<Scene[]>([])
  const [loading, setLoading] = React.useState(true)
  const [query, setQuery] = React.useState("")
  const [deleteId, setDeleteId] = React.useState<string | null>(null)

  // ── Load ────────────────────────────────────────────────────────────────────
  React.useEffect(() => {
    // TODO: replace with real API call (sceneService.listScenes())
    const timer = setTimeout(() => {
      setScenes(MOCK_SCENES)
      setLoading(false)
    }, 600)
    return () => clearTimeout(timer)
  }, [])

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleCreate = () => {
    const now = new Date().toISOString().slice(0, 10)
    const newScene: Scene = {
      id: crypto.randomUUID(),
      name: t("newSceneName"),
      description: t("newSceneDescription"),
      createdAt: now,
      updatedAt: now,
      layerCount: 0,
      tags: [],
    }
    setScenes((prev) => [newScene, ...prev])
    toast.success(t("createSuccess"))
  }

  const handleConfirmDelete = () => {
    if (!deleteId) return
    const id = deleteId
    setDeleteId(null)
    setScenes((prev) => prev.filter((s) => s.id !== id))
    toast.success(t("deleteSuccess"))
  }

  // ── Filter ──────────────────────────────────────────────────────────────────
  const filtered = scenes.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.description.toLowerCase().includes(query.toLowerCase()) ||
      (s.tags ?? []).some((tag) => tag.toLowerCase().includes(query.toLowerCase()))
  )

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button size="sm" onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-1" />
            {t("newScene")}
          </Button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-36 w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed h-64 text-muted-foreground gap-3">
          <LayoutGrid className="h-8 w-8 opacity-40" />
          <p className="text-sm">{query ? t("noResults") : t("empty")}</p>
          {!query && (
            <Button size="sm" variant="secondary" onClick={handleCreate}>
              <Plus className="h-4 w-4 mr-1" />
              {t("newScene")}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((scene) => (
            <SceneCard key={scene.id} scene={scene} onDelete={setDeleteId} />
          ))}
        </div>
      )}

      {/* Stats */}
      {!loading && scenes.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {t("showing")} {filtered.length} / {scenes.length} {t("scenes")}
        </p>
      )}

      {/* Delete confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("deleteDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleConfirmDelete}
            >
              {t("confirmDelete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
