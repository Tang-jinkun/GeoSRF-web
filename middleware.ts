import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  // If the user is authenticated (or authorized returns true/response),
  // we proceed to internationalization routing.
  return intlMiddleware(req);
});

export const config = {
  // Matcher ignoring `_next` and API routes
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)']
};
