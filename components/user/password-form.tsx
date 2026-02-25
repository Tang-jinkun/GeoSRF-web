'use client';

import { useActionState } from 'react';
import { changePassword } from '@/actions/user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

export function PasswordForm() {
  const t = useTranslations('Security')
  const [state, formAction, isPending] = useActionState(changePassword, { message: '', success: false });

  useEffect(() => {
    if (state.message) {
      if (state.success) {
        toast.success(state.message);
      } else {
        toast.error(state.message);
      }
    }
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('changePassword')}</CardTitle>
        <CardDescription>
          {t('changePasswordDescription')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="currentPassword">{t('currentPassword')}</Label>
            <Input id="currentPassword" name="currentPassword" type="password" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="newPassword">{t('newPassword')}</Label>
            <Input id="newPassword" name="newPassword" type="password" required minLength={6} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirmPassword">{t('confirmPassword')}</Label>
            <Input id="confirmPassword" name="confirmPassword" type="password" required minLength={6} />
          </div>
          <Button disabled={isPending}>
            {isPending ? t('updating') : t('updatePassword')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
