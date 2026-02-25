"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { CodeEditor } from "@/components/ui/code-editor"
import type { McpTool, McpToolLanguage } from "./types"
import { useTranslations } from "next-intl"

interface EditorCodeTabProps {
  code: string
  description: string
  language: McpToolLanguage
  onCodeChange: (value: string) => void
  onDescriptionChange: (value: string) => void
}

export function EditorCodeTab({
  code,
  description,
  language,
  onCodeChange,
  onDescriptionChange,
}: EditorCodeTabProps) {
  const t = useTranslations("McpWorkbench")

  return (
    <div className="flex h-full flex-col">
      {/* Description input */}
      <div className="shrink-0 border-b border-border px-4 py-2">
        <Input
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder={t("descriptionPlaceholder")}
          className="h-7 border-0 bg-transparent px-0 text-xs text-muted-foreground placeholder:text-muted-foreground/50 focus-visible:ring-0"
        />
      </div>

      {/* Code editor — fills remaining height */}
      <div className="flex-1 min-h-0 relative">
         <div className="absolute inset-0">
            <CodeEditor
              value={code}
              onChange={onCodeChange}
              language={language}
              placeholder={`# Write your ${language} handler here`}
              className="h-full w-full"
            />
         </div>
      </div>
    </div>
  )
}
