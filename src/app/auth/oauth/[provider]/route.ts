import { NextResponse } from "next/server";
import {
  isOauthProvider,
  oauthErrorRedirect,
  oauthUnavailableMessage,
  safeNextPath,
  startNaverOauth,
  startSupabaseOauth,
} from "@/lib/auth/oauth";
import { siteUrl } from "@/lib/config";

export async function GET(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const next = safeNextPath(new URL(request.url).searchParams.get("next"), "/");
  const unavailable = oauthUnavailableMessage();
  if (unavailable) {
    return NextResponse.redirect(new URL(oauthErrorRedirect(unavailable), siteUrl()));
  }
  if (!isOauthProvider(provider)) {
    return NextResponse.redirect(new URL(oauthErrorRedirect("지원하지 않는 소셜 로그인입니다."), siteUrl()));
  }

  try {
    const url = provider === "naver" ? await startNaverOauth(next) : await startSupabaseOauth(provider, next);
    return NextResponse.redirect(url);
  } catch (error) {
    const message = error instanceof Error ? error.message : "소셜 로그인을 시작하지 못했습니다.";
    return NextResponse.redirect(new URL(oauthErrorRedirect(message), siteUrl()));
  }
}
