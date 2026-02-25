import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MessageSquare, CheckCircle2, Clock, AlertTriangle } from "lucide-react"
import { useTranslations } from 'next-intl'

const mockReviews = [
  {
    title: "Confirm boundary classification - Sector 7A",
    agent: "GeoClassifier-v3",
    priority: "high",
    time: "5 min ago",
  },
  {
    title: "Validate change detection output",
    agent: "ChangeDetector-v2",
    priority: "medium",
    time: "22 min ago",
  },
  {
    title: "Approve route deviation - Path 12B",
    agent: "RouteOptimizer",
    priority: "low",
    time: "1 hr ago",
  },
]

export default function HumanInteractionPage() {
  const t = useTranslations('HumanInteraction')
  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-balance">
          {t('title')}
        </h2>
        <p className="text-muted-foreground">
          {t('description')}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('pendingReviews')}
            </CardTitle>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">3</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('approvedToday')}
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">14</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('escalated')}
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">1</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('pendingQueue')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {mockReviews.map((review) => (
            <div
              key={review.title}
              className="flex items-center justify-between rounded-md border border-border px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{review.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {review.agent} &middot; {review.time}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    review.priority === "high"
                      ? "destructive"
                      : review.priority === "medium"
                        ? "secondary"
                        : "outline"
                  }
                  className="text-xs"
                >
                  {review.priority === "high" ? t('priorityHigh') : review.priority === "medium" ? t('priorityMedium') : t('priorityLow')}
                </Badge>
                <Button size="sm" variant="outline" className="text-xs">
                  {t('review')}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
