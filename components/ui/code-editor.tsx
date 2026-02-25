"use client"

/**
 * CodeEditor — standalone, decoupled code editor component.
 *
 * Intentionally has zero domain knowledge (no MCP, skills, etc.).
 * Drop it anywhere a code/text editing surface is needed.
 *
 * Usage:
 *   <CodeEditor value={code} onChange={setCode} language="python" />
 */

import * as React from "react"
import { cn } from "@/lib/utils"

export interface CodeEditorProps {
  value: string
  onChange?: (value: string) => void
  /** Hint label only — no runtime syntax highlighting without an additional library. */
  language?: string
  readOnly?: boolean
  className?: string
  placeholder?: string
  /** Extra actions rendered in the top-right corner of the editor chrome. */
  toolbar?: React.ReactNode
}

export function CodeEditor({
  value,
  onChange,
  language = "python",
  readOnly = false,
  className,
  placeholder = "# Start coding here...",
  toolbar,
}: CodeEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const lineNumbersRef = React.useRef<HTMLDivElement>(null)

  const lineCount = Math.max((value || "").split("\n").length, 1)

  /** Keep line-numbers column scroll in sync with textarea. */
  const syncScroll = React.useCallback(() => {
    if (lineNumbersRef.current && textareaRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop
    }
  }, [])

  /** Intercept Tab key so it inserts 2 spaces instead of leaving the field. */
  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (readOnly) return
      if (e.key === "Tab") {
        e.preventDefault()
        const el = e.currentTarget
        const start = el.selectionStart
        const end = el.selectionEnd
        const indent = "  "
        const next = value.substring(0, start) + indent + value.substring(end)
        onChange?.(next)
        // Restore cursor after React re-render
        requestAnimationFrame(() => {
          if (textareaRef.current) {
            textareaRef.current.selectionStart = start + indent.length
            textareaRef.current.selectionEnd = start + indent.length
          }
        })
      }
    },
    [value, onChange, readOnly],
  )

  return (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-md border border-border",
        "bg-zinc-950 font-mono text-sm",
        className,
      )}
    >
      {/* ── Top chrome bar ── */}
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-900 px-3">
        <span className="text-xs text-zinc-500 select-none">
          {language.toLowerCase()}
        </span>
        {toolbar && <div className="flex items-center gap-1">{toolbar}</div>}
      </div>

      {/* ── Editor body ── */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Line numbers */}
        <div
          ref={lineNumbersRef}
          aria-hidden="true"
          className="shrink-0 select-none overflow-hidden bg-zinc-900 py-4 pr-3 pl-2 text-right text-xs text-zinc-600 leading-6"
          style={{ minWidth: "3.5rem" }}
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i + 1} className="tabular-nums leading-6">
              {i + 1}
            </div>
          ))}
        </div>

        {/* Editable area */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
          readOnly={readOnly}
          placeholder={placeholder}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          data-language={language}
          className={cn(
            "flex-1 resize-none bg-transparent py-4 pl-4 pr-6 leading-6",
            "text-zinc-100 placeholder:text-zinc-600 caret-primary",
            "overflow-auto whitespace-pre focus:outline-none",
            readOnly && "cursor-default opacity-75",
          )}
        />
      </div>
    </div>
  )
}
