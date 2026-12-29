import { NextResponse } from "next/server";
import { oauthErrorRedirect, safeNextPath } from "@/lib/auth/oauth";
import { getSessionUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const user = await getSessionUser();
      const target = !user?.profile.role ? `/onboarding/role?next=${encodeURIComponent(next)}` : next;
      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  return NextResponse.redirect(`${origin}${oauthErrorRedirect("소셜 로그인에 실패했습니다.")}`);
}
