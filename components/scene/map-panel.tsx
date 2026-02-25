"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Map, ZoomIn, ZoomOut, Maximize2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTranslations } from "next-intl"

export function MapPanel() {
  const t = useTranslations('Scene')
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Map className="h-4 w-4 text-primary" />
          {t('mapView')}
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Zoom in">
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Zoom out">
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Fullscreen">
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 items-center justify-center rounded-b-lg bg-muted/50">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="relative h-32 w-48 rounded-lg border-2 border-dashed border-border">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="grid grid-cols-3 gap-1 opacity-30">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="h-4 w-6 rounded-sm bg-primary/40" />
                ))}
              </div>
            </div>
            <div className="absolute left-3 top-2 h-2 w-2 rounded-full bg-accent" />
            <div className="absolute right-6 top-8 h-2 w-2 rounded-full bg-primary" />
            <div className="absolute bottom-4 left-8 h-2 w-2 rounded-full bg-accent" />
          </div>
          <p className="text-xs">{t('mapPlaceholder')}</p>
        </div>
      </CardContent>
    </Card>
  )
}
