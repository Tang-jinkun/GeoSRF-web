"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { Plus, Bot } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useRouter } from "@/i18n/navigation"
import { AgentCard } from "@/components/agent/agent-card"
import { NewAgentDialog } from "@/components/agent/new-agent-dialog"
import type { Agent } from "@/components/agent/types"
import { agentService } from "@/app/api/agentService"

export default function AgentPlaygroundPage() {
  const t = useTranslations("AgentPlayground")

  const router = useRouter()
  const [agents, setAgents] = React.useState<Agent[]>([])
  const [loading, setLoading] = React.useState(true)

  // new agent dialog
  const [dialogOpen, setDialogOpen] = React.useState(false)

  // delete confirmation
  const [deleteId, setDeleteId] = React.useState<string | null>(null)
  const [deleting, setDeleting] = React.useState(false)

  // ── load ────────────────────────────────────────────────────────────────────
  React.useEffect(() => {
    setLoading(true)
    agentService
      .listAgents()
      .then(setAgents)
      .catch(() => setAgents([]))
      .finally(() => setLoading(false))
  }, [])

  // ── open new agent dialog ────────────────────────────────────────────────────
  const handleNew = () => setDialogOpen(true)

  // ── create + navigate ────────────────────────────────────────────────────────
  const handleCreate = async (name: string, description: string) => {
    const now = new Date().toISOString().slice(0, 10)
    const newAgent: Agent = {
      id: crypto.randomUUID(),
      name,
      type: t("defaultAgentType"),
      status: "idle",
      description,
      prompt: "",
      skillIds: [],
      knowledgeBaseIds: [],
      mcpToolIds: [],
      createdAt: now,
      updatedAt: now,
    }
    await agentService.saveAgent(newAgent)
    router.push(`/agent-playground/${newAgent.id}` as any)
  }

  // ── request delete ───────────────────────────────────────────────────────────
  const handleRequestDelete = (id: string) => setDeleteId(id)

  // ── confirm delete ───────────────────────────────────────────────────────────
  const handleConfirmDelete = async () => {
    if (!deleteId) return
    const id = deleteId
    setDeleteId(null)
    setDeleting(true)
    try {
      await agentService.deleteAgent(id)
      setAgents((prev) => prev.filter((a) => a.id !== id))
      toast.success(t("deleteSuccess"))
    } catch {
      toast.error(t("deleteFailed"))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t("title")}</h2>
          <p className="text-muted-foreground">{t("description")}</p>
        </div>
        <Button size="sm" onClick={handleNew}>
          <Plus className="mr-2 h-4 w-4" />
          {t("newAgent")}
        </Button>
      </div>

      {/* ── New Agent Dialog ── */}
      <NewAgentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreate={handleCreate}
      />

      {/* ── Grid ── */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 w-full rounded-xl" />
          ))}
        </div>
      ) : agents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground">
          <Bot className="h-14 w-14 opacity-20" />
          <p className="text-sm">{t("emptyAgents")}</p>
          <Button size="sm" variant="outline" onClick={handleNew}>
            <Plus className="mr-2 h-4 w-4" />
            {t("createFirst")}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onDelete={handleRequestDelete}
            />
          ))}
        </div>
      )}

      {/* ── Delete Confirm Dialog ── */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => { if (!open) setDeleteId(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
