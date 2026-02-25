"use client"

import * as React from "react"
import { Play, Copy, Check, Terminal, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CodeEditor } from "@/components/ui/code-editor"
import { cn } from "@/lib/utils"
import type { McpTool } from "./types"
import { useTranslations } from "next-intl"
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable"

interface EditorTestTabProps {
  tool: McpTool
  onTest: (input: string) => Promise<void>
  testRun: {
    status: "idle" | "running" | "success" | "error"
    output: string
    elapsed?: number
  }
}

export function EditorTestTab({ tool, onTest, testRun }: EditorTestTabProps) {
  const t = useTranslations("McpWorkbench")
  const [testInput, setTestInput] = React.useState('{\n  "input": "example"\n}')
  const [copied, setCopied] = React.useState(false)

  const handleCopyOutput = () => {
    navigator.clipboard.writeText(testRun.output)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex h-full flex-col">
       <ResizablePanelGroup direction="vertical">
        <ResizablePanel defaultSize={50} minSize={20}>
            <div className="flex h-full flex-col">
              <div className="flex h-8 shrink-0 items-center justify-between border-b border-border bg-muted/30 px-4">
                <span className="text-xs font-medium text-muted-foreground">
                  {t("testInput")}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 gap-1 px-2 text-xs"
                  onClick={() => onTest(testInput)}
                  disabled={testRun.status === "running"}
                >
                  <Play className="h-3 w-3" />
                  {t("runTest")}
                </Button>
              </div>
              <div className="flex-1 min-h-0 relative">
                 <div className="absolute inset-0">
                    <CodeEditor
                      value={testInput}
                      onChange={setTestInput}
                      language="json"
                      placeholder='{\n  "input": "example"\n}'
                      className="h-full w-full"
                    />
                 </div>
              </div>
            </div>
        </ResizablePanel>
        
        <ResizableHandle withHandle />

        {/* Output console */}
        <ResizablePanel defaultSize={50} minSize={20}>
            <div className="flex h-full flex-col bg-zinc-950">
              <div className="flex h-8 shrink-0 items-center justify-between border-b border-border bg-zinc-900 px-4 text-xs text-zinc-400">
                <div className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5" />
                  <span className="font-medium">{t("testOutput")}</span>
                  {testRun.status === "success" && testRun.elapsed && (
                    <span className="text-green-400 text-[10px]">
                      ✓ {testRun.elapsed}ms
                    </span>
                  )}
                  {testRun.status === "error" && (
                    <span className="text-red-400 text-[10px]">✗ error</span>
                  )}
                  {testRun.status === "running" && (
                    <span className="text-yellow-400 text-[10px] animate-pulse">
                      running…
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {testRun.output && (
                    <button
                      onClick={handleCopyOutput}
                      className="flex items-center gap-1 text-zinc-500 hover:text-zinc-200 transition-colors"
                    >
                      {copied ? (
                        <Check className="h-3 w-3 text-green-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>
              
              <div className="flex-1 min-h-0 overflow-auto p-3 font-mono text-xs text-zinc-300">
                  {testRun.status === "idle" && (
                    <span className="text-zinc-600">{t("consolePlaceholder")}</span>
                  )}
                  {testRun.status === "running" && (
                    <span className="animate-pulse text-yellow-400">
                      {t("consoleRunning")}
                    </span>
                  )}
                  {(testRun.status === "success" ||
                    testRun.status === "error") && (
                    <pre
                      className={cn(
                        "whitespace-pre-wrap break-words",
                        testRun.status === "error"
                          ? "text-red-400"
                          : "text-green-300",
                      )}
                    >
                      {testRun.output}
                    </pre>
                  )}
              </div>
            </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
