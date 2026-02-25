"use client"

import * as React from "react"
import { Plus, Search, Settings, Edit, Zap, Trash2 } from "lucide-react"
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
import type { McpTool } from "./types"
import { useTranslations } from "next-intl"

interface ToolDashboardProps {
  tools: McpTool[]
  onCreate: () => void
  onEdit: (tool: McpTool) => void
  onDelete: (id: string) => void
}

export function ToolDashboard({
  tools,
  onCreate,
  onEdit,
  onDelete,
}: ToolDashboardProps) {
  const t = useTranslations("McpWorkbench")
  const [query, setQuery] = React.useState("")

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
    <div className="flex h-full flex-col overflow-y-auto bg-slate-50/50 p-8 dark:bg-transparent">
      {/* Header section */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("dashboardTitle")}
          </h1>
          <p className="text-muted-foreground">
            {t("dashboardDescription")}
          </p>
        </div>
        <div className="flex items-center gap-2">
            <div className="relative w-64">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                placeholder={t("searchPlaceholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 bg-background"
                />
            </div>
            <Button onClick={onCreate}>
                <Plus className="mr-2 h-4 w-4" />
                {t("newTool")}
            </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((tool) => (
          <Card key={tool.id} className="flex flex-col shadow-sm transition-all hover:shadow-md">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Zap className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-base font-semibold">
                      {tool.name}
                    </CardTitle>
                </div>
                {/* <Badge variant="outline" className="font-mono text-[10px] uppercase">
                  {tool.language}
                </Badge> */}
              </div>
              <CardDescription className="line-clamp-2 min-h-[2.5rem] pt-2">
                {tool.description || t("noDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
               <div className="flex gap-2">
                  <Badge variant="secondary" className="text-xs">
                     {tool.language}
                  </Badge>
                  {/* Add more tags/badges here if data available */}
               </div>
            </CardContent>
            <CardFooter className="grid grid-cols-2 gap-2 border-t bg-muted/20 p-3">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center gap-2"
                onClick={() => onEdit(tool)}
              >
                <Edit className="h-4 w-4" />
                {t("edit")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center gap-2 text-muted-foreground hover:text-destructive"
                onClick={() => onDelete(tool.id)}
              >
                  {/* <Trash2 className="h-4 w-4" /> */}
                  {/* Using text for delete to make it harder to click accidentally? Or stick to icon? 
                      The screenshot shows "Test" button usually. Let's keep it consistent with screenshot logic, 
                      maybe the user wants "Test" here. For now "Edit" opens full workbench.
                      Let's stick to Edit and maybe Delete or Test. 
                      Screenshot has "Edit" and "Test". 
                  */}
                  {/* <FlaskConical className="h-4 w-4" /> */}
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
