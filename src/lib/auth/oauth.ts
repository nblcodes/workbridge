import "server-only";

import { cookies } from "next/headers";
import { isDemoMode, isSupabaseConfigured, siteUrl } from "@/lib/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const OAUTH_PROVIDERS = ["google", "kakao", "naver"] as const;
export type OauthProvider = (typeof OAUTH_PROVIDERS)[number];

const NAVER_STATE_COOKIE = "wb_naver_oauth_state";
const OAUTH_NEXT_COOKIE = "wb_oauth_next";

export function isOauthProvider(value: string): value is OauthProvider {
  return OAUTH_PROVIDERS.includes(value as OauthProvider);
}

export function safeNextPath(value: string | null | undefined, fallback = "/") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

export function oauthStartPath(provider: OauthProvider, next?: string) {
  const params = new URLSearchParams();
  if (next && next !== "/") params.set("next", next);
  const query = params.toString();
  return query ? `/auth/oauth/${provider}?${query}` : `/auth/oauth/${provider}`;
}

function loginError(message: string) {
  return `/login?error=${encodeURIComponent(message)}`;
}

export function oauthUnavailableMessage() {
  if (isDemoMode() || !isSupabaseConfigured()) {
    return "소셜 로그인은 Supabase Auth 설정 후 사용할 수 있습니다.";
  }
  return null;
}

export async function startSupabaseOauth(provider: "google" | "kakao" | string, next: string) {
  const supabase = await createClient();
  const redirectTo = `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: provider as "google",
    options: { redirectTo },
  });
  if (error || !data.url) {
    throw new Error(error?.message ?? "소셜 로그인을 시작하지 못했습니다.");
  }
  return data.url;
}

export function naverProviderId() {
  return process.env.SUPABASE_NAVER_PROVIDER?.trim() || "";
}

export function isNaverConfigured() {
  return Boolean(
    naverProviderId() ||
      (process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY),
  );
}

export async function startNaverOauth(next: string) {
  const customProvider = naverProviderId();
  if (customProvider) {
    return startSupabaseOauth(customProvider, next);
  }

  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;
  if (!clientId || !clientSecret || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("네이버 로그인은 NAVER_CLIENT_ID, NAVER_CLIENT_SECRET, SUPABASE_SERVICE_ROLE_KEY 설정 후 사용할 수 있습니다.");
  }

  const state = crypto.randomUUID();
  const cookieStore = await cookies();
  cookieStore.set(NAVER_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });
  cookieStore.set(OAUTH_NEXT_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: `${siteUrl()}/auth/callback/naver`,
    state,
  });
  return `https://nid.naver.com/oauth2.0/authorize?${params}`;
}

export async function readNaverOauthCookies() {
  const cookieStore = await cookies();
  return {
    state: cookieStore.get(NAVER_STATE_COOKIE)?.value ?? "",
    next: safeNextPath(cookieStore.get(OAUTH_NEXT_COOKIE)?.value, "/"),
  };
}

export async function clearNaverOauthCookies() {
  const cookieStore = await cookies();
  cookieStore.delete(NAVER_STATE_COOKIE);
  cookieStore.delete(OAUTH_NEXT_COOKIE);
}

export async function exchangeNaverCode(code: string, state: string) {
  const params = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: process.env.NAVER_CLIENT_ID ?? "",
    client_secret: process.env.NAVER_CLIENT_SECRET ?? "",
    code,
    state,
  });
  const response = await fetch(`https://nid.naver.com/oauth2.0/token?${params}`, { method: "POST" });
  const data = (await response.json()) as { access_token?: string; error?: string; error_description?: string };
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || "네이버 토큰을 받지 못했습니다.");
  }
  return data.access_token;
}

export async function fetchNaverProfile(accessToken: string) {
  const response = await fetch("https://openapi.naver.com/v1/nid/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = (await response.json()) as {
    resultcode?: string;
    message?: string;
    response?: { id?: string; email?: string; name?: string; nickname?: string; profile_image?: string };
  };
  if (!response.ok || data.resultcode !== "00" || !data.response) {
    throw new Error(data.message || "네이버 사용자 정보를 가져오지 못했습니다.");
  }
  const email = data.response.email?.trim();
  if (!email) {
    throw new Error("네이버 계정 이메일 제공에 동의해 주세요.");
  }
  return {
    email,
    name: data.response.name || data.response.nickname || email.split("@")[0],
    avatarUrl: data.response.profile_image || null,
    naverId: data.response.id || null,
  };
}

export async function signInNaverUser(profile: { email: string; name: string; avatarUrl: string | null; naverId: string | null }) {
  const admin = createAdminClient();
  const metadata = {
    name: profile.name,
    full_name: profile.name,
    avatar_url: profile.avatarUrl,
    picture: profile.avatarUrl,
    provider: "naver",
    naver_id: profile.naverId,
  };

  const created = await admin.auth.admin.createUser({
    email: profile.email,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (created.error && !/already|registered|exists/i.test(created.error.message)) {
    throw new Error(created.error.message);
  }

  const link = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: profile.email,
  });
  const tokenHash = link.data.properties?.hashed_token;
  if (link.error || !tokenHash) {
    throw new Error(link.error?.message ?? "네이버 로그인 세션을 만들지 못했습니다.");
  }

  const supabase = await createClient();
  const verified = await supabase.auth.verifyOtp({
    type: "magiclink",
    token_hash: tokenHash,
  });
  if (verified.error) {
    const fallback = await supabase.auth.verifyOtp({
      type: "email",
      token_hash: tokenHash,
    });
    if (fallback.error) throw new Error(fallback.error.message);
  }
}

export function oauthErrorRedirect(message: string) {
  return loginError(message);
}
