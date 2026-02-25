"use client"

import * as React from "react"
import { Plus, Search, BookOpen, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { SkillPackage } from "./types"
import { SKILL_FOLDERS } from "./types"
import { useTranslations } from "next-intl"

interface SkillDashboardProps {
  packages: SkillPackage[]
  onCreate: () => void
  onEdit: (pkg: SkillPackage) => void
  onDelete: (id: string) => void
}

export function SkillDashboard({ packages, onCreate, onEdit, onDelete }: SkillDashboardProps) {
  const t = useTranslations("SkillsWorkbench")
  const [query, setQuery] = React.useState("")

  const filtered = React.useMemo(
    () =>
      packages.filter(
        (pkg) =>
          pkg.name.toLowerCase().includes(query.toLowerCase()) ||
          pkg.description.toLowerCase().includes(query.toLowerCase()),
      ),
    [packages, query],
  )

  // Count files per canonical folder for each package
  const folderCounts = (pkg: SkillPackage) =>
    SKILL_FOLDERS.map((folder) => ({
      folder,
      count: pkg.files.filter((f) => f.path.startsWith(folder + "/")).length,
    })).filter((x) => x.count > 0)

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-slate-50/50 p-8 dark:bg-transparent">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h1>
          <p className="text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("searchPlaceholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bg-background pl-9"
            />
          </div>
          <Button onClick={onCreate}>
            <Plus className="mr-2 h-4 w-4" />
            {t("newSkill")}
          </Button>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <BookOpen className="h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-foreground">{query ? t("noResults") : t("noSkills")}</p>
          {!query && (
            <Button variant="outline" onClick={onCreate}>
              <Plus className="mr-2 h-4 w-4" />
              {t("createFirst")}
            </Button>
          )}
        </div>
      )}

      {/* Card grid */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((pkg) => (
          <Card
            key={pkg.id}
            className="flex flex-col shadow-sm transition-all hover:shadow-md"
          >
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <CardTitle className="truncate text-base font-semibold">{pkg.name}</CardTitle>
                </div>
              </div>
              <CardDescription className="line-clamp-2 min-h-[2.5rem] pt-2">
                {pkg.description || t("noDescription")}
              </CardDescription>
            </CardHeader>

            <CardContent className="flex-1 space-y-3">
              {/* File count */}
              <p className="text-xs text-muted-foreground">
                {pkg.files.length} {t("fileCount")} · {t("updated")} {pkg.updatedAt}
              </p>
              {/* Folder badges */}
              <div className="flex flex-wrap gap-1.5">
                {folderCounts(pkg).map(({ folder, count }) => (
                  <Badge key={folder} variant="secondary" className="font-mono text-[10px]">
                    {folder}/ <span className="ml-1 text-muted-foreground">{count}</span>
                  </Badge>
                ))}
                {pkg.files.filter((f) => !f.path.includes("/")).length > 0 && (
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    skills.md
                  </Badge>
                )}
              </div>
            </CardContent>

            <CardFooter className="grid grid-cols-2 gap-2 border-t bg-muted/20 p-3">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center gap-2"
                onClick={() => onEdit(pkg)}
              >
                <Edit className="h-4 w-4" />
                {t("edit")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center gap-2 text-muted-foreground hover:text-destructive"
                onClick={() => onDelete(pkg.id)}
              >
                <Trash2 className="h-4 w-4" />
                {t("delete")}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
