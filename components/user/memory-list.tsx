'use client';

import { useActionState, useEffect } from 'react';
import { addCoreMemory, removeCoreMemory } from '@/actions/user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trash2, Brain, BookOpen, Ruler } from 'lucide-react';
import { toast } from 'sonner';
import { Memory } from '@/lib/db';
import { useTranslations } from 'next-intl';

interface MemoryListProps {
  memories: Memory[];
}

export function MemoryList({ memories }: MemoryListProps) {
  const t = useTranslations('Memory')
  const [state, formAction, isPending] = useActionState(addCoreMemory, { message: '', success: false });

  useEffect(() => {
    if (state.message) {
      if (state.success) {
        toast.success(state.message);
        // Reset form manually or by key? Next.js server actions don't reset form automatically easily
        // We can use a ref or key. For simplicity, we just toast.
      } else {
        toast.error(state.message);
      }
    }
  }, [state]);

  const handleDelete = async (id: string) => {
    const result = await removeCoreMemory(id);
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const getIcon = (type: Memory['type']) => {
    switch (type) {
      case 'knowledge': return <BookOpen className="h-4 w-4" />;
      case 'rule': return <Ruler className="h-4 w-4" />;
      case 'experience': return <Brain className="h-4 w-4" />;
    }
  };

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('addNew')}</CardTitle>
          <CardDescription>{t('addDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="flex items-end gap-4">
            <div className="grid gap-2 flex-1">
              <Label htmlFor="content">{t('content')}</Label>
              <Input id="content" name="content" placeholder={t('contentPlaceholder')} required />
            </div>
            <div className="grid gap-2 w-[180px]">
              <Label htmlFor="type">{t('type')}</Label>
              <Select name="type" defaultValue="knowledge">
                <SelectTrigger>
                  <SelectValue placeholder={t('type')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="knowledge">{t('knowledge')}</SelectItem>
                  <SelectItem value="rule">{t('rule')}</SelectItem>
                  <SelectItem value="experience">{t('experience')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isPending}>{t('add')}</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {memories.map((memory) => (
          <Card key={memory.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-start gap-4">
                <Badge variant="outline" className="mt-1 gap-1">
                  {getIcon(memory.type)}
                  {memory.type === 'knowledge' ? t('knowledge') : memory.type === 'rule' ? t('rule') : t('experience')}
                </Badge>
                <div className="grid gap-1">
                  <p className="text-sm font-medium leading-none">{memory.content}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('createdAt')} {new Date(memory.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(memory.id)}>
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </CardContent>
          </Card>
        ))}
        {memories.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            {t('noMemories')}
          </div>
        )}
      </div>
    </div>
  );
}
