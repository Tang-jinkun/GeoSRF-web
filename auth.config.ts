import type { NextAuthConfig } from 'next-auth';

const stripLocale = (pathname: string) => {
  const cleanPath = pathname.replace(/^\/(en|zh)/, '');
  return cleanPath === '' ? '/' : cleanPath;
}

const getLocale = (pathname: string) => {
  const match = pathname.match(/^\/(en|zh)/);
  return match ? match[1] : 'zh'; // Default to zh
}

export const authConfig = {
  pages: {
    signIn: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const pathname = stripLocale(nextUrl.pathname);
      const locale = getLocale(nextUrl.pathname);

      const isOnProtected = 
        pathname.startsWith('/user') || 
        pathname.startsWith('/dashboard') ||
        pathname.startsWith('/scene') ||
        pathname.startsWith('/knowledge-library') ||
        pathname.startsWith('/model-library') ||
        pathname.startsWith('/agent-playground') ||
        pathname.startsWith('/mcp-workbench') ||
        pathname.startsWith('/skills-workbench') ||
        pathname.startsWith('/assets') ||
        pathname.startsWith('/human-interaction');

      if (!isLoggedIn) {
        if (pathname !== '/register' && pathname !== '/login') {
          return false; // Let middleware handle redirect or return Response.redirect
        }
        return true;
      } 
      if (isLoggedIn && (pathname === '/login' || pathname === '/register')) {
        return Response.redirect(new URL(`/${locale}/user`, nextUrl));
      } 
      if (isOnProtected && isLoggedIn) {
        return true;
      }
      return true;
    },
  },
  providers: [], // Configured in auth.ts
} satisfies NextAuthConfig;
