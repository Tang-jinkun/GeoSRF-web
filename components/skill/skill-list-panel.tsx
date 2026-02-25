"use client"

import * as React from "react"
import { Plus, Search, Trash2, FolderOpen, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { SkillPackage } from "./types"
import { useTranslations } from "next-intl"

interface SkillPackageListProps {
  packages: SkillPackage[]
  selectedId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  onDelete: (id: string) => void
  className?: string
}

export function SkillPackageList({
  packages,
  selectedId,
  onSelect,
  onCreate,
  onDelete,
  className,
}: SkillPackageListProps) {
  const t = useTranslations("SkillsWorkbench")
  const [query, setQuery] = React.useState("")

  const filtered = React.useMemo(
    () =>
      packages.filter(
        (p) =>
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          p.description.toLowerCase().includes(query.toLowerCase()),
      ),
    [packages, query],
  )

  return (
    <div className={cn("flex h-full flex-col border-r border-border bg-card", className)}>
      {/* Header */}
      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-card-foreground">{t("panelSkills")}</span>
          <Button size="sm" variant="ghost" className="h-7 gap-1.5 px-2 text-xs" onClick={onCreate}>
            <Plus className="h-3.5 w-3.5" />
            {t("newSkill")}
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 min-h-0 overflow-y-auto py-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center px-4">
            <FolderOpen className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">
              {query ? t("noResults") : t("noSkills")}
            </p>
            {!query && (
              <Button size="sm" variant="outline" className="mt-1 text-xs" onClick={onCreate}>
                <Plus className="mr-1.5 h-3 w-3" />
                {t("createFirst")}
              </Button>
            )}
          </div>
        ) : (
          filtered.map((pkg) => {
            const isSelected = pkg.id === selectedId
            return (
              <div
                key={pkg.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(pkg.id)}
                onKeyDown={(e) => e.key === "Enter" && onSelect(pkg.id)}
                className={cn(
                  "group relative mx-2 flex cursor-pointer items-start gap-2.5 rounded-md px-3 py-2.5 transition-colors",
                  isSelected ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted",
                )}
              >
                <FolderOpen
                  className={cn(
                    "mt-0.5 h-4 w-4 shrink-0",
                    isSelected ? "text-primary" : "text-muted-foreground",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-medium">{pkg.name}</span>
                    <ChevronRight
                      className={cn(
                        "h-3 w-3 shrink-0 text-muted-foreground transition-opacity",
                        isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                      )}
                    />
                  </div>
                  {pkg.description && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                      {pkg.description}
                    </p>
                  )}
                  <p className="mt-1 text-[10px] text-muted-foreground/60">
                    {pkg.files.length} {t("fileCount")} · {pkg.updatedAt}
                  </p>
                </div>
                {/* Delete on hover */}
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(pkg.id) }}
                  title={t("deleteSkill")}
                  className="absolute right-2 top-2 hidden rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive group-hover:flex"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

