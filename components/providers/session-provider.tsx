"use client";

import { SessionProvider, useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";

function SessionGuard({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      const locale = pathname.match(/^\/([a-z]{2})(?:\/|$)/)?.[1] ?? "zh";
      const isAuthPage = pathname.includes("/login") || pathname.includes("/register");
      if (!isAuthPage) {
        router.replace(`/${locale}/login`);
      }
    }
  }, [status, pathname, router]);

  return <>{children}</>;
}

export function Providers({ children, session }: { children: React.ReactNode, session: any }) {
  return (
    <SessionProvider session={session} refetchInterval={5 * 60} refetchOnWindowFocus={true}>
      <SessionGuard>
        {children}
      </SessionGuard>
    </SessionProvider>
  );
}
