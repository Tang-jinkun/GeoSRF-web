"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"
import { useTranslations } from "next-intl"

interface JobCardProps {
  title: string
  status: "completed" | "running" | "failed" | "queued"
  timestamp: string
  agent: string
}

export function JobCard({ title, status, timestamp, agent }: JobCardProps) {
  const t = useTranslations('JobCard')

  const statusConfig = {
    completed: { icon: CheckCircle2, label: t('completed'), variant: "default" as const },
    running: { icon: Loader2, label: t('running'), variant: "secondary" as const },
    failed: { icon: AlertCircle, label: t('failed'), variant: "destructive" as const },
    queued: { icon: Clock, label: t('queued'), variant: "outline" as const },
  }

  const config = statusConfig[status]
  const StatusIcon = config.icon

  return (
    <Card>
      <CardContent className="flex items-center justify-between py-4">
        <div className="flex items-center gap-3">
          <StatusIcon
            className={`h-4 w-4 shrink-0 ${
              status === "running" ? "animate-spin text-primary" : ""
            } ${status === "completed" ? "text-accent" : ""} ${
              status === "failed" ? "text-destructive" : ""
            } ${status === "queued" ? "text-muted-foreground" : ""}`}
          />
          <div>
            <p className="text-sm font-medium">{title}</p>
            <p className="text-xs text-muted-foreground">
              {agent} &middot; {timestamp}
            </p>
          </div>
        </div>
        <Badge variant={config.variant} className="text-xs">
          {config.label}
        </Badge>
      </CardContent>
    </Card>
  )
}
