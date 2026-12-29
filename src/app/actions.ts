"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aiErrorMessage, isAiConfigured } from "@/lib/ai/client";
import { generateEstimate } from "@/lib/ai/estimate";
import { ensureContractDocument, retryContractAnchor, saveContractSignature } from "@/lib/contracts/document";
import { syncEmbeddingsLater } from "@/lib/ai/vector";
import { safeNextPath } from "@/lib/auth/oauth";
import { isDemoMode, isSupabaseConfigured, siteUrl } from "@/lib/config";
import { cancelTossPayment, isTossConfigured } from "@/lib/toss";
import {
  acceptApplication,
  applyToProject,
  approveCompletion,
  assertPaymentStoreReady,
  cancelProject,
  closeProject,
  confirmPayment,
  countEstimatesSince,
  counterAmount,
  createProject,
  createReview,
  getProject,
  getPaymentByContract,
  getRefundablePayment,
  proposeAmount,
  refundPayment,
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
import { toDateInput } from "@/lib/format";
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

/** 실패하면 오류 화면 대신 원래 화면으로 돌아가 메시지를 보여 줍니다. */
async function attempt<T>(backTo: string, work: () => Promise<T> | T): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    const message = error instanceof Error ? error.message : "요청을 처리하지 못했습니다.";
    redirect(`${backTo}${backTo.includes("?") ? "&" : "?"}error=${encodeURIComponent(message)}`);
  }
}

function positiveInt(formData: FormData, name: string, label: string) {
  const value = Number(formData.get(name));
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${label} 1 이상의 정수로 입력해 주세요.`);
  return value;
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
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name }, emailRedirectTo: `${siteUrl()}/auth/callback` },
      });
      if (error) throw new Error(error.message);
      // 이메일 확인이 켜져 있으면 아직 세션이 없습니다.
      if (!data.session) redirect("/login?notice=" + encodeURIComponent("확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요."));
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
  const next = safeNextPath(String(formData.get("next") ?? "/"));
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

export async function oauthAction(provider: "google" | "kakao" | "naver") {
  redirect(`/auth/oauth/${provider}`);
}

export async function chooseRoleAction(formData: FormData) {
  const user = await requireUser();
  const role = String(formData.get("role") ?? "") as Role;
  const next = safeNextPath(String(formData.get("next") ?? "/"));
  if (role !== "client" && role !== "freelancer") {
    redirect("/onboarding/role?error=" + encodeURIComponent("역할을 선택해 주세요."));
  }
  await attempt("/onboarding/role", () => setRole(user.id, role));
  revalidateChrome();
  redirect(next);
}

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  const skills = String(formData.get("skills") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const next = safeNextPath(String(formData.get("next") ?? ""), "/me/profile");
  const back = next === "/me/profile" ? next : `/me/profile?next=${encodeURIComponent(next)}`;
  let avatarUrl = String(formData.get("avatar_url") ?? "").trim() || null;
  let portfolioUrl = String(formData.get("portfolio_url") ?? "").trim() || null;
  const avatar = formData.get("avatar");
  const portfolio = formData.get("portfolio");
  if (avatar instanceof File && avatar.size > 0) {
    avatarUrl = await attempt(back, () => saveUpload(user.id, avatar, "avatar"));
  }
  if (portfolio instanceof File && portfolio.size > 0) {
    portfolioUrl = await attempt(back, () => saveUpload(user.id, portfolio, "portfolio"));
  }
  const patch = {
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
    portfolio_url: portfolioUrl,
    avatar_url: avatarUrl,
  };
  await attempt(back, () => updateProfile(user.id, patch));
  syncEmbeddingsLater();
  revalidatePath("/me/profile");
  revalidateChrome();
  redirect(next);
}

// 모집 기간은 한국 시간 기준으로 시작일 0시부터 마감일이 끝날 때까지입니다.
function recruitDate(formData: FormData, name: string, time: string) {
  const day = String(formData.get(name) ?? "");
  const date = new Date(`${day}T${time}+09:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(date.getTime())) throw new Error("모집 기간을 확인해 주세요.");
  return date.toISOString();
}

