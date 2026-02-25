"use client"

import * as React from "react"
import {
  Save,
  Play,
  Code2,
  FlaskConical,
  FileJson,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { McpTool, McpToolLanguage } from "./types"
import { LANGUAGE_OPTIONS } from "./types"
import { useTranslations } from "next-intl"
import { EditorCodeTab } from "./editor-code-tab"
import { EditorTestTab } from "./editor-test-tab"
import { EditorSchemaTab } from "./editor-schema-tab"

interface ToolEditorPanelProps {
  tool: McpTool | null
  onSave: (tool: McpTool) => void
  onTest: (tool: McpTool, input: string) => Promise<string>
  className?: string
}

interface TestRun {
  status: "idle" | "running" | "success" | "error"
  output: string
  elapsed?: number
}

export function ToolEditorPanel({
  tool: initialTool,
  onSave,
  onTest,
  className,
}: ToolEditorPanelProps) {
  const t = useTranslations("McpWorkbench")

  // Local edit state — mirrors the incoming tool but tracks unsaved changes
  const [draft, setDraft] = React.useState<McpTool | null>(initialTool)
  const [dirty, setDirty] = React.useState(false)
  const [testRun, setTestRun] = React.useState<TestRun>({ status: "idle", output: "" })

  // Sync when a different tool is selected from outside
  React.useEffect(() => {
    setDraft(initialTool)
    setDirty(false)
    setTestRun({ status: "idle", output: "" })
  }, [initialTool?.id])

  const update = React.useCallback(
    <K extends keyof McpTool>(key: K, val: McpTool[K]) => {
      setDraft((prev) => (prev ? { ...prev, [key]: val } : prev))
      setDirty(true)
    },
    [],
  )

  const handleSave = () => {
    if (!draft) return
    onSave(draft)
    setDirty(false)
  }

  const handleTest = async (input: string) => {
    if (!draft) return
    setTestRun({ status: "running", output: "" })
    try {
      const result = await onTest(draft, input)
      setTestRun({ status: "success", output: result, elapsed: 134 })
    } catch (err) {
      setTestRun({
        status: "error",
        output: err instanceof Error ? err.message : String(err),
      })
    }
  }

  // ── Empty state ──────────────────────────────────────────────────────────

  if (!draft) {
    return (
      <div
        className={cn(
          "flex h-full flex-col items-center justify-center gap-4 bg-background",
          className,
        )}
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
          <Code2 className="h-8 w-8 text-muted-foreground/50" />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-foreground">
            {t("editorEmptyTitle")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("editorEmptyDesc")}
          </p>
        </div>
      </div>
    )
  }

  // ── Editor ───────────────────────────────────────────────────────────────
  return (
    <div
      className={cn("flex h-full flex-col overflow-hidden bg-background", className)}
    >
      {/* ── Toolbar ── */}
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
        {/* Tool name */}
        <Input
          value={draft.name}
          onChange={(e) => update("name", e.target.value)}
          placeholder={t("toolNamePlaceholder")}
          className="h-8 max-w-[220px] text-sm font-medium"
        />

        {/* Language selector */}
        <Select
          value={draft.language}
          onValueChange={(v) => update("language", v as McpToolLanguage)}
        >
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Dirty indicator */}
        {dirty && (
          <Badge variant="secondary" className="text-xs font-normal">
            {t("unsaved")}
          </Badge>
        )}

        <div className="ml-auto flex items-center gap-2">
          {/* Save */}
          <Button
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleSave}
            disabled={!dirty}
          >
            <Save className="h-3.5 w-3.5" />
            {t("save")}
          </Button>
        </div>
      </div>

      {/* ── Tab area ── */}
      <Tabs defaultValue="code" className="flex flex-1 min-h-0 flex-col">
        <div className="shrink-0 border-b border-border px-4">
          <TabsList className="h-10 bg-transparent p-0 gap-0 rounded-none">
            <TabsTrigger
              value="code"
              className="h-10 gap-1.5 rounded-none border-b-2 border-transparent px-4 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Code2 className="h-3.5 w-3.5" />
              {t("tabCode")}
            </TabsTrigger>
            <TabsTrigger
              value="test"
              className="h-10 gap-1.5 rounded-none border-b-2 border-transparent px-4 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {t("tabTest")}
            </TabsTrigger>
            <TabsTrigger
              value="schema"
              className="h-10 gap-1.5 rounded-none border-b-2 border-transparent px-4 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <FileJson className="h-3.5 w-3.5" />
              {t("tabSchema")}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ── Tab Content Container ── */}
        <div className="flex-1 relative min-h-0">
            {/* ── Code tab ── */}
            <TabsContent value="code" className="absolute inset-0 flex flex-col p-0 data-[state=inactive]:hidden">
                <EditorCodeTab
                    code={draft.code}
                    description={draft.description}
                    language={draft.language}
                    onCodeChange={(v) => update("code", v)}
                    onDescriptionChange={(v) => update("description", v)}
                />
            </TabsContent>

            {/* ── Test tab ── */}
            <TabsContent value="test" className="absolute inset-0 flex flex-col p-0 data-[state=inactive]:hidden">
                <EditorTestTab
                tool={draft}
                testRun={testRun}
                onTest={handleTest}
                />
            </TabsContent>

            {/* ── Schema tab ── */}
            <TabsContent value="schema" className="absolute inset-0 flex flex-col p-0 data-[state=inactive]:hidden">
                <EditorSchemaTab
                    schema={draft.schema}
                    onSchemaChange={(v) => update("schema", v)}
                />
            </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
