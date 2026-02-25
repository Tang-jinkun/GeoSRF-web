"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Leaf, Droplets, Mountain, Layers, ArrowRight } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { ModelSuite, modelService } from "@/app/api/modelService"
import { useTranslations } from "next-intl"
import type { LucideIcon } from "lucide-react"

const SUITE_ICONS: Record<string, LucideIcon> = {
  InVEST: Leaf,
  SWMM:   Droplets,
  SAGA:   Mountain,
}

export default function ModelLibraryPage() {
  const [suites, setSuites] = useState<ModelSuite[]>([])
  const [loading, setLoading] = useState(true)
  const t = useTranslations('ModelLibrary')

  useEffect(() => {
    modelService.getSuites()
      .then(setSuites)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">{t('loading')}</div>
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t('title')}</h2>
        <p className="text-muted-foreground">{t('description')}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {suites.map((suite) => {
          const Icon = SUITE_ICONS[suite.id] ?? Layers
          return (
            <Card key={suite.id} className="flex flex-col hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base font-semibold leading-tight">{suite.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">{suite.version}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                  {suite.description}
                </p>
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-xs text-muted-foreground">
                    {suite.modelCount} {t('models')}
                  </span>
                  <Link href={`/model-library/${suite.id}`}>
                    <Button size="sm" variant="outline" className="gap-1.5 text-xs">
                      {t('browseModels')}
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )
        })}

        {suites.length === 0 && (
          <div className="col-span-full text-center p-12 border border-dashed rounded-lg">
            <p className="text-muted-foreground">{t('noResults')}</p>
          </div>
        )}
      </div>
    </div>
  )
}