function projectInput(formData: FormData) {
  const input = {
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    category: String(formData.get("category") ?? "").trim(),
    skills: String(formData.get("skills") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    budget: positiveInt(formData, "budget", "예산을"),
    duration_days: positiveInt(formData, "duration_days", "예상 기간을"),
    recruit_start_at: recruitDate(formData, "recruit_start_at", "00:00:00"),
    recruit_end_at: recruitDate(formData, "recruit_end_at", "23:59:59"),
  };
  if (!input.title || !input.description || !input.category) throw new Error("필수 항목을 입력해 주세요.");
  if (input.recruit_end_at <= input.recruit_start_at) throw new Error("마감일은 시작일과 같거나 늦어야 합니다.");
  return input;
}

export async function createProjectAction(formData: FormData) {
  const user = await requireUser();
  if (user.profile.role !== "client") redirect("/");
  if (!isClientProfileComplete(user.profile)) {
    redirect("/me/profile?next=/projects/new");
  }
  const project = await attempt("/projects/new", () => {
    const input = projectInput(formData);
    if (new Date(input.recruit_end_at).getTime() <= Date.now()) throw new Error("마감일은 오늘 이후여야 합니다.");
    return createProject(user.id, input);
  });
  syncEmbeddingsLater();
  revalidatePath("/projects");
  redirect(`/projects/${project.id}`);
}

export async function updateProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await attempt(`/projects/${id}/edit`, async () => {
    const input = projectInput(formData);
    const current = await getProject(id, user.id);
    // 날짜를 바꾸지 않았다면 저장된 시각을 유지합니다. 지원자가 있으면 마감일 변경이 막히기 때문입니다.
    for (const key of ["recruit_start_at", "recruit_end_at"] as const) {
      if (current && toDateInput(current[key]) === toDateInput(input[key])) input[key] = current[key];
    }
    await updateProject(user.id, id, input);
  });
  syncEmbeddingsLater();
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}`);
}

export async function deleteProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await attempt(`/projects/${id}`, () => softDeleteProject(user.id, id));
  revalidatePath("/projects");
  redirect("/me/projects");
}

export async function closeProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await attempt(`/projects/${id}`, () => closeProject(user.id, id));
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}`);
}

export async function cancelProjectAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await attempt(`/projects/${id}`, () => cancelProject(user.id, id));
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
  await attempt(`/projects/${projectId}/apply`, () => {
    const cover = String(formData.get("cover_letter") ?? "").trim();
    if (!cover) throw new Error("자기소개를 입력해 주세요.");
    return applyToProject(
      user.id,
      projectId,
      cover,
      positiveInt(formData, "proposed_amount", "예상 단가를"),
      positiveInt(formData, "proposed_days", "예상 기간을"),
    );
  });
  redirect("/me/applications");
}

export async function acceptAction(formData: FormData) {
  const user = await requireUser();
  const applicationId = String(formData.get("application_id"));
  const projectId = String(formData.get("project_id"));
  const result = await attempt(`/projects/${projectId}/applicants`, () =>
    acceptApplication(user.id, applicationId, positiveInt(formData, "agreed_amount", "합의 금액을")),
  );
  const contractId = typeof result === "string" ? result : result.id;
  revalidatePath(`/projects/${projectId}/applicants`);
  redirect(`/contracts/${contractId}`);
}

export async function rejectAction(formData: FormData) {
  const user = await requireUser();
  const back = `/projects/${String(formData.get("project_id"))}/applicants`;
  await attempt(back, () => rejectApplication(user.id, String(formData.get("application_id"))));
  revalidatePath(back);
}

export async function respondAmountAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await attempt(`/contracts/${contractId}`, () => respondAmount(user.id, contractId, String(formData.get("accept")) === "yes"));
  redirect(`/contracts/${contractId}`);
}

export async function counterAmountAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await attempt(`/contracts/${contractId}`, () => counterAmount(user.id, contractId, positiveInt(formData, "counter_amount", "제안 금액을")));
  redirect(`/contracts/${contractId}`);
}

export async function proposeAmountAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await attempt(`/contracts/${contractId}`, () => proposeAmount(user.id, contractId, positiveInt(formData, "amount", "제안 금액을")));
  redirect(`/contracts/${contractId}`);
}

export async function signContractAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await attempt(`/contracts/${contractId}`, async () => {
    await saveContractSignature(user.id, contractId, String(formData.get("signature") ?? ""));
    const signed = await signContract(user.id, contractId);
    if (signed.client_signed_at && signed.freelancer_signed_at) await ensureContractDocument(user.id, contractId);
  });
  redirect(`/contracts/${contractId}`);
}

export async function retryContractAnchorAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await attempt(`/contracts/${contractId}`, () => retryContractAnchor(user.id, contractId));
  redirect(`/contracts/${contractId}`);
}

export async function startPaymentAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  const detail = await getPaymentByContract(user.id, contractId);
  if (!detail) redirect(`/contracts/${contractId}`);
  if (detail.contract.client_id !== user.id) redirect(`/contracts/${contractId}`);
  if (!isTossConfigured()) {
    await attempt(`/contracts/${contractId}`, () =>
      confirmPayment(user.id, detail.payment.order_id, detail.payment.amount, `demo-${Date.now()}`),
    );
    redirect(`/payments/success?orderId=${detail.payment.order_id}&amount=${detail.payment.amount}&demo=1`);
  }
  redirect(`/payments/${contractId}`);
}

export async function deliveryAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await attempt(`/contracts/${contractId}`, () => {
    const url = String(formData.get("delivery_url") ?? "").trim();
    if (url && !/^https?:\/\//i.test(url)) throw new Error("결과물 URL은 http:// 또는 https://로 시작해야 합니다.");
    return requestDelivery(user.id, contractId, String(formData.get("delivery_note") ?? ""), url);
  });
  redirect(`/contracts/${contractId}`);
}

