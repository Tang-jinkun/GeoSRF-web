"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { GitBranch, Circle } from "lucide-react"
import { useTranslations } from "next-intl"

export function WorkflowPanel() {
  const t = useTranslations('Scene')

  const mockSteps = [
    { label: t('stepDataIngestion'), status: "completed" },
    { label: t('stepPreprocessing'), status: "completed" },
    { label: t('stepFeatureExtraction'), status: "running" },
    { label: t('stepModelInference'), status: "pending" },
    { label: t('stepPostprocessing'), status: "pending" },
  ]

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <GitBranch className="h-4 w-4 text-primary" />
          {t('workflowPipeline')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {mockSteps.map((step, index) => (
            <div key={step.label} className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                <Circle
                  className={`h-3 w-3 ${
                    step.status === "completed"
                      ? "fill-accent text-accent"
                      : step.status === "running"
                        ? "fill-primary text-primary"
                        : "fill-muted text-muted-foreground"
                  }`}
                />
                {index < mockSteps.length - 1 && (
                  <div className="h-4 w-px bg-border" />
                )}
              </div>
              <div className="flex flex-1 items-center justify-between">
                <span className="text-sm">{step.label}</span>
                <Badge
                  variant={
                    step.status === "completed"
                      ? "default"
                      : step.status === "running"
                        ? "secondary"
                        : "outline"
                  }
                  className="text-xs"
                >
                  {step.status === "completed" ? t('stepStatusCompleted') : step.status === "running" ? t('stepStatusRunning') : t('stepStatusPending')}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
