import { auth } from '@/auth';
import type { Memory } from '@/lib/db';
import { PasswordForm } from '@/components/user/password-form';
import { MemoryList } from '@/components/user/memory-list';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { redirect } from 'next/navigation';
import { memoryService } from '@/app/api/memoryService';
import { getTranslations } from 'next-intl/server';

export default async function UserPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  if (!session?.user) redirect(`/${locale}/login`);

  const memories = await memoryService.listMemories((session as any).backendToken);
  const t = await getTranslations('UserProfile');

  return (
    <div className="h-full overflow-y-auto flex flex-col gap-6 p-6">
      <div className="flex items-center gap-4">
        <Avatar className="h-20 w-20">
          <AvatarImage src={session.user.image || ''} alt={session.user.name || ''} />
          <AvatarFallback>{session.user.name?.[0] || 'U'}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-3xl font-bold">{session.user.name}</h1>
          <p className="text-muted-foreground">{session.user.email}</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">{t('overview')}</TabsTrigger>
          <TabsTrigger value="memories">{t('coreMemories')}</TabsTrigger>
          <TabsTrigger value="security">{t('security')}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>{t('profileOverview')}</CardTitle>
              <CardDescription>{t('yourDashboard')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">{t('totalMemories')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{memories.length}</div>
                  </CardContent>
                </Card>
                {/* Add more stats here */}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="memories">
          <MemoryList memories={memories} />
        </TabsContent>

        <TabsContent value="security">
          <PasswordForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}
