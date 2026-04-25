import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import { isSupabaseAdminConfigured, isSupabaseAuthConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function buildLoginRedirect(requestUrl: URL, errorMessage?: string) {
  const loginUrl = new URL("/auth/login", requestUrl.origin);

  if (errorMessage) {
    loginUrl.searchParams.set("error", errorMessage);
  }

  return NextResponse.redirect(loginUrl);
}

function resolveRedirectPath(nextParam: string | null) {
  if (!nextParam) {
    return "/account";
  }

  return nextParam.startsWith("/") ? nextParam : "/account";
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const nextPath = resolveRedirectPath(requestUrl.searchParams.get("next"));

  if (!isSupabaseAuthConfigured) {
    return buildLoginRedirect(requestUrl, "supabase_not_configured");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return buildLoginRedirect(requestUrl, "supabase_not_configured");
  }

  const tokenHash = requestUrl.searchParams.get("token_hash");
  const authType = requestUrl.searchParams.get("type");

  if (tokenHash && authType) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: authType as EmailOtpType,
    });
    if (error) {
      return buildLoginRedirect(requestUrl, "email_verification_failed");
    }
  } else {
    const code = requestUrl.searchParams.get("code");
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return buildLoginRedirect(requestUrl, "oauth_exchange_failed");
      }
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return buildLoginRedirect(requestUrl, "oauth_user_missing");
  }

  if (isSupabaseAdminConfigured && user.email) {
    const adminClient = createSupabaseAdminClient();
    await adminClient.from("profiles").upsert(
      {
        id: user.id,
        email: user.email,
        role: "customer",
      },
      {
        onConflict: "id",
        ignoreDuplicates: true,
      },
    );
  }

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
