"use client"

import * as React from "react"
import { Save, FileText, Pencil, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { CodeEditor } from "@/components/ui/code-editor"
import { cn } from "@/lib/utils"
import type { SkillFile } from "./types"
import { languageFromPath } from "./types"
import { useTranslations } from "next-intl"

interface SkillFileEditorProps {
  file: SkillFile | null
  onSave: (file: SkillFile) => void
  className?: string
}

export function SkillFileEditor({ file: initialFile, onSave, className }: SkillFileEditorProps) {
  const t = useTranslations("SkillsWorkbench")

  const [content, setContent] = React.useState(initialFile?.content ?? "")
  const [dirty, setDirty] = React.useState(false)
  // Inline file-rename state
  const [renamingPath, setRenamingPath] = React.useState<string | null>(null)
  const [renameValue, setRenameValue] = React.useState("")

  // Sync when a different file is selected
  React.useEffect(() => {
    setContent(initialFile?.content ?? "")
    setDirty(false)
    setRenamingPath(null)
  }, [initialFile?.id])

  const handleContentChange = (val: string) => {
    setContent(val)
    setDirty(true)
  }

  const handleSave = () => {
    if (!initialFile) return
    onSave({ ...initialFile, content })
    setDirty(false)
  }

  // Keyboard shortcut: Ctrl+S / Cmd+S
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [initialFile, content])

  const commitRename = () => {
    if (!initialFile || !renameValue.trim()) {
      setRenamingPath(null)
      return
    }
    const folder = initialFile.path.includes("/")
      ? initialFile.path.split("/").slice(0, -1).join("/") + "/"
      : ""
    const newPath = folder + renameValue.trim()
    onSave({
      ...initialFile,
      content,
      path: newPath,
      language: languageFromPath(newPath),
    })
    setRenamingPath(null)
    setDirty(false)
  }

  // ── Empty state ─────────────────────────────────────────────────────────────
  if (!initialFile) {
    return (
      <div
        className={cn(
          "flex h-full flex-col items-center justify-center gap-4 bg-background",
          className,
        )}
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
          <FileText className="h-8 w-8 text-muted-foreground/50" />
        </div>
        <p className="text-sm text-muted-foreground">{t("selectFileHint")}</p>
      </div>
    )
  }

  const fileName = initialFile.path.split("/").pop() ?? initialFile.path
  const isMarkdown = initialFile.language === "markdown"

  return (
    <div className={cn("flex h-full flex-col overflow-hidden bg-background", className)}>
      {/* Toolbar */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border bg-card px-4 py-2">
        {/* File path / rename */}
        {renamingPath ? (
          <div className="flex flex-1 items-center gap-1">
            <Input
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename()
                if (e.key === "Escape") setRenamingPath(null)
              }}
              className="h-7 max-w-xs text-xs font-mono"
            />
            <button onClick={commitRename} className="rounded p-1 text-green-500 hover:bg-muted">
              <Check className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setRenamingPath(null)} className="rounded p-1 text-muted-foreground hover:bg-muted">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex flex-1 items-center gap-2 min-w-0">
            <span className="truncate font-mono text-sm text-card-foreground">
              {initialFile.path}
            </span>
            <button
              onClick={() => { setRenamingPath(initialFile.path); setRenameValue(fileName) }}
              className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              title={t("renameFile")}
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Badge variant="outline" className="font-mono text-[10px]">
            {initialFile.language}
          </Badge>
          {dirty && (
            <Badge variant="secondary" className="h-5 text-[10px]">
              {t("unsaved")}
            </Badge>
          )}
          <Button size="sm" onClick={handleSave} className="h-7 gap-1 px-3 text-xs">
            <Save className="h-3.5 w-3.5" />
            {t("save")}
          </Button>
        </div>
      </div>

      {/* Editor body */}
      <div className="flex-1 min-h-0 relative">
        {isMarkdown ? (
          // Markdown: plain textarea for clean prose editing
          <Textarea
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            className="absolute inset-0 h-full w-full resize-none rounded-none border-0 bg-background p-4 font-mono text-sm leading-relaxed focus-visible:ring-0"
            placeholder={t("fileContentPlaceholder")}
          />
        ) : (
          // Code files: use the shared CodeEditor
          <div className="absolute inset-0">
            <CodeEditor
              value={content}
              onChange={handleContentChange}
              language={initialFile.language}
              placeholder={`# ${initialFile.path}`}
              className="h-full w-full"
            />
          </div>
        )}
      </div>
    </div>
  )
}
