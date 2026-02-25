import type { Metadata, Viewport } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import {NextIntlClientProvider} from 'next-intl';
import {getMessages} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '../../i18n/routing';
import { auth } from '@/auth';
import { Providers } from "@/components/providers/session-provider";
import { cookies } from "next/headers"

import "../globals.css"
import { AppSidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"

const _inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const _jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  preload: false,
})

export const metadata: Metadata = {
  title: "GeoSRF - Geospatial Analysis Framework",
  description:
    "Modular autonomous geospatial analysis framework for intelligent spatial decision-making.",
}

export const viewport: Viewport = {
  themeColor: "#0c7bb3",
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const { locale } = await params;
  
  // Ensure that the incoming `locale` is valid
  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages();
  const session = await auth();
  const cookieStore = await cookies()
  const sidebarState = cookieStore.get("sidebar:state")
  const defaultOpen = sidebarState ? sidebarState.value === "true" : true

  return (
    <html lang={locale}>
      <body
        className={`${_inter.variable} ${_jetbrainsMono.variable} font-sans antialiased select-none h-full`}
      >
        <Providers session={session}>
          <NextIntlClientProvider messages={messages}>
            {/* className="h-full" overrides SidebarProvider's default min-h-svh so the
                flex wrapper is exactly 100% of the body (= 100vh), not "at least 100vh". */}
            <SidebarProvider className="h-full" defaultOpen={defaultOpen}>
              <AppSidebar />
              {/* min-h-0 is the key: without it a flex-1 child in a flex column cannot
                  shrink below its content size, so overflow-y-auto never activates and
                  the content div just grows, causing a page-level scroll. */}
              <SidebarInset className="flex flex-col min-h-0">
                <Header user={session?.user} />
                <div className="flex-1 min-h-0 overflow-hidden">{children}</div>
              </SidebarInset>
              <Toaster position="top-center" richColors />
            </SidebarProvider>
          </NextIntlClientProvider>
        </Providers>
      </body>
    </html>
  )
}
