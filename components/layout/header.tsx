"use client"

import { usePathname } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Bell, Search, Settings } from "lucide-react"
import { LanguageSwitcher } from "./language-switcher"
import { UserNav } from "./user-nav"

interface HeaderProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

import { SidebarTrigger } from "@/components/ui/sidebar"

export function Header({ user }: HeaderProps) {
  const pathname = usePathname()
  const t = useTranslations('Navigation')

  const pageTitles: Record<string, string> = {
    "/dashboard": t('dashboard'),
    "/user": t('user'),
    "/assets": t('assets'),
    "/model-library": t('modelLibrary'),
    "/knowledge-library": t('knowledgeLibrary'),
    "/mcp-workbench": t('mcpWorkbench'),
    "/skills-workbench": t('skillsWorkbench'),
    "/agent-playground": t('agentPlayground'),
    "/human-interaction": t('humanInteraction'),
    "/scene": t('scene'),
  }

  const title = pageTitles[pathname] ?? "GeoSRF"

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-6">
      <div className="flex items-center gap-3">
        <SidebarTrigger className="-ml-2" />
        <h1 className="text-lg font-semibold text-card-foreground">{title}</h1>
        <Badge variant="secondary" className="text-xs font-normal">
          Alpha
        </Badge>
      </div>

      <div className="flex items-center gap-3">
        <LanguageSwitcher />
        <Button variant="ghost" size="icon" aria-label="Search">
          <Search className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Settings">
          <Settings className="h-4 w-4" />
        </Button>
        <UserNav user={user} />
      </div>
    </header>
  )
}
