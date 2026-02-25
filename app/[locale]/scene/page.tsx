import { SceneDashboard } from "@/components/scene/scene-dashboard"
import { getTranslations } from 'next-intl/server'

export default async function ScenePage() {
  const t = await getTranslations('SceneDashboard')
  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-balance">
            {t('title')}
          </h2>
          <p className="text-muted-foreground">
            {t('description')}
          </p>
        </div>
      </div>

      <SceneDashboard />
    </div>
  )
}
