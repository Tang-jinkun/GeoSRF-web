"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Layers, Eye, EyeOff } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useTranslations } from "next-intl"

export function LayerPanel() {
  const t = useTranslations('Scene')

  const mockLayers = [
    { name: t('layerSatellite'), visible: true, type: t('layerTypeRaster') },
    { name: t('layerRoad'), visible: true, type: t('layerTypeVector') },
    { name: t('layerPoi'), visible: false, type: t('layerTypePoint') },
    { name: t('layerElevation'), visible: true, type: t('layerTypeRaster') },
    { name: t('layerAnalysis'), visible: false, type: t('layerTypeResult') },
  ]

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Layers className="h-4 w-4 text-primary" />
          {t('layers')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {mockLayers.map((layer) => (
          <div
            key={layer.name}
            className="flex items-center justify-between rounded-md border border-border bg-muted/30 px-3 py-2"
          >
            <div className="flex items-center gap-2">
              {layer.visible ? (
                <Eye className="h-3.5 w-3.5 text-primary" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              <span className="text-sm">{layer.name}</span>
            </div>
            <Badge variant="outline" className="text-xs">
              {layer.type}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
