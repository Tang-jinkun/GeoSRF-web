"use client"

import * as React from "react"
import { useRouter } from "@/i18n/navigation"
import { Map, Layers, Calendar, MoreVertical, Trash2, Edit2, ExternalLink } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Scene } from "./types"
import { useTranslations } from "next-intl"

interface SceneCardProps {
  scene: Scene
  onDelete?: (id: string) => void
}

// Deterministic gradient per scene id for the thumbnail
const GRADIENTS = [
  "from-blue-500/30 via-cyan-400/20 to-teal-500/30",
  "from-green-500/30 via-emerald-400/20 to-lime-500/30",
  "from-violet-500/30 via-purple-400/20 to-indigo-500/30",
  "from-orange-500/30 via-amber-400/20 to-yellow-500/30",
  "from-rose-500/30 via-pink-400/20 to-red-500/30",
  "from-sky-500/30 via-blue-400/20 to-indigo-500/30",
]

function getThumbnailGradient(id: string) {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) & 0xffff
  return GRADIENTS[hash % GRADIENTS.length]
}

export function SceneCard({ scene, onDelete }: SceneCardProps) {
  const router = useRouter()
  const t = useTranslations("SceneDashboard")
  const gradient = getThumbnailGradient(scene.id)

  const handleOpen = () => {
    router.push(`/scene/${scene.id}` as any)
  }

  return (
    <Card
      className="group relative flex flex-col overflow-hidden transition-all duration-200 hover:shadow-md hover:border-primary/40 cursor-pointer"
      onClick={handleOpen}
    >
      {/* Thumbnail */}
      <div className={`relative h-36 bg-gradient-to-br ${gradient} flex items-center justify-center overflow-hidden`}>
        {/* Fake map grid overlay */}
        <svg
          className="absolute inset-0 h-full w-full opacity-20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id={`grid-${scene.id}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#grid-${scene.id})`} />
        </svg>
        {/* Fake geographic shapes */}
        <svg className="absolute inset-0 h-full w-full opacity-30" viewBox="0 0 320 144">
          <polyline
            points="20,80 60,60 90,70 120,50 160,65 200,45 240,55 280,40 310,50"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="160" cy="72" r="8" fill="currentColor" opacity="0.5" />
          <circle cx="90" cy="70" r="4" fill="currentColor" opacity="0.4" />
          <circle cx="240" cy="55" r="5" fill="currentColor" opacity="0.4" />
        </svg>
        <Map className="relative h-10 w-10 text-foreground/40" />
        {/* Open button on hover */}
        <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleOpen}>
            <ExternalLink className="h-3.5 w-3.5 mr-1" />
            {t("openScene")}
          </Button>
        </div>
      </div>

      <CardContent className="flex flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm leading-tight line-clamp-1">{scene.name}</h3>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onClick={handleOpen}>
                <ExternalLink className="h-3.5 w-3.5 mr-2" />
                {t("openScene")}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Edit2 className="h-3.5 w-3.5 mr-2" />
                {t("rename")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => onDelete?.(scene.id)}
              >
                <Trash2 className="h-3.5 w-3.5 mr-2" />
                {t("delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {scene.description}
        </p>

        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Layers className="h-3 w-3" />
            <span>{scene.layerCount} {t("layers")}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>{scene.updatedAt}</span>
          </div>
        </div>

        {scene.tags && scene.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {scene.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs px-1.5 py-0">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
