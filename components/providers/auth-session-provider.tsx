"use client";

import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { createContext, startTransition, useContext, useEffect, useMemo, useRef, useState } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

interface AuthSessionContextValue {
  initialUserId: string | null;
  isLoading: boolean;
  session: Session | null;
}

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);

function summarizeSession(session: Session | null) {
  return {
    hasSession: Boolean(session),
    userId: session?.user.id ?? null,
  };
}

interface AuthSessionProviderProps {
  children: React.ReactNode;
  initialUserId?: string | null;
}

export function AuthSessionProvider({ children, initialUserId = null }: AuthSessionProviderProps) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const initialUserIdRef = useRef(initialUserId);
  const currentUserIdRef = useRef<string | null>(initialUserId);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let isActive = true;

    const applySession = (event: AuthChangeEvent, nextSession: Session | null) => {
      if (!isActive) {
        return;
      }

      const previousUserId = currentUserIdRef.current;
      const nextUserId = nextSession?.user.id ?? null;
      const initialMismatch = event === "INITIAL_SESSION" && initialUserIdRef.current !== nextUserId;
      const shouldRefresh =
        initialMismatch ||
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED" ||
        event === "PASSWORD_RECOVERY" ||
        (event !== "TOKEN_REFRESHED" && previousUserId !== nextUserId);

      currentUserIdRef.current = nextUserId;
      setSession(nextSession);
      setIsLoading(false);

      if (shouldRefresh) {
        startTransition(() => {
          router.refresh();
        });
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isActive) {
        return;
      }

      if (event === "INITIAL_SESSION") {
        console.info("[auth] initial session loaded", summarizeSession(nextSession));
      }

      console.info("[auth] auth state changed", {
        event,
        ...summarizeSession(nextSession),
      });

      applySession(event, nextSession);
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      initialUserId,
      isLoading,
      session,
    }),
    [initialUserId, isLoading, session],
  );

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  const value = useContext(AuthSessionContext);

  if (!value) {
    throw new Error("useAuthSession must be used within AuthSessionProvider");
  }

  return value;
}
