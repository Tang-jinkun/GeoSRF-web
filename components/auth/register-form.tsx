'use client';

import { useActionState } from 'react';
import { registerUser } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { AlertCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function RegisterForm() {
  const [errorMessage, formAction, isPending] = useActionState(registerUser, undefined);
  const t = useTranslations('Auth');

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-2xl">{t('registerTitle')}</CardTitle>
        <CardDescription>{t('registerDescription')}</CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="name">{t('name')}</Label>
            <Input id="name" name="name" placeholder={t('namePlaceholder')} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">{t('email')}</Label>
            <Input id="email" type="email" name="email" placeholder={t('emailPlaceholder')} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">{t('password')}</Label>
            <Input id="password" type="password" name="password" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirmPassword">{t('confirmPassword')}</Label>
            <Input id="confirmPassword" type="password" name="confirmPassword" required />
          </div>
          {errorMessage && (
            <div className="flex items-center gap-2 text-sm text-red-500">
              <AlertCircle className="h-4 w-4" />
              <p>{errorMessage}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button className="w-full" disabled={isPending}>
            {isPending ? t('registering') : t('register')}
          </Button>
          <div className="text-sm text-muted-foreground">
            {t('alreadyHaveAccount')} <Link href="/login" className="underline">{t('loginLink')}</Link>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
