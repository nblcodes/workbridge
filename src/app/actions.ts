"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateEstimate } from "@/lib/ai/estimate";
import { isDemoMode, isSupabaseConfigured, siteUrl } from "@/lib/config";
import {
  acceptApplication,
  applyToProject,
  approveCompletion,
  cancelProject,
  closeProject,
  confirmPayment,
  createProject,
  createReview,
  getPaymentByContract,
  isClientProfileComplete,
  isFreelancerProfileComplete,
  markAllRead,
  markRead,
  rejectApplication,
  requestDelivery,
  respondAmount,
  saveEstimate,
  setRole,
  signContract,
  softDeleteProject,
  toggleBookmark,
  updateProfile,
  updateProject,
} from "@/lib/data";
import { demoSignIn, demoSignUp } from "@/lib/demo/store";
import { clearDemoSession, getSessionUser, requireUser, setDemoSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

function isNextRedirect(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
  );
}

function revalidateChrome() {
  revalidatePath("/", "layout");
}

export async function signUpAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!email || password.length < 6 || !name) {
    redirect("/signup?error=" + encodeURIComponent("이름, 이메일, 6자 이상 비밀번호를 입력해 주세요."));
  }

  try {
    if (isDemoMode()) {
      const id = demoSignUp(email, password, name);
      await setDemoSession(id);
    } else {
      const supabase = await createClient();
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      });
      if (error) throw new Error(error.message);
    }
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect("/signup?error=" + encodeURIComponent(error instanceof Error ? error.message : "회원가입에 실패했습니다."));
  }
  revalidateChrome();
  redirect("/onboarding/role");
}

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/") || "/";
  try {
    if (isDemoMode()) {
      const id = demoSignIn(email, password);
      await setDemoSession(id);
    } else {
      const supabase = await createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    }
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect("/login?error=" + encodeURIComponent(error instanceof Error ? error.message : "로그인에 실패했습니다."));
  }
  revalidateChrome();
  const user = await getSessionUser();
  if (user && !user.profile.role) redirect(`/onboarding/role?next=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function signOutAction() {
  if (isDemoMode()) {
    await clearDemoSession();
  } else {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidateChrome();
  redirect("/");
}

export async function oauthAction(provider: "google" | "kakao") {
  if (!isSupabaseConfigured()) {
    redirect("/login?error=" + encodeURIComponent("소셜 로그인은 Supabase Auth 설정 후 사용할 수 있습니다."));
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${siteUrl()}/auth/callback` },
  });
  if (error || !data.url) {
    redirect("/login?error=" + encodeURIComponent(error?.message ?? "소셜 로그인을 시작하지 못했습니다."));
  }
  redirect(data.url);
}

export async function chooseRoleAction(formData: FormData) {
  const user = await requireUser();
  const role = String(formData.get("role") ?? "") as Role;
  const next = String(formData.get("next") ?? "/") || "/";
  if (role !== "client" && role !== "freelancer") {
    redirect("/onboarding/role?error=" + encodeURIComponent("역할을 선택해 주세요."));
  }
  await setRole(user.id, role);
  revalidateChrome();
  redirect(next);
}

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  const skills = String(formData.get("skills") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  let avatarUrl = String(formData.get("avatar_url") ?? "").trim() || user.profile.avatar_url;
  const avatar = formData.get("avatar");
  if (avatar instanceof File && avatar.size > 0 && isSupabaseConfigured()) {
    const supabase = await createClient();
    const ext = avatar.name.split(".").pop() || "png";
    const path = `${user.id}/avatar.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, avatar, { upsert: true });
    if (error) throw new Error(error.message);
    avatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  }
  await updateProfile(user.id, {
    name: String(formData.get("name") ?? "").trim() || null,
    bio: String(formData.get("bio") ?? "").trim() || null,
    company_name: String(formData.get("company_name") ?? "").trim() || null,
    business_field:
      String(formData.get("business_field") ?? "").trim() === "기타"
        ? String(formData.get("business_field_other") ?? "").trim() || "기타"
        : String(formData.get("business_field") ?? "").trim() || null,
    website: String(formData.get("website") ?? "").trim() || null,
    category: String(formData.get("category") ?? "").trim() || null,
    skills,
    career_years: formData.get("career_years") ? Number(formData.get("career_years")) : null,
    hourly_rate: formData.get("hourly_rate") ? Number(formData.get("hourly_rate")) : null,
    portfolio_url: String(formData.get("portfolio_url") ?? "").trim() || null,
    avatar_url: avatarUrl,
  });
  const next = String(formData.get("next") ?? "/me/profile");
  revalidatePath("/me/profile");
  revalidateChrome();
  redirect(next);
}

function projectInput(formData: FormData) {
  return {
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    category: String(formData.get("category") ?? "").trim(),
    skills: String(formData.get("skills") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    budget: Number(formData.get("budget") ?? 0),
    duration_days: Number(formData.get("duration_days") ?? 30),
    recruit_start_at: new Date(String(formData.get("recruit_start_at"))).toISOString(),
    recruit_end_at: new Date(String(formData.get("recruit_end_at"))).toISOString(),
  };
}

export async function createProjectAction(formData: FormData) {
  const user = await requireUser();
  if (user.profile.role !== "client") redirect("/");
  if (!isClientProfileComplete(user.profile)) {
    redirect("/me/profile?next=/projects/new");
  }
  const input = projectInput(formData);
  if (!input.title || !input.description || !input.category) {
    redirect("/projects/new?error=" + encodeURIComponent("필수 항목을 입력해 주세요."));
  }
  const project = await createProject(user.id, input);
  revalidatePath("/projects");
  redirect(`/projects/${project.id}`);
}

export async function updateProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  try {
    await updateProject(user.id, id, projectInput(formData));
  } catch (error) {
    redirect(`/projects/${id}/edit?error=` + encodeURIComponent(error instanceof Error ? error.message : "수정 실패"));
  }
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}`);
}

