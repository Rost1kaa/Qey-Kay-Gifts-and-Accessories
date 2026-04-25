"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuthSession } from "@/components/providers/auth-session-provider";

interface AccountSessionBoundaryProps {
  children: React.ReactNode;
}

export function AccountSessionBoundary({ children }: AccountSessionBoundaryProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { initialUserId, isLoading, session } = useAuthSession();

  useEffect(() => {
    if (isLoading) {
      return;
    }

    console.info("[account] session result", {
      path: pathname,
      hasSession: Boolean(session),
      userId: session?.user.id ?? null,
    });

    if (!session) {
      router.replace("/auth/login");
    }
  }, [isLoading, pathname, router, session]);

  if (isLoading && !initialUserId) {
    return (
      <div className="border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        ანგარიშის სესია იტვირთება...
      </div>
    );
  }

  if (!isLoading && !session) {
    return null;
  }

  return <>{children}</>;
}
