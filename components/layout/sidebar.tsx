"use client"

import { Link, usePathname } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import {
  LayoutDashboard,
  Users,
  Box,
  Brain,
  BookOpen,
  Wrench,
  Zap,
  Bot,
  MessageSquare,
  Map,
  Globe,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

export function AppSidebar() {
  const pathname = usePathname()
  const t = useTranslations('Navigation')

  const navItems = [
    { label: t('dashboard'), href: "/dashboard", icon: LayoutDashboard },
    { label: t('user'), href: "/user", icon: Users },
    { label: t('assets'), href: "/assets", icon: Box },
    { label: t('modelLibrary'), href: "/model-library", icon: Brain },
    { label: t('knowledgeLibrary'), href: "/knowledge-library", icon: BookOpen },
    { label: t('mcpWorkbench'), href: "/mcp-workbench", icon: Wrench },
    { label: t('skillsWorkbench'), href: "/skills-workbench", icon: Zap },
    { label: t('agentPlayground'), href: "/agent-playground", icon: Bot },
    { label: t('humanInteraction'), href: "/human-interaction", icon: MessageSquare },
    { label: t('scene'), href: "/scene", icon: Map },
  ]

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Globe className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">GeoSRF</span>
                  <span className="">v0.1.0-alpha</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t('modules')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(item.href + "/")
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        {/* Add footer content here if needed */}
      </SidebarFooter>
    </Sidebar>
  )
}