export async function deleteProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await softDeleteProject(user.id, id);
  revalidatePath("/projects");
  redirect("/me/projects");
}

export async function closeProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await closeProject(user.id, id);
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}`);
}

export async function cancelProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await cancelProject(user.id, id);
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}`);
}

export async function applyAction(formData: FormData) {
  const user = await requireUser();
  const projectId = String(formData.get("project_id"));
  if (user.profile.role !== "freelancer") redirect(`/projects/${projectId}`);
  if (!isFreelancerProfileComplete(user.profile)) {
    redirect(`/me/profile?next=/projects/${projectId}/apply`);
  }
  try {
    await applyToProject(
      user.id,
      projectId,
      String(formData.get("cover_letter") ?? ""),
      Number(formData.get("proposed_amount") ?? 0),
      Number(formData.get("proposed_days") ?? 0),
    );
  } catch (error) {
    redirect(`/projects/${projectId}/apply?error=` + encodeURIComponent(error instanceof Error ? error.message : "지원 실패"));
  }
  redirect("/me/applications");
}

export async function acceptAction(formData: FormData) {
  const user = await requireUser();
  const applicationId = String(formData.get("application_id"));
  const projectId = String(formData.get("project_id"));
  const amount = Number(formData.get("agreed_amount") ?? 0);
  const result = await acceptApplication(user.id, applicationId, amount);
  const contractId = typeof result === "string" ? result : result.id;
  revalidatePath(`/projects/${projectId}/applicants`);
  redirect(`/contracts/${contractId}`);
}

export async function rejectAction(formData: FormData) {
  const user = await requireUser();
  await rejectApplication(user.id, String(formData.get("application_id")));
  revalidatePath(`/projects/${formData.get("project_id")}/applicants`);
}

export async function respondAmountAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await respondAmount(user.id, contractId, String(formData.get("accept")) === "yes");
  redirect(`/contracts/${contractId}`);
}

export async function signContractAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await signContract(user.id, contractId);
  redirect(`/contracts/${contractId}`);
}

export async function startPaymentAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  const detail = await getPaymentByContract(user.id, contractId);
  if (!detail) redirect(`/contracts/${contractId}`);
  if (detail.contract.client_id !== user.id) redirect(`/contracts/${contractId}`);
  if (isDemoMode() || !process.env.TOSS_SECRET_KEY || !process.env.NEXT_TOSS_CLIENT_KEY) {
    await confirmPayment(user.id, detail.payment.order_id, detail.payment.amount, `demo-${Date.now()}`);
    redirect(`/payments/success?orderId=${detail.payment.order_id}&amount=${detail.payment.amount}&demo=1`);
  }
  redirect(`/payments/${contractId}`);
}

export async function deliveryAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await requestDelivery(user.id, contractId);
  redirect(`/contracts/${contractId}`);
}

export async function approveAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await approveCompletion(user.id, contractId);
  redirect(`/contracts/${contractId}`);
}

export async function reviewAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  const tags = formData.getAll("tags").map(String);
  try {
    await createReview(
      user.id,
      contractId,
      Number(formData.get("rating") ?? 0),
      String(formData.get("content") ?? ""),
      tags,
    );
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect(
      `/reviews/new/${contractId}?error=` +
        encodeURIComponent(error instanceof Error ? error.message : "리뷰를 저장하지 못했습니다."),
    );
  }
  redirect(`/contracts/${contractId}`);
}

export async function bookmarkAction(formData: FormData) {
  const user = await requireUser();
  const projectId = String(formData.get("project_id"));
  await toggleBookmark(user.id, projectId);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/me/bookmarks");
}

export async function readNotificationAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  const item = await markRead(user.id, id);
  revalidateChrome();
  redirect(item?.href || "/notifications");
}

export async function readAllNotificationsAction() {
  const user = await requireUser();
  await markAllRead(user.id);
  revalidatePath("/notifications");
  revalidateChrome();
}

export async function estimateAction(formData: FormData) {
  const user = await requireUser();
  const prompt = String(formData.get("prompt") ?? "").trim();
  const projectId = String(formData.get("project_id") ?? "") || null;
  if (!prompt) redirect("/ai-estimate?error=" + encodeURIComponent("프로젝트 설명을 입력해 주세요."));
  try {
    const result = await generateEstimate(prompt);
    const saved = await saveEstimate({
      id: crypto.randomUUID(),
      project_id: projectId,
      user_id: user.id,
      prompt,
      items: result.items,
      total_amount: result.total_amount,
      created_at: new Date().toISOString(),
    });
    redirect(`/ai-estimate/${saved.id}`);
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    redirect("/ai-estimate?error=" + encodeURIComponent(error instanceof Error ? error.message : "분석에 실패했습니다."));
  }
}

export async function applyBudgetAction(formData: FormData) {
  const user = await requireUser();
  const projectId = String(formData.get("project_id"));
  const amount = Number(formData.get("amount"));
  await updateProject(user.id, projectId, { budget: amount });
  redirect(`/projects/${projectId}/edit`);
}
