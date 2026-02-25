"use client"

import * as React from "react"
import {
  FileText,
  FolderOpen,
  Folder,
  Plus,
  Trash2,
  ChevronRight,
  ChevronDown,
  FileCode,
  FileJson,
  File,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SkillFile, SkillPackage } from "./types"
import { SKILL_FOLDERS, FOLDER_LABELS, languageFromPath } from "./types"
import { useTranslations } from "next-intl"

interface SkillFileTreeProps {
  pkg: SkillPackage
  selectedFileId: string | null
  onSelectFile: (file: SkillFile) => void
  onAddFile: (folder: string | null) => void
  onDeleteFile: (fileId: string) => void
  className?: string
}

function fileIcon(language: SkillFile["language"]) {
  switch (language) {
    case "markdown":
      return <FileText className="h-3.5 w-3.5 shrink-0 text-blue-400" />
    case "python":
      return <FileCode className="h-3.5 w-3.5 shrink-0 text-yellow-400" />
    case "javascript":
    case "typescript":
      return <FileCode className="h-3.5 w-3.5 shrink-0 text-sky-400" />
    case "shell":
      return <FileCode className="h-3.5 w-3.5 shrink-0 text-green-400" />
    case "json":
      return <FileJson className="h-3.5 w-3.5 shrink-0 text-orange-400" />
    default:
      return <File className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
  }
}

function fileName(path: string) {
  return path.split("/").pop() ?? path
}

function fileFolder(path: string): string | null {
  const parts = path.split("/")
  return parts.length > 1 ? parts[0] : null
}

export function SkillFileTree({
  pkg,
  selectedFileId,
  onSelectFile,
  onAddFile,
  onDeleteFile,
  className,
}: SkillFileTreeProps) {
  const t = useTranslations("SkillsWorkbench")
  const [openFolders, setOpenFolders] = React.useState<Set<string>>(
    new Set(SKILL_FOLDERS),
  )

  const toggleFolder = (name: string) =>
    setOpenFolders((prev) => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })

  // Root-level files (no folder prefix)
  const rootFiles = pkg.files.filter((f) => fileFolder(f.path) === null)

  return (
    <div
      className={cn(
        "flex h-full flex-col border-r border-border bg-card overflow-hidden",
        className,
      )}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-card-foreground">{pkg.name}</p>
          <p className="text-[10px] text-muted-foreground">{pkg.files.length} {t("fileCount")}</p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="h-6 w-6 shrink-0 p-0"
          title={t("addFile")}
          onClick={() => onAddFile(null)}
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Tree */}
      <div className="flex-1 min-h-0 overflow-y-auto py-1.5">
        {/* Root files */}
        {rootFiles.map((file) => (
          <FileRow
            key={file.id}
            file={file}
            isSelected={file.id === selectedFileId}
            indent={0}
            onSelect={() => onSelectFile(file)}
            onDelete={() => onDeleteFile(file.id)}
          />
        ))}

        {/* Canonical folders */}
        {SKILL_FOLDERS.map((folder) => {
          const folderFiles = pkg.files.filter(
            (f) => fileFolder(f.path) === folder,
          )
          const isOpen = openFolders.has(folder)
          return (
            <div key={folder}>
              {/* Folder row */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => toggleFolder(folder)}
                onKeyDown={(e) => e.key === "Enter" && toggleFolder(folder)}
                className="group flex cursor-pointer items-center gap-1.5 px-3 py-1 hover:bg-muted"
              >
                {isOpen ? (
                  <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                )}
                {isOpen ? (
                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                ) : (
                  <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                )}
                <span className="flex-1 text-xs font-medium text-foreground">
                  {FOLDER_LABELS[folder]}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); onAddFile(folder) }}
                  className="hidden h-4 w-4 items-center justify-center rounded text-muted-foreground hover:text-foreground group-hover:flex"
                  title={t("addFileToFolder")}
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              {/* Folder contents */}
              {isOpen &&
                folderFiles.map((file) => (
                  <FileRow
                    key={file.id}
                    file={file}
                    isSelected={file.id === selectedFileId}
                    indent={1}
                    onSelect={() => onSelectFile(file)}
                    onDelete={() => onDeleteFile(file.id)}
                  />
                ))}

              {isOpen && folderFiles.length === 0 && (
                <p className="py-1 pl-10 text-[11px] text-muted-foreground/60 italic">
                  {t("emptyFolder")}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── File row sub-component ────────────────────────────────────────────────────

interface FileRowProps {
  file: SkillFile
  isSelected: boolean
  indent: number
  onSelect: () => void
  onDelete: () => void
}

function FileRow({ file, isSelected, indent, onSelect, onDelete }: FileRowProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      style={{ paddingLeft: `${indent * 12 + 12}px` }}
      className={cn(
        "group flex cursor-pointer items-center gap-1.5 pr-2 py-1 hover:bg-muted",
        isSelected && "bg-primary/10 text-primary",
      )}
    >
      {fileIcon(file.language)}
      <span
        className={cn(
          "flex-1 truncate text-xs",
          isSelected ? "font-medium text-primary" : "text-foreground",
        )}
      >
        {fileName(file.path)}
      </span>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete() }}
        className="hidden h-4 w-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-destructive group-hover:flex"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  )
}
