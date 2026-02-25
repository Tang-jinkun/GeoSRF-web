"use client"

import * as React from "react"
import {
  Bot,
  Brain,
  User,
  Send,
  Paperclip,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Loader2,
  XCircle,
  MinusCircle,
  RotateCcw,
  Sparkles,
  ListChecks,
  StopCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { ChatMessage, PlanTask, GeoAgent, PlanTaskStatus } from "./types"
import { MOCK_AGENTS } from "./types"
import { SceneContext } from "./scene-context"

// ─── Plan task status icons ────────────────────────────────────────────────────
function TaskStatusIcon({ status }: { status: PlanTaskStatus }) {
  switch (status) {
    case "done":
      return <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
    case "running":
      return <Loader2 className="h-3.5 w-3.5 text-primary shrink-0 animate-spin" />
    case "failed":
      return <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />
    case "skipped":
      return <MinusCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
    default:
      return <Circle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
  }
}

// ─── Thinking chain block ──────────────────────────────────────────────────────
function ThinkingBlock({
  content,
  isStreaming,
}: {
  content: string
  isStreaming?: boolean
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <div className="rounded-md border border-border/50 bg-muted/20 text-xs overflow-hidden">
      <button
        className="flex w-full items-center gap-1.5 px-3 py-2 text-left text-muted-foreground hover:text-foreground transition-colors"
        onClick={() => setOpen((o) => !o)}
      >
        <Brain className="h-3.5 w-3.5 shrink-0 text-violet-500" />
        <span className="flex-1 font-medium">
          {isStreaming ? "Thinking…" : "Reasoning"}
        </span>
        {isStreaming && (
          <span className="flex gap-0.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="inline-block h-1 w-1 rounded-full bg-violet-400 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        )}
        {open ? (
          <ChevronDown className="h-3 w-3 shrink-0" />
        ) : (
          <ChevronRight className="h-3 w-3 shrink-0" />
        )}
      </button>
      {open && (
        <div className="border-t border-border/40 px-3 py-2 text-muted-foreground leading-relaxed whitespace-pre-wrap">
          {content}
        </div>
      )}
    </div>
  )
}

// ─── Planning tasks block ──────────────────────────────────────────────────────
function PlanningBlock({ tasks }: { tasks: PlanTask[] }) {
  const done = tasks.filter((t) => t.status === "done").length
  const total = tasks.length
  const progress = total > 0 ? (done / total) * 100 : 0

  return (
    <div className="rounded-md border border-border/50 bg-muted/20 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/40">
        <ListChecks className="h-3.5 w-3.5 text-primary shrink-0" />
        <span className="text-xs font-medium flex-1">Plan</span>
        <span className="text-[10px] text-muted-foreground">
          {done}/{total}
        </span>
      </div>
      {/* Progress bar */}
      <div className="h-0.5 bg-muted/50">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="py-1.5 px-3 space-y-1.5">
        {tasks.map((task) => (
          <div key={task.id} className="flex items-start gap-2">
            <TaskStatusIcon status={task.status} />
            <span
              className={cn(
                "text-xs leading-5",
                task.status === "done" && "text-muted-foreground line-through",
                task.status === "running" && "text-foreground font-medium",
                task.status === "failed" && "text-destructive",
                task.status === "pending" && "text-muted-foreground"
              )}
            >
              {task.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Single message bubble ─────────────────────────────────────────────────────
function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === "user"

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-3 py-2 text-primary-foreground text-sm leading-relaxed shadow-sm">
          {msg.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-2 items-start">
      <div className="shrink-0 h-6 w-6 rounded-full bg-gradient-to-br from-primary/80 to-violet-600 flex items-center justify-center mt-0.5">
        <Bot className="h-3.5 w-3.5 text-white" />
      </div>
      <div className="flex-1 space-y-2 min-w-0">
        {/* Thinking chain */}
        {msg.thinking && (
          <ThinkingBlock content={msg.thinking} isStreaming={msg.isStreaming} />
        )}

        {/* Planning tasks */}
        {msg.tasks && msg.tasks.length > 0 && (
          <PlanningBlock tasks={msg.tasks} />
        )}

        {/* Final response */}
        {msg.content && (
          <div
            className={cn(
              "rounded-2xl rounded-tl-sm bg-muted/60 border border-border/40 px-3 py-2 text-sm leading-relaxed shadow-sm",
              msg.isStreaming && "animate-pulse"
            )}
          >
            {msg.content}
            {msg.isStreaming && (
              <span className="inline-block w-0.5 h-4 bg-foreground/60 ml-0.5 animate-pulse align-middle" />
            )}
          </div>
        )}

        {/* Actions */}
        {!msg.isStreaming && msg.content && (
          <div className="flex items-center gap-1 opacity-0 hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="icon" className="h-5 w-5">
              <RotateCcw className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Streaming demo messages ──────────────────────────────────────────────────
const DEMO_MESSAGES: ChatMessage[] = [
  {
    id: "m1",
    role: "user",
    content: "Analyze the land cover change in the current viewport and generate a summary report.",
    timestamp: new Date(Date.now() - 120_000),
  },
  {
    id: "m2",
    role: "assistant",
    content:
      "I've analyzed the land cover within the viewport. The region shows significant urban expansion (~18%) in the north-east quadrant between 2015–2023. Agricultural land has decreased by 12% correspondingly. I've added a change-detection layer to the map. Full report exported to Outputs/analysis_result.geojson.",
    thinking: `Let me break down the task:
1. First I need to extract the current map extent (bbox) from the viewport state.
2. Then query the land cover raster layers: both 2015 baseline and 2023 updated layer.
3. Run pixel-wise comparison to detect class transitions.
4. Aggregate results by land-cover class and compute percentage changes.
5. Generate a GeoJSON result layer with change polygons.
6. Summarize key statistics for the report.

The viewport is centered at 116.4°E, 39.9°N with zoom level 10, covering roughly 40×30 km².
Detected classes: Urban (expanded), Agriculture (shrunk), Forest (stable), Water (minor change).`,
    tasks: [
      { id: "t1", label: "Extract viewport bounding box", status: "done" },
      { id: "t2", label: "Load land cover layers (2015 & 2023)", status: "done" },
      { id: "t3", label: "Run pixel-wise change detection", status: "done" },
      { id: "t4", label: "Aggregate statistics by class", status: "done" },
      { id: "t5", label: "Export GeoJSON result layer", status: "done" },
      { id: "t6", label: "Generate summary report", status: "done" },
    ],
    timestamp: new Date(Date.now() - 60_000),
  },
]

const STREAMING_MSG: ChatMessage = {
  id: "stream-1",
  role: "assistant",
  content: "Calculating carbon sequestration estimates",
  thinking: `The user wants carbon sequestration. I need to:
1. Identify forest pixels from the current layer stack
2. Apply NDVI threshold to isolate vegetation
3. Use biomass density lookup table for the region
4. Integrate with InVEST Carbon model inputs
5. Compute above-ground + below-ground carbon stocks`,
  tasks: [
    { id: "s1", label: "Identify forest pixels via NDVI", status: "done" },
    { id: "s2", label: "Load biomass density LUT", status: "done" },
    { id: "s3", label: "Run InVEST carbon model", status: "running" },
    { id: "s4", label: "Render carbon stock heat-map", status: "pending" },
    { id: "s5", label: "Export summary CSV", status: "pending" },
  ],
  isStreaming: true,
  timestamp: new Date(),
}

// ─── Main component ────────────────────────────────────────────────────────────
interface AiChatPanelProps {
  className?: string
}

export function AiChatPanel({ className }: AiChatPanelProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)

  // Prefer context state (persistent) over local state
  const sceneCtx = React.useContext(SceneContext)
  const [localAgent, setLocalAgent] = React.useState<string>(MOCK_AGENTS[0].id)
  const [localMessages, setLocalMessages] = React.useState<ChatMessage[]>(DEMO_MESSAGES)

  const selectedAgent = sceneCtx?.selectedAgent ?? localAgent
  const setSelectedAgent = sceneCtx?.setSelectedAgent ?? setLocalAgent
  const messages = sceneCtx?.chatMessages ?? localMessages
  const setMessages = sceneCtx?.setChatMessages ?? setLocalMessages

  const [input, setInput] = React.useState("")
  const [isStreaming, setIsStreaming] = React.useState(false)
  const [showStreaming, setShowStreaming] = React.useState(false)

  const agent = MOCK_AGENTS.find((a) => a.id === selectedAgent) ?? MOCK_AGENTS[0]

  // Auto-scroll to bottom
  React.useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, showStreaming])

  const handleSend = React.useCallback(() => {
    const text = input.trim()
    if (!text || isStreaming) return

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setIsStreaming(true)
    setShowStreaming(true)

    // Simulate streaming response
    const streamMsg: ChatMessage = {
      ...STREAMING_MSG,
      id: crypto.randomUUID(),
    }

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          ...streamMsg,
          isStreaming: false,
          content:
            "Analysis complete. I've processed the request and added the results to your map. The output layer is now visible in the Layers panel.",
          tasks: streamMsg.tasks?.map((t) => ({ ...t, status: "done" as PlanTaskStatus })),
        },
      ])
      setIsStreaming(false)
      setShowStreaming(false)
    }, 4000)
  }, [input, isStreaming])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className={cn("flex h-full flex-col", className)}>
      {/* ── Header: Agent selector ── */}
      <div className="shrink-0 px-3 py-2 border-b space-y-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-semibold">AI Assistant</span>
          {isStreaming && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 animate-pulse">
              Thinking…
            </Badge>
          )}
        </div>
        <Select value={selectedAgent} onValueChange={setSelectedAgent}>
          <SelectTrigger className="h-7 text-xs border-border/60">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm leading-none">{agent.icon}</span>
              <SelectValue placeholder="Select agent" />
            </div>
          </SelectTrigger>
          <SelectContent>
            {MOCK_AGENTS.map((a) => (
              <SelectItem key={a.id} value={a.id} className="text-xs">
                <div className="flex items-center gap-2">
                  <span>{a.icon}</span>
                  <div>
                    <p className="font-medium">{a.name}</p>
                    <p className="text-muted-foreground text-[10px]">{a.description}</p>
                  </div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* ── Messages ── */}
      <ScrollArea className="flex-1" ref={scrollRef as any}>
        <div className="space-y-4 px-3 py-3">
          {messages.length === 0 && !showStreaming && (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-3">
              <Bot className="h-8 w-8 opacity-30" />
              <p className="text-xs text-center max-w-[180px]">
                Ask {agent.name} anything about your map or data.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} />
          ))}

          {/* Live streaming message */}
          {showStreaming && isStreaming && (
            <MessageBubble msg={STREAMING_MSG} />
          )}
        </div>
      </ScrollArea>

      <Separator />

      {/* ── Input area ── */}
      <div className="shrink-0 px-3 py-2 space-y-2">
        <div className="relative flex items-end gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask ${agent.name}… (Enter to send)`}
            className="min-h-[56px] max-h-[120px] resize-none text-xs pr-10 scrollbar-thin"
            disabled={isStreaming}
          />
          <div className="absolute right-2 bottom-2 flex flex-col gap-1">
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              disabled={isStreaming}
            >
              <Paperclip className="h-3 w-3" />
            </Button>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-muted-foreground">
            Shift+Enter for new line
          </p>
          {isStreaming ? (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
              onClick={() => {
                setIsStreaming(false)
                setShowStreaming(false)
              }}
            >
              <StopCircle className="h-3 w-3" /> Stop
            </Button>
          ) : (
            <Button
              size="sm"
              className="h-7 text-xs gap-1"
              disabled={!input.trim()}
              onClick={handleSend}
            >
              <Send className="h-3 w-3" /> Send
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
