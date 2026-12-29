import "server-only";

import { PAGE_SIZE } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AiEstimate,
  Application,
  Contract,
  Payment,
  Profile,
  Project,
  ProjectListItem,
  ProjectQuery,
  Review,
} from "@/lib/types";

async function sb() {
  return createClient();
}

// 이메일은 API 역할에 SELECT 권한이 없으므로 profiles에는 "*"를 쓰지 않습니다.
export const PROFILE_COLUMNS =
  "id,role,name,avatar_url,bio,company_name,business_field,website,category,skills,career_years,hourly_rate,portfolio_url,created_at,updated_at";

// 거래 상태는 DB 함수로만 바꿉니다. 상태 변경, 부수 효과, 알림이 한 트랜잭션으로 처리됩니다.
async function rpc<T = null>(name: string, params?: Record<string, unknown>) {
  const supabase = await sb();
  const { data, error } = await supabase.rpc(name, params);
  if (error) throw new Error(error.message);
  return data as T;
}

function sync() {
  return rpc("sync_project_lifecycle");
}

function asProfile(row: Omit<Profile, "email"> & { email?: string | null }): Profile {
  return { ...row, email: row.email ?? null, skills: row.skills ?? [] };
}
async function decorate(projects: Project[], viewerId?: string | null): Promise<ProjectListItem[]> {
  if (!projects.length) return [];
  const supabase = await sb();
  const ids = projects.map((item) => item.id);
  const clientIds = [...new Set(projects.map((item) => item.client_id))];
  const [profiles, stats, mine] = await Promise.all([
    supabase.from("profiles").select("id,name,company_name").in("id", clientIds),
    rpc<{ project_id: string; applicant_count: number; bookmark_count: number }[]>("project_list_stats", { p_project_ids: ids }),
    viewerId
      ? supabase.from("bookmarks").select("project_id").eq("user_id", viewerId).in("project_id", ids)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const error = profiles.error ?? mine.error;
  if (error) throw new Error(error.message);

  const clientById = new Map((profiles.data ?? []).map((item) => [item.id, item]));
  const statById = new Map((stats ?? []).map((item) => [item.project_id, item]));
  const bookmarked = new Set((mine.data ?? []).map((item) => item.project_id));
  return projects.map((project) => {
    const client = clientById.get(project.client_id);
    const stat = statById.get(project.id);
    return {
      ...project,
      skills: project.skills ?? [],
      client_name: client?.name ?? null,
      client_company: client?.company_name ?? null,
      applicant_count: stat?.applicant_count ?? 0,
      bookmark_count: stat?.bookmark_count ?? 0,
      bookmarked: bookmarked.has(project.id),
    };
  });
}
export async function sbListProjects(query: ProjectQuery, viewerId?: string | null) {
  await sync();
  const supabase = await sb();
  const page = Math.max(1, query.page ?? 1);
  let request = supabase.from("projects").select("*", { count: "exact" }).is("deleted_at", null);
  if (query.q) {
    const q = query.q.replaceAll(",", " ");
    if (query.searchType === "title") request = request.ilike("title", `%${q}%`);
    else if (query.searchType === "description") request = request.ilike("description", `%${q}%`);
    else if (query.searchType === "skill") request = request.contains("skills", [query.q]);
    else request = request.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  }
  if (query.category) request = request.eq("category", query.category);
  if (query.skill) request = request.contains("skills", [query.skill]);
  if (query.budgetMin) request = request.gte("budget", query.budgetMin);
  if (query.budgetMax) request = request.lte("budget", query.budgetMax);
  if (query.deadline) request = request.lte("recruit_end_at", `${query.deadline}T23:59:59+09:00`);
  if (query.recruit === "scheduled") request = request.eq("status", "scheduled");
  else if (query.recruit === "recruiting") request = request.eq("status", "recruiting");
  else if (query.recruit === "closed") request = request.not("status", "in", "(scheduled,recruiting)");
  if (query.sort === "deadline") request = request.order("recruit_end_at", { ascending: true });
  else if (query.sort === "budget") request = request.order("budget", { ascending: false });
  else request = request.order("created_at", { ascending: false });

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await request.range(from, from + PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Project[];
  return { items: await decorate(rows, viewerId), total: count ?? rows.length, page, pageSize: PAGE_SIZE };
}

export async function sbGetProject(id: string, viewerId?: string | null) {
  await sync();
  const supabase = await sb();
  const { data } = await supabase.from("projects").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
  if (!data) return null;
  const [item] = await decorate([data as Project], viewerId);
  return item;
}

export async function sbListRecent(options: { limit: number; recruitingOnly: boolean }, viewerId?: string | null) {
  await sync();
  const supabase = await sb();
  let request = supabase.from("projects").select("*").is("deleted_at", null);
  if (options.recruitingOnly) request = request.eq("status", "recruiting");
  const { data, error } = await request.order("created_at", { ascending: false }).limit(options.limit);
  if (error) throw new Error(error.message);
  return decorate((data ?? []) as Project[], viewerId);
}

export async function sbGetProjectsByIds(ids: string[], viewerId?: string | null) {
  await sync();
  const supabase = await sb();
  const { data, error } = await supabase.from("projects").select("*").in("id", ids).is("deleted_at", null);
  if (error) throw new Error(error.message);
  return decorate((data ?? []) as Project[], viewerId);
}

export async function sbRecommended(projectId: string, viewerId?: string | null) {
  const current = await sbGetProject(projectId, viewerId);
  if (!current) return [];
  const supabase = await sb();
  const { data } = await supabase
    .from("projects")
    .select("*")
    .is("deleted_at", null)
    .neq("id", projectId)
    .order("created_at", { ascending: false })
    .limit(20);
  const ranked = ((data ?? []) as Project[])
    .filter((item) => item.category === current.category || item.skills.some((skill) => current.skills.includes(skill)))
    .slice(0, 3);
  return decorate(ranked, viewerId);
}

export async function sbCreateProject(userId: string, input: Omit<Project, "id" | "client_id" | "status" | "deleted_at" | "created_at">) {
  const supabase = await sb();
  const status = new Date(input.recruit_start_at).getTime() > Date.now() ? "scheduled" : "recruiting";
  const { data, error } = await supabase
    .from("projects")
    .insert({ ...input, client_id: userId, status })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Project;
}

export async function sbUpdateProject(userId: string, projectId: string, input: Partial<Project>) {
  const current = await sbGetProject(projectId, userId);
  if (!current || current.client_id !== userId) throw new Error("수정 권한이 없습니다.");
  if (!["scheduled", "recruiting", "closed"].includes(current.status)) {
    throw new Error("모집 단계에서만 프로젝트를 수정할 수 있습니다.");
  }
  // 지원자가 있을 때의 예산/마감일 변경은 projects_guard_terms 트리거가 막습니다.
  const supabase = await sb();
  const { data, error } = await supabase.from("projects").update(input).eq("id", projectId).eq("client_id", userId).select("*").single();
  if (error) throw new Error(error.message);
  return data as Project;
}

export async function sbSoftDeleteProject(projectId: string) {
  await rpc("delete_project", { p_project_id: projectId });
}

export async function sbCloseProject(projectId: string) {
  await rpc("close_project", { p_project_id: projectId });
}

export async function sbCancelProject(projectId: string) {
  await rpc("cancel_project", { p_project_id: projectId });
}

export async function sbApply(projectId: string, cover: string, amount: number, days: number) {
  await sync();
  return rpc<Application>("apply_to_project", {
    p_project_id: projectId,
    p_cover_letter: cover,
    p_amount: Math.round(amount),
    p_days: Math.round(days),
  });
}

export async function sbListApplicants(userId: string, projectId: string) {
  const project = await sbGetProject(projectId, userId);
  if (!project || project.client_id !== userId) throw new Error("지원자 목록을 볼 권한이 없습니다.");
  const supabase = await sb();
  const { data, error } = await supabase
    .from("applications")
    .select(`*, freelancer:profiles!applications_freelancer_id_fkey(${PROFILE_COLUMNS})`)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as (Application & { freelancer: Profile | null })[]).map((row) => ({
    ...row,
    freelancer: row.freelancer ? asProfile(row.freelancer) : null,
  }));
}

export async function sbMyApplications(userId: string) {
  const supabase = await sb();
  const { data, error } = await supabase
    .from("applications")
    .select("*, project:projects!applications_project_id_fkey(*)")
    .eq("freelancer_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as (Application & { project: Project | null })[];
}
export async function sbMyProjects(userId: string) {
  const supabase = await sb();
  const { data } = await supabase.from("projects").select("*").eq("client_id", userId).is("deleted_at", null).order("created_at", { ascending: false });
  return decorate((data ?? []) as Project[], userId);
}

export async function sbAcceptApplication(applicationId: string, agreedAmount: number) {
  await sync();
  return rpc<string>("accept_application", { p_application_id: applicationId, p_amount: Math.round(agreedAmount) });
}

export async function sbRejectApplication(applicationId: string) {
  await rpc("reject_application", { p_application_id: applicationId });
}

export async function sbRespondAmount(contractId: string, accept: boolean) {
  await rpc("respond_contract_amount", { p_contract_id: contractId, p_accept: accept });
}

export async function sbCounterAmount(contractId: string, amount: number) {
  await rpc("counter_contract_amount", { p_contract_id: contractId, p_amount: Math.round(amount) });
}

export async function sbProposeAmount(contractId: string, amount: number) {
  await rpc("propose_contract_amount", { p_contract_id: contractId, p_amount: Math.round(amount) });
}

export async function sbSignContract(contractId: string) {
  return rpc<Contract>("sign_contract", { p_contract_id: contractId });
}

export async function sbGetContract(userId: string, contractId: string) {
  const supabase = await sb();
  const { data, error } = await supabase
    .from("contracts")
    .select(
      `*,
      project:projects!contracts_project_client_fkey(*),
      client:profiles!contracts_client_id_fkey(${PROFILE_COLUMNS}),
      freelancer:profiles!contracts_freelancer_id_fkey(${PROFILE_COLUMNS}),
      payment:payments!payments_contract_fkey(*)`,
    )
    .eq("id", contractId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as Contract & {
    project: Project | null;
    client: Profile | null;
    freelancer: Profile | null;
    payment: Payment | Payment[] | null;
  };
  if (row.client_id !== userId && row.freelancer_id !== userId) return null;
  return {
    ...row,
    client: row.client ? asProfile(row.client) : null,
    freelancer: row.freelancer ? asProfile(row.freelancer) : null,
    // 복합 FK라 PostgREST 버전에 따라 1:1이 배열로 올 수 있습니다.
    payment: Array.isArray(row.payment) ? (row.payment[0] ?? null) : row.payment,
  };
}

export async function sbListContracts(userId: string) {
  const supabase = await sb();
  const { data, error } = await supabase
    .from("contracts")
    .select("*, project:projects!contracts_project_client_fkey(*)")
    .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as (Contract & { project: Project | null })[];
}

export async function sbGetPaymentByOrderId(userId: string, orderId: string) {
  const supabase = await sb();
  const { data: payment } = await supabase.from("payments").select("contract_id").eq("order_id", orderId).maybeSingle();
  if (!payment) return null;
  return sbGetPaymentByContract(userId, payment.contract_id);
}

export async function sbGetPaymentByContract(userId: string, contractId: string) {
  const detail = await sbGetContract(userId, contractId);
  if (!detail?.payment) return null;
  return { payment: detail.payment, contract: detail, project: detail.project };
}

// 결제 확정과 환불은 service_role 전용입니다. PG 검증을 마친 서버 코드에서만 호출하세요.
export async function sbFindPaymentByOrderId(orderId: string) {
  const { data, error } = await createAdminClient().from("payments").select("*").eq("order_id", orderId).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Payment | null;
}

export async function sbConfirmPayment(orderId: string, amount: number, paymentKey: string) {
  const { data, error } = await createAdminClient().rpc("confirm_payment", {
    p_order_id: orderId,
    p_amount: amount,
    p_payment_key: paymentKey,
  });
  if (error) throw new Error(error.message);
  return data as Payment;
}

export async function sbRefundPayment(orderId: string, reason: string) {
  const { data, error } = await createAdminClient().rpc("refund_payment", { p_order_id: orderId, p_reason: reason });
  if (error) throw new Error(error.message);
  return data as Payment;
}

export async function sbListPayments() {
  // RLS가 결제자와 해당 계약의 프리랜서에게만 행을 보여 줍니다.
  const supabase = await sb();
  const { data, error } = await supabase.from("payments").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Payment[];
}

export async function sbRequestDelivery(contractId: string, note: string, url: string) {
  await rpc("request_delivery", { p_contract_id: contractId, p_note: note, p_url: url });
}

export async function sbApproveCompletion(contractId: string) {
  await rpc("approve_completion", { p_contract_id: contractId });
}

export async function sbCreateReview(contractId: string, rating: number, content: string, tags: string[]) {
  return rpc<Review>("create_review", { p_contract_id: contractId, p_rating: rating, p_content: content, p_tags: tags });
}
export async function sbReviewsFor(userId: string) {
  const supabase = await sb();
  const { data } = await supabase.from("reviews").select("*").eq("reviewee_id", userId).order("created_at", { ascending: false });
  return (data ?? []) as Review[];
}

export async function sbHasReviewed(userId: string, contractId: string) {
  const supabase = await sb();
  const { data } = await supabase
    .from("reviews")
    .select("id")
    .eq("contract_id", contractId)
    .eq("reviewer_id", userId)
    .maybeSingle();
  return Boolean(data);
}

export async function sbAverageRating(userId: string) {
  const rows = await sbReviewsFor(userId);
  if (!rows.length) return 0;
  return rows.reduce((sum, item) => sum + item.rating, 0) / rows.length;
}

export async function sbToggleBookmark(userId: string, projectId: string) {
  const supabase = await sb();
  const { data } = await supabase.from("bookmarks").select("*").eq("user_id", userId).eq("project_id", projectId).maybeSingle();
  if (data) {
    await supabase.from("bookmarks").delete().eq("user_id", userId).eq("project_id", projectId);
    return false;
  }
  await supabase.from("bookmarks").insert({ user_id: userId, project_id: projectId });
  return true;
}

export async function sbListBookmarks(userId: string) {
  const supabase = await sb();
  const { data } = await supabase.from("bookmarks").select("project_id").eq("user_id", userId);
  const ids = (data ?? []).map((item) => item.project_id);
  if (!ids.length) return [];
  const { data: projects } = await supabase.from("projects").select("*").in("id", ids).is("deleted_at", null);
  return decorate((projects ?? []) as Project[], userId);
}

export async function sbListNotifications(userId: string) {
  const supabase = await sb();
  const { data } = await supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false });
  return data ?? [];
}

export async function sbUnreadCount(userId: string) {
  const supabase = await sb();
  const { count } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}

export async function sbMarkRead(userId: string, notificationId: string) {
  const supabase = await sb();
  const { data } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", userId)
    .select("*")
    .maybeSingle();
  return data;
}

export async function sbMarkAllRead(userId: string) {
  const supabase = await sb();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null);
}

export async function sbCountEstimatesSince(userId: string, since: string) {
  const supabase = await sb();
  const { count, error } = await supabase
    .from("ai_estimates")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function sbSaveEstimate(estimate: AiEstimate) {
  const supabase = await sb();
  const { data, error } = await supabase.from("ai_estimates").insert(estimate).select("*").single();
  if (error) throw new Error(error.message);
  return data as AiEstimate;
}

export async function sbGetEstimate(id: string) {
  const supabase = await sb();
  const { data } = await supabase.from("ai_estimates").select("*").eq("id", id).maybeSingle();
  return (data as AiEstimate | null) ?? null;
}

export async function sbListFreelancers(query: { q?: string; category?: string; skill?: string } = {}) {
  const supabase = await sb();
  let request = supabase.from("profiles").select(PROFILE_COLUMNS).eq("role", "freelancer");
  if (query.category) request = request.eq("category", query.category);
  if (query.skill) request = request.contains("skills", [query.skill]);
  const { data } = await request;
  const rows = ((data ?? []) as unknown as Profile[]).map(asProfile);
  if (!query.q) return rows;
  const q = query.q.toLowerCase();
  return rows.filter((item) =>
    `${item.name ?? ""} ${item.bio ?? ""} ${item.category ?? ""} ${item.skills.join(" ")}`.toLowerCase().includes(q),
  );
}

export async function sbGetFreelancersByIds(ids: string[]) {
  const supabase = await sb();
  const { data, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("role", "freelancer").in("id", ids);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as Profile[]).map(asProfile);
}

export async function sbGetPublicProfile(id: string) {
  const supabase = await sb();
  const { data } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", id).maybeSingle();
  return data ? asProfile(data as unknown as Profile) : null;
}

export async function sbUpdateProfile(userId: string, patch: Partial<Profile>) {
  const supabase = await sb();
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select(PROFILE_COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return asProfile(data as unknown as Profile);
}
