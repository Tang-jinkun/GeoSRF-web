"use client"

import * as React from "react"
import { CodeEditor } from "@/components/ui/code-editor"
import { useTranslations } from "next-intl"

interface EditorSchemaTabProps {
  schema: string
  onSchemaChange: (value: string) => void
}

export function EditorSchemaTab({ schema, onSchemaChange }: EditorSchemaTabProps) {
  const t = useTranslations("McpWorkbench")

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border bg-muted/30 px-4 py-2">
        <p className="text-xs text-muted-foreground">
          {t("schemaDescription")}
        </p>
      </div>
      <div className="flex-1 min-h-0 relative">
        <div className="absolute inset-0">
            <CodeEditor
              value={schema}
              onChange={onSchemaChange}
              language="json"
              placeholder='{\n  "$schema": "...",\n  "type": "object"\n}'
              className="h-full w-full"
            />
        </div>
      </div>
    </div>
  )
}
