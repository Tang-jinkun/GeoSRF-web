import { AssetDashboard } from "@/components/assets/asset-dashboard"
import { getTranslations } from 'next-intl/server';

export default async function AssetsPage({
  searchParams,
}: {
  searchParams?: Promise<{ folder?: string }>;
}) {
  const t = await getTranslations('AssetPage');
  const resolved = searchParams ? await searchParams : {} as { folder?: string };
  const initialFolder = (resolved as { folder?: string })?.folder;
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

      <AssetDashboard initialFolder={initialFolder} />
    </div>
  )
}
