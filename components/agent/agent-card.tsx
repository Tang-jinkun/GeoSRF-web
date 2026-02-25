"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Bot, Play, Pencil, Trash2, Brain, Database, Wrench } from "lucide-react"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import type { Agent } from "@/components/agent/types"

interface AgentCardProps {
  agent: Agent
  onDelete: (id: string) => void
}

export function AgentCard({ agent, onDelete }: AgentCardProps) {
  const t = useTranslations("AgentPlayground")
  const router = useRouter()
  const { name, type, status, description, skillIds, knowledgeBaseIds, mcpToolIds } = agent

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between pb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Bot className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-sm font-semibold truncate">{name}</CardTitle>
            <p className="text-xs text-muted-foreground truncate">{type}</p>
          </div>
        </div>
        <Badge
          variant={
            status === "active"
              ? "default"
              : status === "idle"
                ? "secondary"
                : "destructive"
          }
          className="text-xs shrink-0 ml-2"
        >
          {t(`status_${status}`)}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 gap-3">
        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
          {description || <span className="italic">{t("noDescription")}</span>}
        </p>

        {/* Resource chips */}
        {(skillIds.length > 0 || knowledgeBaseIds.length > 0 || mcpToolIds.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {skillIds.length > 0 && (
              <Badge variant="outline" className="text-[10px] gap-1 px-1.5 py-0.5">
                <Wrench className="h-2.5 w-2.5" />
                {skillIds.length}
              </Badge>
            )}
            {knowledgeBaseIds.length > 0 && (
              <Badge variant="outline" className="text-[10px] gap-1 px-1.5 py-0.5">
                <Database className="h-2.5 w-2.5" />
                {knowledgeBaseIds.length}
              </Badge>
            )}
            {mcpToolIds.length > 0 && (
              <Badge variant="outline" className="text-[10px] gap-1 px-1.5 py-0.5">
                <Brain className="h-2.5 w-2.5" />
                {mcpToolIds.length}
              </Badge>
            )}
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-auto flex gap-2">
          <Button size="sm" variant="outline" className="flex-1">
            <Play className="mr-2 h-3 w-3" />
            {t("launchAgent")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="px-2"
            onClick={() => router.push(`/agent-playground/${agent.id}` as any)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="px-2 text-destructive hover:text-destructive"
            onClick={() => onDelete(agent.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
