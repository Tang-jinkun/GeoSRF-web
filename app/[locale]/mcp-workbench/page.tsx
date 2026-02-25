"use client"

import * as React from "react"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { ToolListPanel } from "@/components/mcp/tool-list-panel"
import { ToolEditorPanel } from "@/components/mcp/tool-editor-panel"
import { ToolDashboard } from "@/components/mcp/tool-dashboard"
import { DeleteConfirmDialog } from "@/components/skill/delete-confirm-dialog"
import type { McpTool } from "@/components/mcp/types"
import { DEFAULT_CODE, DEFAULT_SCHEMA } from "@/components/mcp/types"
import { mcpService } from "@/app/api/mcpService"
import { useTranslations } from "next-intl"
import { toast } from "sonner"

export default function McpWorkbenchPage() {
  const t = useTranslations("McpWorkbench")

  const [tools, setTools] = React.useState<McpTool[]>([])
  const [loading, setLoading] = React.useState(true)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [deleteId, setDeleteId] = React.useState<string | null>(null)

  React.useEffect(() => {
    setLoading(true)
    mcpService
      .listTools()
      .then(setTools)
      .catch(() => setTools([]))
      .finally(() => setLoading(false))
  }, [])

  const isWorkbench = selectedId !== null
  const selectedTool = tools.find((tool) => tool.id === selectedId) ?? null
  const deleteTool = tools.find((tool) => tool.id === deleteId) ?? null

  const handleCreate = React.useCallback(async () => {
    const now = new Date().toISOString().slice(0, 10)
    const newTool: McpTool = {
      id: crypto.randomUUID(),
      name: "new_tool",
      description: "",
      language: "python",
      code: DEFAULT_CODE.python,
      schema: DEFAULT_SCHEMA,
      createdAt: now,
      updatedAt: now,
    }
    setTools((prev) => [newTool, ...prev])
    setSelectedId(newTool.id)
    await mcpService.saveTool(newTool).catch(console.error)
  }, [])

  const requestDelete = React.useCallback((id: string) => setDeleteId(id), [])

  const handleConfirmDelete = async () => {
    if (!deleteId) return
    const id = deleteId
    setDeleteId(null)
    setTools((prev) => prev.filter((tool) => tool.id !== id))
    if (selectedId === id) setSelectedId(null)
    await mcpService.deleteTool(id).catch(console.error)
  }

  const handleSave = React.useCallback(async (updated: McpTool) => {
    const now = new Date().toISOString().slice(0, 10)
    const withTs = { ...updated, updatedAt: now }
    setTools((prev) =>
      prev.map((tool) => (tool.id === withTs.id ? withTs : tool))
    )
    try {
      await mcpService.saveTool(withTs)
      toast.success(t("saveSuccess"))
    } catch {
      toast.error(t("saveFailed"))
    }
  }, [t])

  const handleTest = React.useCallback(
    async (_tool: McpTool, input: string): Promise<string> => {
      await new Promise((r) => setTimeout(r, 600))
      try {
        const parsed = JSON.parse(input)
        return JSON.stringify({ result: "ok", echo: parsed }, null, 2)
      } catch {
        throw new Error("Invalid JSON input -- please check your test payload.")
      }
    },
    [],
  )

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (!isWorkbench) {
    return (
      <>
        <ToolDashboard
          tools={tools}
          onCreate={handleCreate}
          onEdit={(tool) => setSelectedId(tool.id)}
          onDelete={requestDelete}
        />
        <DeleteConfirmDialog
          open={deleteId !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteId(null)
          }}
          title={t("deleteTool")}
          description={
            deleteTool
              ? `"${deleteTool.name}" will be permanently deleted.`
              : ""
          }
          cancelLabel={t("cancel")}
          confirmLabel={t("delete")}
          onConfirm={handleConfirmDelete}
        />
      </>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <ResizablePanelGroup
        direction="horizontal"
        className="h-full items-stretch"
      >
        <ResizablePanel
          defaultSize={20}
          minSize={15}
          maxSize={30}
          className="min-w-[250px] flex flex-col"
        >
          <div className="shrink-0 border-b border-border bg-muted/40 p-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2 text-muted-foreground"
              onClick={() => setSelectedId(null)}
            >
              <ArrowLeft className="h-4 w-4" />
              {t("backToDashboard")}
            </Button>
          </div>
          <ToolListPanel
            tools={tools}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onCreate={handleCreate}
            onDelete={requestDelete}
            className="flex-1 w-full border-r-0 border-t-0"
          />
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel defaultSize={80}>
          <ToolEditorPanel
            tool={selectedTool}
            onSave={handleSave}
            onTest={handleTest}
            className="h-full w-full"
          />
        </ResizablePanel>
      </ResizablePanelGroup>

      <DeleteConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null)
        }}
        title={t("deleteTool")}
        description={
          deleteTool
            ? `"${deleteTool.name}" will be permanently deleted.`
            : ""
        }
        cancelLabel={t("cancel")}
        confirmLabel={t("delete")}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
