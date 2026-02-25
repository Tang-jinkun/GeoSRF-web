"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Brain, ArrowRight, ArrowLeft } from "lucide-react"
import { Link, useRouter } from "@/i18n/navigation"
import { Model, ModelSuite, modelService } from "@/app/api/modelService"
import { useTranslations } from "next-intl"

const CATEGORY_COLORS: Record<string, string> = {
  Water:    "bg-blue-50   text-blue-700   border-blue-200",
  Carbon:   "bg-green-50  text-green-700  border-green-200",
  Habitat:  "bg-emerald-50 text-emerald-700 border-emerald-200",
  Coastal:  "bg-cyan-50   text-cyan-700   border-cyan-200",
  Crop:     "bg-yellow-50 text-yellow-700 border-yellow-200",
  Urban:    "bg-purple-50 text-purple-700 border-purple-200",
  Energy:   "bg-orange-50 text-orange-700 border-orange-200",
  Hydrology:"bg-sky-50    text-sky-700    border-sky-200",
  Scenic:   "bg-pink-50   text-pink-700   border-pink-200",
}

export default function SuiteModelsPage() {
  const params = useParams()
  const router = useRouter()
  const suiteId = params.id as string
  const t = useTranslations('ModelLibrary')

  const [suite, setSuite] = useState<ModelSuite | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!suiteId) return
    Promise.all([
      modelService.getSuites(),
      modelService.getModelsBySuite(suiteId),
    ]).then(([suites, models]) => {
      setSuite(suites.find((s) => s.id === suiteId) ?? null)
      setModels(models)
    }).finally(() => setLoading(false))
  }, [suiteId])

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">{t('loadingSuite')}</div>
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Breadcrumb */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('backToLibrary')}
      </button>

      {/* Suite header */}
      {suite && (
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight">{suite.name}</h2>
            <Badge variant="secondary" className="text-xs">{suite.version}</Badge>
          </div>
          <p className="text-muted-foreground max-w-2xl">{suite.description}</p>
        </div>
      )}

      {/* Model grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {models.map((model) => {
          const colorClass = CATEGORY_COLORS[model.category] ?? "bg-muted text-muted-foreground border-border"
          return (
            <Card key={model.id} className="flex flex-col hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Brain className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-semibold leading-snug">{model.name}</CardTitle>
                    <Badge variant="outline" className={`mt-1 text-xs ${colorClass}`}>
                      {model.category}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <CardDescription className="line-clamp-3 text-xs leading-relaxed">
                  {model.description}
                </CardDescription>
                <div className="flex justify-end mt-auto">
                  <Link href={`/model-library/${suiteId}/${model.id}`}>
                    <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                      {t('details')}
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )
        })}

        {models.length === 0 && (
          <div className="col-span-full text-center p-12 border border-dashed rounded-lg">
            <p className="text-muted-foreground">{t('noModels')}</p>
          </div>
        )}
      </div>
    </div>
  )
}