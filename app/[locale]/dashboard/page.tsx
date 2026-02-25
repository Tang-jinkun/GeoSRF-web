import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Activity, Bot, Layers, Map } from "lucide-react"
import { JobCard } from "@/components/job/job-card"

export default function DashboardPage() {
  const t = useTranslations('Dashboard');

  const stats = [
    {
      title: t('stats.activeAgents'),
      value: "12",
      change: "+3 this week",
      icon: Bot,
    },
    {
      title: t('stats.runningJobs'),
      value: "47",
      change: "8 queued",
      icon: Activity,
    },
    {
      title: t('stats.loadedLayers'),
      value: "156",
      change: "24 active",
      icon: Layers,
    },
  ]

  const recentJobs = [
    {
      title: "Land Cover Classification - Region A",
      status: "completed" as const,
      timestamp: "2 min ago",
      agent: "GeoClassifier-v3",
    },
    {
      title: "Change Detection Pipeline",
      status: "running" as const,
      timestamp: "12 min ago",
      agent: "ChangeDetector-v2",
    },
    {
      title: "POI Extraction - Downtown Sector",
      status: "failed" as const,
      timestamp: "1 hr ago",
      agent: "POI-Extractor",
    },
    {
      title: "DEM Generation - Mountain Region",
      status: "queued" as const,
      timestamp: "1 hr ago",
      agent: "TerrainBuilder-v1",
    },
  ]

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-balance">{t('title')}</h2>
        <p className="text-muted-foreground">
          {t('description')}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stat.value}</div>
              <p className="mt-1 text-xs text-muted-foreground">{stat.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{t('recentJobs')}</h3>
          <Badge variant="outline" className="text-xs">
            <Map className="mr-1 h-3 w-3" />
            4 total
          </Badge>
        </div>
        <div className="space-y-3">
          {recentJobs.map((job) => (
            <JobCard key={job.title} {...job} />
          ))}
        </div>
      </div>
    </div>
  )
}
