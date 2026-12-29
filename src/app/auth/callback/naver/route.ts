import { NextResponse } from "next/server";
import {
  clearNaverOauthCookies,
  exchangeNaverCode,
  fetchNaverProfile,
  oauthErrorRedirect,
  readNaverOauthCookies,
  signInNaverUser,
} from "@/lib/auth/oauth";
import { siteUrl } from "@/lib/config";
import { getSessionUser } from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookies = await readNaverOauthCookies();

  try {
    if (!code || !state || !cookies.state || state !== cookies.state) {
      throw new Error("네이버 로그인 요청이 유효하지 않습니다.");
    }
    const accessToken = await exchangeNaverCode(code, state);
    const profile = await fetchNaverProfile(accessToken);
    await signInNaverUser(profile);
    await clearNaverOauthCookies();

    const user = await getSessionUser();
    const next = !user?.profile.role
      ? `/onboarding/role?next=${encodeURIComponent(cookies.next)}`
      : cookies.next;
    return NextResponse.redirect(new URL(next, siteUrl()));
  } catch (error) {
    await clearNaverOauthCookies();
    const message = error instanceof Error ? error.message : "네이버 로그인에 실패했습니다.";
    return NextResponse.redirect(new URL(oauthErrorRedirect(message), siteUrl()));
  }
}
