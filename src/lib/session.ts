import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { demoGetUserById } from "@/lib/demo/store";
import { PROFILE_COLUMNS } from "@/lib/supabase/data";
import { createClient } from "@/lib/supabase/server";
import type { Profile, SessionUser } from "@/lib/types";

const DEMO_COOKIE = "wb_demo_session";

export async function getSessionUser(): Promise<SessionUser | null> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const id = cookieStore.get(DEMO_COOKIE)?.value;
    if (!id) return null;
    return demoGetUserById(id);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", user.id).maybeSingle();
  if (error) throw new Error(error.message);
  const profile = data as unknown as Omit<Profile, "email"> | null;
  if (!profile) {
    return {
      id: user.id,
      email: user.email ?? "",
      profile: {
        id: user.id,
        role: null,
        name: (user.user_metadata?.name as string | undefined) ?? null,
        email: user.email ?? null,
        avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
        bio: null,
        company_name: null,
        business_field: null,
        website: null,
        category: null,
        skills: [],
        career_years: null,
        hourly_rate: null,
        portfolio_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } satisfies Profile,
    };
  }

  return {
    id: user.id,
    email: user.email ?? "",
    profile: { ...profile, email: user.email ?? null, skills: profile.skills ?? [] },
  };
}

export async function setDemoSession(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearDemoSession() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE);
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
