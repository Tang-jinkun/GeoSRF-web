"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Bot, Brain, Database, Wrench } from "lucide-react"
import type { Agent, AgentStatus } from "@/components/agent/types"
import { AGENT_STATUS_OPTIONS } from "@/components/agent/types"
import type { SkillPackage } from "@/components/skill/types"
import type { McpTool } from "@/components/mcp/types"
import { skillService } from "@/app/api/skillService"
import { mcpService } from "@/app/api/mcpService"
import { knowledgeService } from "@/app/api/knowledgeService"

// ─── Types used for knowledge bases (minimal) ─────────────────────────────────
interface KnowledgeBase {
  id: string
  name: string
  description?: string
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface AgentEditorSheetProps {
  agent: Agent | null // null = creating new agent
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (agent: Agent) => Promise<void>
}

// ─── Multi-select checklist sub-component ─────────────────────────────────────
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
        className="mt-0.5"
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

// ─── Main component ───────────────────────────────────────────────────────────
export function AgentEditorSheet({
  agent,
  open,
  onOpenChange,
  onSave,
}: AgentEditorSheetProps) {
  const t = useTranslations("AgentPlayground")

  // ── form state ──────────────────────────────────────────────────────────────
  const [name, setName] = React.useState("")
  const [type, setType] = React.useState("")
  const [status, setStatus] = React.useState<AgentStatus>("idle")
  const [description, setDescription] = React.useState("")
  const [prompt, setPrompt] = React.useState("")
  const [skillIds, setSkillIds] = React.useState<string[]>([])
  const [knowledgeBaseIds, setKnowledgeBaseIds] = React.useState<string[]>([])
  const [mcpToolIds, setMcpToolIds] = React.useState<string[]>([])

  // ── remote lists ────────────────────────────────────────────────────────────
  const [skills, setSkills] = React.useState<SkillPackage[]>([])
  const [kbs, setKbs] = React.useState<KnowledgeBase[]>([])
  const [mcpTools, setMcpTools] = React.useState<McpTool[]>([])
  const [resLoading, setResLoading] = React.useState(false)

  // ── saving state ────────────────────────────────────────────────────────────
  const [saving, setSaving] = React.useState(false)

  // ── populate form when agent changes ────────────────────────────────────────
  React.useEffect(() => {
    if (agent) {
      setName(agent.name)
      setType(agent.type)
      setStatus(agent.status)
      setDescription(agent.description)
      setPrompt(agent.prompt ?? "")
      setSkillIds(agent.skillIds ?? [])
      setKnowledgeBaseIds(agent.knowledgeBaseIds ?? [])
      setMcpToolIds(agent.mcpToolIds ?? [])
    } else {
      setName("")
      setType("")
      setStatus("idle")
      setDescription("")
      setPrompt("")
      setSkillIds([])
      setKnowledgeBaseIds([])
      setMcpToolIds([])
    }
  }, [agent])

  // ── load remote resources once when sheet opens ──────────────────────────────
  React.useEffect(() => {
    if (!open) return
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
  }, [open])

  // ── toggle helpers ───────────────────────────────────────────────────────────
  const toggleId = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  // ── save ────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!name.trim()) {
      toast.error(t("editorNameRequired"))
      return
    }
    setSaving(true)
    const now = new Date().toISOString().slice(0, 10)
    const updated: Agent = {
      id: agent?.id ?? crypto.randomUUID(),
      name: name.trim(),
      type: type.trim() || t("defaultAgentType"),
      status,
      description: description.trim(),
      prompt,
      skillIds,
      knowledgeBaseIds,
      mcpToolIds,
      createdAt: agent?.createdAt ?? now,
      updatedAt: now,
    }
    try {
      await onSave(updated)
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  const isNew = !agent

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex flex-col w-full sm:max-w-2xl p-0 gap-0"
      >
        {/* ── Header ── */}
        <SheetHeader className="px-6 pt-6 pb-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            {isNew ? t("createAgent") : t("editAgent")}
            {!isNew && (
              <Badge variant="outline" className="ml-auto text-xs font-mono">
                {agent.id.slice(0, 8)}
              </Badge>
            )}
          </SheetTitle>
        </SheetHeader>

        {/* ── Tabs ── */}
        <Tabs
          defaultValue="basic"
          className="flex flex-col flex-1 min-h-0"
        >
          <TabsList className="mx-6 mt-4 mb-0 grid grid-cols-4 w-auto h-9">
            <TabsTrigger value="basic" className="text-xs">
              {t("tabBasic")}
            </TabsTrigger>
            <TabsTrigger value="skills" className="text-xs">
              {t("tabSkills")}
              {skillIds.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {skillIds.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="knowledge" className="text-xs">
              {t("tabKnowledge")}
              {knowledgeBaseIds.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {knowledgeBaseIds.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="tools" className="text-xs">
              {t("tabTools")}
              {mcpToolIds.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {mcpToolIds.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ── Basic Tab ── */}
          <TabsContent
            value="basic"
            className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="agent-name">{t("fieldName")}</Label>
                <Input
                  id="agent-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("fieldNamePlaceholder")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="agent-type">{t("fieldType")}</Label>
                <Input
                  id="agent-type"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  placeholder={t("fieldTypePlaceholder")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="agent-status">{t("fieldStatus")}</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as AgentStatus)}
              >
                <SelectTrigger id="agent-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AGENT_STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`status_${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="agent-desc">{t("fieldDescription")}</Label>
              <Textarea
                id="agent-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("fieldDescriptionPlaceholder")}
                rows={3}
              />
            </div>

            <Separator />

            <div className="space-y-1.5">
              <Label htmlFor="agent-prompt" className="flex items-center gap-1.5">
                <Brain className="h-3.5 w-3.5" />
                {t("fieldPrompt")}
              </Label>
              <Textarea
                id="agent-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={t("fieldPromptPlaceholder")}
                rows={10}
                className="font-mono text-xs resize-none"
              />
            </div>
          </TabsContent>

          {/* ── Skills Tab ── */}
          <TabsContent
            value="skills"
            className="flex-1 min-h-0 flex flex-col px-6 py-4 gap-3"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Wrench className="h-4 w-4" />
              <span>{t("tabSkillsDesc")}</span>
            </div>
            <ScrollArea className="flex-1 rounded-md border">
              <div className="p-3 space-y-2">
                {resLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                  ))
                ) : skills.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-8">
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
                      onToggle={(id) => toggleId(id, setSkillIds)}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* ── Knowledge Tab ── */}
          <TabsContent
            value="knowledge"
            className="flex-1 min-h-0 flex flex-col px-6 py-4 gap-3"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Database className="h-4 w-4" />
              <span>{t("tabKnowledgeDesc")}</span>
            </div>
            <ScrollArea className="flex-1 rounded-md border">
              <div className="p-3 space-y-2">
                {resLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                  ))
                ) : kbs.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-8">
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
                      onToggle={(id) => toggleId(id, setKnowledgeBaseIds)}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* ── MCP Tools Tab ── */}
          <TabsContent
            value="tools"
            className="flex-1 min-h-0 flex flex-col px-6 py-4 gap-3"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Bot className="h-4 w-4" />
              <span>{t("tabToolsDesc")}</span>
            </div>
            <ScrollArea className="flex-1 rounded-md border">
              <div className="p-3 space-y-2">
                {resLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                  ))
                ) : mcpTools.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-8">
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
                      onToggle={(id) => toggleId(id, setMcpToolIds)}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        {/* ── Footer ── */}
        <SheetFooter className="px-6 py-4 border-t flex-row justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            {t("cancel")}
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? t("saving") : t("save")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
