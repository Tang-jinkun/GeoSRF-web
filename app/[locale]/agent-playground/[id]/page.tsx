"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { ArrowLeft, Bot, Brain, Database, Wrench, Save } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import type { Agent, AgentStatus } from "@/components/agent/types"
import { AGENT_STATUS_OPTIONS } from "@/components/agent/types"
import type { SkillPackage } from "@/components/skill/types"
import type { McpTool } from "@/components/mcp/types"
import { agentService } from "@/app/api/agentService"
import { skillService } from "@/app/api/skillService"
import { mcpService } from "@/app/api/mcpService"
import { knowledgeService } from "@/app/api/knowledgeService"

interface KnowledgeBase {
  id: string
  name: string
  description?: string
}

// ─── Checklist item ───────────────────────────────────────────────────────────
function ChecklistItem({
  id,
  label,
  description,
  checked,
  onToggle,
}: {
  id: string
  label: string
  description?: string
  checked: boolean
  onToggle: (id: string) => void
}) {
  return (
    <label
      htmlFor={`chk-${id}`}
      className="flex items-start gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50 transition-colors"
    >
      <Checkbox
        id={`chk-${id}`}
        checked={checked}
        onCheckedChange={() => onToggle(id)}
        className="mt-0.5 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-none truncate">{label}</p>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
            {description}
          </p>
        )}
      </div>
    </label>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const t = useTranslations("AgentPlayground")

  // ── agent state ─────────────────────────────────────────────────────────────
  const [agent, setAgent] = React.useState<Agent | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [notFound, setNotFound] = React.useState(false)

  // ── editable fields ─────────────────────────────────────────────────────────
  const [name, setName] = React.useState("")
  const [agentType, setAgentType] = React.useState("")
  const [status, setStatus] = React.useState<AgentStatus>("idle")
  const [description, setDescription] = React.useState("")
  const [prompt, setPrompt] = React.useState("")
  const [skillIds, setSkillIds] = React.useState<string[]>([])
  const [knowledgeBaseIds, setKnowledgeBaseIds] = React.useState<string[]>([])
  const [mcpToolIds, setMcpToolIds] = React.useState<string[]>([])

  // ── resource lists ──────────────────────────────────────────────────────────
  const [skills, setSkills] = React.useState<SkillPackage[]>([])
  const [kbs, setKbs] = React.useState<KnowledgeBase[]>([])
  const [mcpTools, setMcpTools] = React.useState<McpTool[]>([])
  const [resLoading, setResLoading] = React.useState(false)

  // ── dirty tracking ──────────────────────────────────────────────────────────
  const [dirty, setDirty] = React.useState(false)
  const [saving, setSaving] = React.useState(false)

  // ── load agent ───────────────────────────────────────────────────────────────
  React.useEffect(() => {
    setLoading(true)
    agentService
      .getAgent(id)
      .then((a) => {
        setAgent(a)
        setName(a.name)
        setAgentType(a.type ?? "")
        setStatus(a.status)
        setDescription(a.description ?? "")
        setPrompt(a.prompt ?? "")
        setSkillIds(a.skillIds ?? [])
        setKnowledgeBaseIds(a.knowledgeBaseIds ?? [])
        setMcpToolIds(a.mcpToolIds ?? [])
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [id])

  // ── load resources ───────────────────────────────────────────────────────────
  React.useEffect(() => {
    setResLoading(true)
    Promise.allSettled([
      skillService.listSkills(),
      mcpService.listTools(),
      knowledgeService.listKnowledgeBases(),
    ]).then(([s, m, k]) => {
      if (s.status === "fulfilled") setSkills(s.value)
      if (m.status === "fulfilled") setMcpTools(m.value)
      if (k.status === "fulfilled") setKbs(k.value)
      setResLoading(false)
    })
  }, [])

  // ── mark dirty on any change ─────────────────────────────────────────────────
  const wrap = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) =>
    (val: T | ((prev: T) => T)) => {
      setter(val as any)
      setDirty(true)
    }

  const toggleId = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
    setDirty(true)
  }

  // ── save ─────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!agent) return
    setSaving(true)
    const now = new Date().toISOString().slice(0, 10)
    const updated: Agent = {
      ...agent,
      name,
      type: agentType || t("defaultAgentType"),
      status,
      description,
      prompt,
      skillIds,
      knowledgeBaseIds,
      mcpToolIds,
      updatedAt: now,
    }
    try {
      await agentService.saveAgent(updated)
      setAgent(updated)
      setDirty(false)
      toast.success(t("saveSuccess"))
    } catch {
      toast.error(t("saveFailed"))
    } finally {
      setSaving(false)
    }
  }

  // ── loading / not found ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="h-full p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-full w-full rounded-xl" />
      </div>
    )
  }

  if (notFound || !agent) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 text-muted-foreground">
        <Bot className="h-14 w-14 opacity-20" />
        <p>{t("notFound")}</p>
        <Button variant="outline" asChild>
          <Link href="/agent-playground">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t("backToPlayground")}
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-6 py-3 border-b shrink-0">
        <Button variant="ghost" size="sm" className="px-2" asChild>
          <Link href="/agent-playground">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>

        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 shrink-0">
          <Bot className="h-4 w-4 text-primary" />
        </div>

        {/* Editable name */}
        <Input
          value={name}
          onChange={(e) => wrap(setName)(e.target.value)}
          className="h-8 text-sm font-semibold border-transparent hover:border-input focus:border-input bg-transparent max-w-xs"
        />

        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v as AgentStatus)
            setDirty(true)
          }}
        >
          <SelectTrigger className="h-8 w-auto text-xs gap-1.5 border-transparent hover:border-input">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AGENT_STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s} className="text-xs">
                {t(`status_${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {dirty && (
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            {t("unsaved")}
          </Badge>
        )}

        <Button
          size="sm"
          className="ml-auto"
          onClick={handleSave}
          disabled={saving || !dirty}
        >
          <Save className="mr-2 h-3.5 w-3.5" />
          {saving ? t("saving") : t("save")}
        </Button>
      </div>

      {/* ── Main layout ── */}
      <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0">
        {/* ── Left: Prompt + meta ── */}
        <ResizablePanel defaultSize={60} minSize={35}>
          <ScrollArea className="h-full">
            <div className="p-6 space-y-5">
              {/* Description */}
              <div className="space-y-1.5">
                <Label htmlFor="agent-desc">{t("fieldDescription")}</Label>
                <Textarea
                  id="agent-desc"
                  value={description}
                  onChange={(e) => wrap(setDescription)(e.target.value)}
                  placeholder={t("fieldDescriptionPlaceholder")}
                  rows={2}
                />
              </div>

              {/* Type */}
              <div className="space-y-1.5">
                <Label htmlFor="agent-type">{t("fieldType")}</Label>
                <Input
                  id="agent-type"
                  value={agentType}
                  onChange={(e) => wrap(setAgentType)(e.target.value)}
                  placeholder={t("fieldTypePlaceholder")}
                />
              </div>

              <Separator />

              {/* System Prompt */}
              <div className="space-y-1.5">
                <Label htmlFor="agent-prompt" className="flex items-center gap-1.5 text-sm font-medium">
                  <Brain className="h-3.5 w-3.5 text-primary" />
                  {t("fieldPrompt")}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t("fieldPromptHint")}
                </p>
                <Textarea
                  id="agent-prompt"
                  value={prompt}
                  onChange={(e) => wrap(setPrompt)(e.target.value)}
                  placeholder={t("fieldPromptPlaceholder")}
                  rows={20}
                  className="font-mono text-xs resize-none leading-relaxed"
                />
              </div>
            </div>
          </ScrollArea>
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* ── Right: Resource tabs ── */}
        <ResizablePanel defaultSize={40} minSize={28}>
          <Tabs defaultValue="skills" className="h-full flex flex-col">
            <TabsList className="mx-4 mt-4 grid grid-cols-3 shrink-0">
              <TabsTrigger value="skills" className="text-xs gap-1.5">
                <Wrench className="h-3 w-3" />
                {t("tabSkills")}
                {skillIds.length > 0 && (
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {skillIds.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="knowledge" className="text-xs gap-1.5">
                <Database className="h-3 w-3" />
                {t("tabKnowledge")}
                {knowledgeBaseIds.length > 0 && (
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {knowledgeBaseIds.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="tools" className="text-xs gap-1.5">
                <Bot className="h-3 w-3" />
                {t("tabTools")}
                {mcpToolIds.length > 0 && (
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {mcpToolIds.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Skills */}
            <TabsContent value="skills" className="flex-1 min-h-0 px-4 pb-4 pt-3">
              <ScrollArea className="h-full rounded-md border">
                <div className="p-3 space-y-2">
                  {resLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-lg" />
                    ))
                  ) : skills.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      {t("emptySkills")}
                    </p>
                  ) : (
                    skills.map((skill) => (
                      <ChecklistItem
                        key={skill.id}
                        id={skill.id}
                        label={skill.name}
                        description={skill.description}
                        checked={skillIds.includes(skill.id)}
                        onToggle={(sid) => toggleId(sid, setSkillIds)}
                      />
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            {/* Knowledge */}
            <TabsContent value="knowledge" className="flex-1 min-h-0 px-4 pb-4 pt-3">
              <ScrollArea className="h-full rounded-md border">
                <div className="p-3 space-y-2">
                  {resLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-lg" />
                    ))
                  ) : kbs.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      {t("emptyKnowledge")}
                    </p>
                  ) : (
                    kbs.map((kb) => (
                      <ChecklistItem
                        key={kb.id}
                        id={kb.id}
                        label={kb.name}
                        description={kb.description}
                        checked={knowledgeBaseIds.includes(kb.id)}
                        onToggle={(kid) => toggleId(kid, setKnowledgeBaseIds)}
                      />
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            {/* MCP Tools */}
            <TabsContent value="tools" className="flex-1 min-h-0 px-4 pb-4 pt-3">
              <ScrollArea className="h-full rounded-md border">
                <div className="p-3 space-y-2">
                  {resLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-lg" />
                    ))
                  ) : mcpTools.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      {t("emptyTools")}
                    </p>
                  ) : (
                    mcpTools.map((tool) => (
                      <ChecklistItem
                        key={tool.id}
                        id={tool.id}
                        label={tool.name}
                        description={tool.description}
                        checked={mcpToolIds.includes(tool.id)}
                        onToggle={(tid) => toggleId(tid, setMcpToolIds)}
                      />
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