export async function refundAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  const reason = String(formData.get("reason") ?? "").trim() || "의뢰인 요청으로 환불";
  await attempt(`/contracts/${contractId}`, async () => {
    // 권한과 상태를 먼저 확인합니다. PG 취소는 되돌릴 수 없습니다.
    const payment = await getRefundablePayment(user.id, contractId);
    assertPaymentStoreReady();
    if (payment.payment_key && !payment.payment_key.startsWith("demo-")) {
      if (!isTossConfigured()) throw new Error("PG 키가 없어 환불을 요청할 수 없습니다.");
      await cancelTossPayment(payment.payment_key, reason);
    }
    await refundPayment(user.id, contractId, reason);
  });
  redirect(`/contracts/${contractId}`);
}

export async function approveAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  await attempt(`/contracts/${contractId}`, () => approveCompletion(user.id, contractId));
  redirect(`/contracts/${contractId}`);
}

export async function reviewAction(formData: FormData) {
  const user = await requireUser();
  const contractId = String(formData.get("contract_id"));
  const tags = formData.getAll("tags").map(String);
  await attempt(`/reviews/new/${contractId}`, () => {
    const rating = positiveInt(formData, "rating", "별점을");
    const content = String(formData.get("content") ?? "").trim();
    if (rating > 5 || !content) throw new Error("별점(1~5)과 리뷰 내용을 입력해 주세요.");
    return createReview(user.id, contractId, rating, content, tags);
  });
  redirect(`/contracts/${contractId}`);
}

export async function bookmarkAction(formData: FormData) {
  const user = await requireUser();
  const projectId = String(formData.get("project_id"));
  if (user.profile.role !== "freelancer") redirect(`/projects/${projectId}`);
  await attempt(`/projects/${projectId}`, () => toggleBookmark(user.id, projectId));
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

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const UPLOAD_TYPES: Record<"avatar" | "portfolio", Record<string, string>> = {
  avatar: IMAGE_TYPES,
  portfolio: { ...IMAGE_TYPES, "application/pdf": "pdf" },
};

async function saveUpload(userId: string, file: File, kind: "avatar" | "portfolio") {
  // 확장자는 파일 이름이 아니라 허용한 형식에서 정합니다.
  const ext = UPLOAD_TYPES[kind][file.type];
  if (!ext) throw new Error(kind === "avatar" ? "JPG, PNG, WebP 이미지만 올릴 수 있습니다." : "JPG, PNG, WebP, PDF 파일만 올릴 수 있습니다.");
  if (file.size > 4 * 1024 * 1024) throw new Error("파일은 4MB까지 올릴 수 있습니다.");
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const path = `${userId}/${kind}.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (error) throw new Error(error.message);
    return supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  }
  const { mkdirSync, writeFileSync } = await import("node:fs");
  const path = await import("node:path");
  const dir = path.join(process.cwd(), ".data", "uploads", userId);
  mkdirSync(dir, { recursive: true });
  const filename = `${kind}.${ext}`;
  writeFileSync(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));
  return `/api/uploads/${userId}/${filename}`;
}

export type EstimateFormState = { error: string | null; prompt: string };

const ESTIMATES_PER_DAY = 20;

export async function estimateAction(_state: EstimateFormState, formData: FormData): Promise<EstimateFormState> {
  const user = await requireUser();
  const prompt = String(formData.get("prompt") ?? "").trim();
  const projectId = String(formData.get("project_id") ?? "") || null;
  const fail = (error: string) => ({ error, prompt });

  if (user.profile.role !== "client") return fail("의뢰인만 AI 단가 분석을 사용할 수 있습니다.");
  if (prompt.length < 10) return fail("프로젝트 설명을 10자 이상 입력해 주세요.");
  if (prompt.length > 4000) return fail("프로젝트 설명은 4,000자까지 입력할 수 있습니다.");
  if (projectId && (await getProject(projectId, user.id))?.client_id !== user.id) return fail("내 프로젝트만 분석할 수 있습니다.");

  if (isAiConfigured()) {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    if ((await countEstimatesSince(user.id, dayAgo)) >= ESTIMATES_PER_DAY) {
      return fail(`AI 단가 분석은 하루 ${ESTIMATES_PER_DAY}회까지 사용할 수 있습니다.`);
    }
  }

  let result: Awaited<ReturnType<typeof generateEstimate>>;
  try {
    result = await generateEstimate(prompt, { projectId });
  } catch (error) {
    return fail(aiErrorMessage(error));
  }
  const saved = await saveEstimate({
    id: crypto.randomUUID(),
    project_id: projectId,
    user_id: user.id,
    prompt,
    ...result,
    created_at: new Date().toISOString(),
  });
  redirect(`/ai-estimate/${saved.id}`);
}
export async function applyBudgetAction(formData: FormData) {
  const user = await requireUser();
  const projectId = String(formData.get("project_id"));
  const amount = Number(formData.get("amount"));
  await attempt(`/projects/${projectId}/edit`, () => {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error("반영할 예산이 올바르지 않습니다.");
    return updateProject(user.id, projectId, { budget: amount });
  });
  redirect(`/projects/${projectId}/edit`);
}
