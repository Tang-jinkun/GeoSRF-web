"use client"

import * as React from "react"
import { FolderOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SKILL_FOLDERS, FOLDER_LABELS, languageFromPath } from "./types"
import { useTranslations } from "next-intl"

interface AddFileDialogProps {
  open: boolean
  /** If pre-set, the folder selector is pre-filled */
  defaultFolder: string | null
  onOpenChange: (open: boolean) => void
  onAdd: (path: string) => void
}

const FILE_TEMPLATES: { value: string; label: string }[] = [
  { value: "custom", label: "Custom name…" },
  { value: "skills.md", label: "skills.md" },
  { value: "scripts/runner.py", label: "scripts/runner.py" },
  { value: "scripts/utils.py", label: "scripts/utils.py" },
  { value: "references/README.md", label: "references/README.md" },
  { value: "assets/config.json", label: "assets/config.json" },
]

export function AddFileDialog({ open, defaultFolder, onOpenChange, onAdd }: AddFileDialogProps) {
  const t = useTranslations("SkillsWorkbench")
  const [folder, setFolder] = React.useState<string>(defaultFolder ?? "root")
  const [filename, setFilename] = React.useState("")

  React.useEffect(() => {
    setFolder(defaultFolder ?? "root")
    setFilename("")
  }, [open, defaultFolder])

  const fullPath =
    folder === "root" || !folder ? filename.trim() : `${folder}/${filename.trim()}`
  const lang = fullPath ? languageFromPath(fullPath) : "text"

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!filename.trim()) return
    onAdd(fullPath)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("addFile")}</DialogTitle>
          <DialogDescription>{t("addFileDesc")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 py-2">
          {/* Folder selector */}
          <div className="grid gap-1.5">
            <Label className="text-sm">{t("fileFolder")}</Label>
            <Select value={folder} onValueChange={setFolder}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="root">/ (root)</SelectItem>
                {SKILL_FOLDERS.map((f) => (
                  <SelectItem key={f} value={f}>{FOLDER_LABELS[f]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* File name */}
          <div className="grid gap-1.5">
            <Label className="text-sm">
              {t("fileName")} <span className="text-destructive">*</span>
            </Label>
            <Input
              autoFocus
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="e.g. runner.py"
              className="font-mono text-sm"
            />
            {fullPath && (
              <p className="text-[11px] text-muted-foreground font-mono">
                → {fullPath} <span className="text-primary">({lang})</span>
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={!filename.trim()}>
              {t("addFile")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
