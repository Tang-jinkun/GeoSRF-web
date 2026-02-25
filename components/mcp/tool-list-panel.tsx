"use client"

import * as React from "react"
import { Plus, Search, Trash2, Code2, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { McpTool, McpToolLanguage } from "./types"
import { useTranslations } from "next-intl"

interface ToolListPanelProps {
  tools: McpTool[]
  selectedId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  onDelete: (id: string) => void
  className?: string
}

const LANGUAGE_COLORS: Record<McpToolLanguage, string> = {
  python: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  javascript: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
  typescript: "bg-sky-500/15 text-sky-400 border-sky-500/20",
  shell: "bg-green-500/15 text-green-400 border-green-500/20",
}

export function ToolListPanel({
  tools,
  selectedId,
  onSelect,
  onCreate,
  onDelete,
  className,
}: ToolListPanelProps) {
  const t = useTranslations("McpWorkbench")
  const [query, setQuery] = React.useState("")
  const [hoveredId, setHoveredId] = React.useState<string | null>(null)

  const filtered = React.useMemo(
    () =>
      tools.filter(
        (tool) =>
          tool.name.toLowerCase().includes(query.toLowerCase()) ||
          tool.description.toLowerCase().includes(query.toLowerCase()),
      ),
    [tools, query],
  )

  return (
    <div
      className={cn(
        "flex h-full flex-col border-r border-border bg-card",
        className,
      )}
    >
      {/* Panel header */}
      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-card-foreground">
            {t("panelTools")}
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1.5 px-2 text-xs"
            onClick={onCreate}
          >
            <Plus className="h-3.5 w-3.5" />
            {t("newTool")}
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

      {/* Tool list */}
      <div className="flex-1 min-h-0 overflow-y-auto py-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <Code2 className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">
              {query ? t("noResults") : t("noTools")}
            </p>
            {!query && (
              <Button
                size="sm"
                variant="outline"
                className="mt-1 text-xs"
                onClick={onCreate}
              >
                <Plus className="mr-1.5 h-3 w-3" />
                {t("createFirst")}
              </Button>
            )}
          </div>
        ) : (
          filtered.map((tool) => {
            const isSelected = tool.id === selectedId
            const isHovered = tool.id === hoveredId
            return (
              <div
                key={tool.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(tool.id)}
                onMouseEnter={() => setHoveredId(tool.id)}
                onMouseLeave={() => setHoveredId(null)}
                onKeyDown={(e) => e.key === "Enter" && onSelect(tool.id)}
                className={cn(
                  "group relative mx-2 flex cursor-pointer items-start gap-2.5 rounded-md px-3 py-2.5 text-sm transition-colors",
                  isSelected
                    ? "bg-primary/10 text-primary"
                    : "text-card-foreground hover:bg-muted",
                )}
              >
                {/* Active indicator */}
                {isSelected && (
                  <span className="absolute inset-y-0 left-0 w-0.5 rounded-r-full bg-primary" />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="truncate text-xs font-medium leading-5">
                      {tool.name}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground leading-4">
                    {tool.description || t("noDescription")}
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded border px-1.5 py-0 text-[10px] font-medium leading-4",
                        LANGUAGE_COLORS[tool.language],
                      )}
                    >
                      {tool.language}
                    </span>
                    <span className="text-[10px] text-muted-foreground/60">
                      {tool.updatedAt}
                    </span>
                  </div>
                </div>

                {/* Delete button — visible on hover */}
                <button
                  aria-label={t("deleteTool")}
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete(tool.id)
                  }}
                  className={cn(
                    "shrink-0 rounded p-1 transition-opacity",
                    "text-muted-foreground hover:text-destructive hover:bg-destructive/10",
                    isHovered || isSelected ? "opacity-100" : "opacity-0",
                  )}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )
          })
        )}
      </div>

      {/* Footer stats */}
      <div className="shrink-0 border-t border-border px-4 py-2">
        <p className="text-[10px] text-muted-foreground">
          {t("toolCount", { count: tools.length })}
        </p>
      </div>
    </div>
  )
}
