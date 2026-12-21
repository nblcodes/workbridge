import "server-only";

import { PAGE_SIZE, PLATFORM_FEE_RATE } from "@/lib/constants";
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

async function notify(userId: string, type: string, title: string, body: string, href: string) {
  const supabase = await sb();
  const { error } = await supabase.rpc("notify_user", {
    p_user_id: userId,
    p_type: type,
    p_title: title,
    p_body: body,
    p_href: href,
  });
  if (error) throw new Error(error.message);
}

async function sync() {
  const supabase = await sb();
  await supabase.rpc("sync_project_lifecycle");
}

function asProfile(row: Profile): Profile {
  return { ...row, skills: row.skills ?? [] };
}

async function decorate(projects: Project[], viewerId?: string | null): Promise<ProjectListItem[]> {
  const supabase = await sb();
  const ids = projects.map((item) => item.id);
  const clientIds = [...new Set(projects.map((item) => item.client_id))];
  const [{ data: profiles }, { data: applications }, { data: bookmarks }] = await Promise.all([
    supabase.from("profiles").select("id,name,company_name").in("id", clientIds.length ? clientIds : ["00000000-0000-0000-0000-000000000000"]),
    supabase.from("applications").select("project_id").in("project_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]),
    supabase.from("bookmarks").select("project_id,user_id").in("project_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]),
  ]);

  return projects.map((project) => {
    const client = profiles?.find((item) => item.id === project.client_id);
    return {
      ...project,
      skills: project.skills ?? [],
      client_name: client?.name ?? null,
      client_company: client?.company_name ?? null,
      applicant_count: applications?.filter((item) => item.project_id === project.id).length ?? 0,
      bookmark_count: bookmarks?.filter((item) => item.project_id === project.id).length ?? 0,
      bookmarked: Boolean(viewerId && bookmarks?.some((item) => item.project_id === project.id && item.user_id === viewerId)),
    };
  });
}

export async function sbListProjects(query: ProjectQuery, viewerId?: string | null) {
  await sync();
  const supabase = await sb();
  const page = Math.max(1, query.page ?? 1);
  let request = supabase.from("projects").select("*", { count: "exact" }).is("deleted_at", null);
  if (query.q) request = request.or(`title.ilike.%${query.q}%,description.ilike.%${query.q}%`);
  if (query.category) request = request.eq("category", query.category);
  if (query.skill) request = request.contains("skills", [query.skill]);
  if (query.budgetMin) request = request.gte("budget", query.budgetMin);
  if (query.budgetMax) request = request.lte("budget", query.budgetMax);
  if (query.deadline) request = request.lte("recruit_end_at", `${query.deadline}T23:59:59`);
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

export async function sbRecommended(projectId: string, viewerId?: string | null) {
  const current = await sbGetProject(projectId, viewerId);
  if (!current) return [];
  const supabase = await sb();
  const { data } = await supabase
    .from("projects")
    .select("*")
    .is("deleted_at", null)
    .neq("id", projectId)
    .eq("category", current.category)
    .limit(3);
  return decorate((data ?? []) as Project[], viewerId);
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
  const supabase = await sb();
  const { data: applicants } = await supabase.from("applications").select("id").eq("project_id", projectId);
  if ((applicants?.length ?? 0) > 0 && (input.budget !== undefined || input.recruit_end_at !== undefined)) {
    if (input.budget !== undefined && input.budget !== current.budget) {
      throw new Error("지원자가 있는 프로젝트는 예산을 변경할 수 없습니다.");
    }
    if (input.recruit_end_at && input.recruit_end_at !== current.recruit_end_at) {
      throw new Error("지원자가 있는 프로젝트는 마감일을 변경할 수 없습니다.");
    }
  }
  const { data, error } = await supabase.from("projects").update(input).eq("id", projectId).eq("client_id", userId).select("*").single();
  if (error) throw new Error(error.message);
  return data as Project;
}

export async function sbSoftDeleteProject(userId: string, projectId: string) {
  const current = await sbGetProject(projectId, userId);
  if (!current || current.client_id !== userId) throw new Error("삭제 권한이 없습니다.");
  if (["contract_pending", "in_progress", "delivered", "completed"].includes(current.status)) {
    throw new Error("거래가 진행 중인 프로젝트는 삭제할 수 없습니다.");
  }
  const supabase = await sb();
  const { error } = await supabase.from("projects").update({ deleted_at: new Date().toISOString() }).eq("id", projectId);
  if (error) throw new Error(error.message);
}

export async function sbCloseProject(projectId: string) {
  const supabase = await sb();
  const { error } = await supabase.rpc("close_project", { p_project_id: projectId });
  if (error) throw new Error(error.message);
}

export async function sbCancelProject(userId: string, projectId: string) {
  const current = await sbGetProject(projectId, userId);
  if (!current || current.client_id !== userId) throw new Error("취소 권한이 없습니다.");
  if (!["scheduled", "recruiting", "closed", "contract_pending"].includes(current.status)) {
    throw new Error("계약 체결 이전에만 취소할 수 있습니다.");
  }
  const supabase = await sb();
  const { error } = await supabase.from("projects").update({ status: "cancelled" }).eq("id", projectId);
  if (error) throw new Error(error.message);
}

export async function sbApply(userId: string, projectId: string, cover: string, amount: number, days: number) {
  const project = await sbGetProject(projectId, userId);
  if (!project || project.status !== "recruiting") throw new Error("모집 중인 프로젝트에만 지원할 수 있습니다.");
  const supabase = await sb();
  const { data, error } = await supabase
    .from("applications")
    .insert({
      project_id: projectId,
      freelancer_id: userId,
      cover_letter: cover,
      proposed_amount: amount,
      proposed_days: days,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message.includes("duplicate") ? "이미 지원한 프로젝트입니다." : error.message);
  await notify(
    project.client_id,
    "application_received",
    "새 지원서가 도착했습니다",
    `${project.title}에 새로운 지원이 있습니다.`,
    `/projects/${projectId}/applicants`,
  );
  return data as Application;
}

export async function sbListApplicants(userId: string, projectId: string) {
  const project = await sbGetProject(projectId, userId);
  if (!project || project.client_id !== userId) throw new Error("지원자 목록을 볼 권한이 없습니다.");
  const supabase = await sb();
  const { data } = await supabase.from("applications").select("*").eq("project_id", projectId).order("created_at", { ascending: false });
  const ids = [...new Set((data ?? []).map((item) => item.freelancer_id))];
  const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  return (data ?? []).map((application) => ({
    ...(application as Application),
    freelancer: profiles?.find((item) => item.id === application.freelancer_id)
      ? asProfile(profiles.find((item) => item.id === application.freelancer_id) as Profile)
      : null,
  }));
}

export async function sbMyApplications(userId: string) {
  const supabase = await sb();
  const { data } = await supabase.from("applications").select("*").eq("freelancer_id", userId).order("created_at", { ascending: false });
  const ids = [...new Set((data ?? []).map((item) => item.project_id))];
  const { data: projects } = await supabase.from("projects").select("*").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  return (data ?? []).map((application) => ({
    ...(application as Application),
    project: (projects?.find((item) => item.id === application.project_id) as Project | undefined) ?? null,
  }));
}

export async function sbMyProjects(userId: string) {
  const supabase = await sb();
  const { data } = await supabase.from("projects").select("*").eq("client_id", userId).is("deleted_at", null).order("created_at", { ascending: false });
  return decorate((data ?? []) as Project[], userId);
}

export async function sbAcceptApplication(applicationId: string, agreedAmount: number) {
  const supabase = await sb();
  const { data, error } = await supabase.rpc("accept_application", {
    p_application_id: applicationId,
    p_amount: agreedAmount,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function sbRejectApplication(userId: string, applicationId: string) {
  const supabase = await sb();
  const { data: application } = await supabase.from("applications").select("*").eq("id", applicationId).maybeSingle();
  if (!application) throw new Error("지원서를 찾을 수 없습니다.");
  const project = await sbGetProject(application.project_id, userId);
  if (!project || project.client_id !== userId) throw new Error("거절 권한이 없습니다.");
  const { error } = await supabase
    .from("applications")
    .update({ status: "rejected", reject_reason: "manual" })
    .eq("id", applicationId);
  if (error) throw new Error(error.message);
  await notify(
    application.freelancer_id,
    "application_rejected",
    "지원이 거절되었습니다",
    `${project.title} 지원이 거절되었습니다.`,
    "/me/applications",
  );
}

export async function sbRespondAmount(userId: string, contractId: string, accept: boolean) {
  const supabase = await sb();
  const { data: contract } = await supabase.from("contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract || contract.freelancer_id !== userId) throw new Error("합의 권한이 없습니다.");
  if (accept) {
    await supabase.from("contracts").update({ status: "signing" }).eq("id", contractId);
    await notify(contract.client_id, "amount_agreed", "합의 금액에 동의했습니다", "계약서 서명을 진행해 주세요.", `/contracts/${contractId}`);
  } else {
    await supabase.from("contracts").update({ status: "cancelled" }).eq("id", contractId);
    await supabase
      .from("applications")
      .update({ status: "rejected", reject_reason: "negotiation_failed" })
      .eq("id", contract.application_id);
    await supabase.from("projects").update({ status: "recruiting" }).eq("id", contract.project_id);
    await notify(
      contract.client_id,
      "amount_rejected",
      "합의 금액이 거부되었습니다",
      "프로젝트가 다시 모집 상태로 돌아갔습니다.",
      `/projects/${contract.project_id}`,
    );
  }
}

export async function sbSignContract(userId: string, contractId: string) {
  const supabase = await sb();
  const { data: contract } = await supabase.from("contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract) throw new Error("계약서를 찾을 수 없습니다.");
  if (contract.client_id !== userId && contract.freelancer_id !== userId) throw new Error("서명 권한이 없습니다.");
  const patch =
    contract.client_id === userId
      ? { client_signed_at: new Date().toISOString() }
      : { freelancer_signed_at: new Date().toISOString() };
  await supabase.from("contracts").update(patch).eq("id", contractId);
  const { data: next } = await supabase.from("contracts").select("*").eq("id", contractId).single();
  if (next?.client_signed_at && next?.freelancer_signed_at) {
    await supabase.from("contracts").update({ status: "signed" }).eq("id", contractId);
    const fee = Math.round(next.amount * PLATFORM_FEE_RATE);
    await supabase.from("payments").upsert({
      contract_id: contractId,
      payer_id: next.client_id,
      amount: next.amount,
      fee_amount: fee,
      payout_amount: next.amount - fee,
      status: "ready",
      order_id: `order-${contractId.slice(0, 8)}-${Date.now()}`,
    });
    await notify(next.client_id, "contract_signed", "계약이 체결되었습니다", "에스크로 결제를 진행해 주세요.", `/contracts/${contractId}`);
    await notify(next.freelancer_id, "contract_signed", "계약이 체결되었습니다", "의뢰인 결제가 끝나면 작업을 시작할 수 있습니다.", `/contracts/${contractId}`);
  }
  return next as Contract;
}

export async function sbGetContract(userId: string, contractId: string) {
  const supabase = await sb();
  const { data: contract } = await supabase.from("contracts").select("*").eq("id", contractId).maybeSingle();
  if (!contract) return null;
  if (contract.client_id !== userId && contract.freelancer_id !== userId) return null;
  const [{ data: project }, { data: client }, { data: freelancer }, { data: payment }] = await Promise.all([
    supabase.from("projects").select("*").eq("id", contract.project_id).maybeSingle(),
    supabase.from("profiles").select("*").eq("id", contract.client_id).maybeSingle(),
    supabase.from("profiles").select("*").eq("id", contract.freelancer_id).maybeSingle(),
    supabase.from("payments").select("*").eq("contract_id", contractId).maybeSingle(),
  ]);
  return {
    ...(contract as Contract),
    project: (project as Project | null) ?? null,
    client: client ? asProfile(client as Profile) : null,
    freelancer: freelancer ? asProfile(freelancer as Profile) : null,
    payment: (payment as Payment | null) ?? null,
  };
}

export async function sbListContracts(userId: string) {
  const supabase = await sb();
  const { data } = await supabase
    .from("contracts")
    .select("*")
    .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`)
    .order("created_at", { ascending: false });
  const ids = [...new Set((data ?? []).map((item) => item.project_id))];
  const { data: projects } = await supabase.from("projects").select("*").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  return (data ?? []).map((contract) => ({
    ...(contract as Contract),
    project: (projects?.find((item) => item.id === contract.project_id) as Project | undefined) ?? null,
  }));
}

export async function sbGetPaymentByOrderId(userId: string, orderId: string) {
  const supabase = await sb();
  const { data: payment } = await supabase.from("payments").select("*").eq("order_id", orderId).maybeSingle();
  if (!payment) return null;
  return sbGetPaymentByContract(userId, payment.contract_id);
}

export async function sbGetPaymentByContract(userId: string, contractId: string) {
  const detail = await sbGetContract(userId, contractId);
  if (!detail?.payment) return null;
  return { payment: detail.payment, contract: detail, project: detail.project };
}

export async function sbConfirmPayment(userId: string, orderId: string, amount: number, paymentKey: string) {
  const supabase = await sb();
  const { data: payment } = await supabase.from("payments").select("*").eq("order_id", orderId).maybeSingle();
  if (!payment) throw new Error("결제 정보를 찾을 수 없습니다.");
  if (payment.payer_id !== userId) throw new Error("결제 권한이 없습니다.");
  if (payment.amount !== amount) throw new Error("결제 금액이 계약 금액과 일치하지 않습니다.");
  if (payment.status === "paid" || payment.status === "paid_out") return payment as Payment;
  const { data, error } = await supabase
    .from("payments")
    .update({ status: "paid", payment_key: paymentKey, paid_at: new Date().toISOString() })
    .eq("id", payment.id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  const { data: contract } = await supabase.from("contracts").select("*").eq("id", payment.contract_id).single();
  if (contract) {
    await supabase.from("projects").update({ status: "in_progress" }).eq("id", contract.project_id);
    await notify(
      contract.freelancer_id,
      "payment_completed",
      "에스크로 결제가 완료되었습니다",
      "작업을 시작해 주세요.",
      `/contracts/${contract.id}`,
    );
  }
  return data as Payment;
}

export async function sbListPayments(userId: string) {
  const supabase = await sb();
  const { data: contracts } = await supabase
    .from("contracts")
    .select("id")
    .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`);
  const ids = (contracts ?? []).map((item) => item.id);
  const { data } = await supabase.from("payments").select("*").in("contract_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  return (data ?? []) as Payment[];
}

export async function sbRequestDelivery(userId: string, contractId: string) {
  const detail = await sbGetContract(userId, contractId);
  if (!detail || detail.freelancer_id !== userId) throw new Error("납품 권한이 없습니다.");
  if (detail.project?.status !== "in_progress") throw new Error("작업 중인 계약만 납품할 수 있습니다.");
  const supabase = await sb();
  await supabase.from("projects").update({ status: "delivered" }).eq("id", detail.project_id);
  await notify(detail.client_id, "delivery_requested", "납품이 요청되었습니다", "결과물을 확인해 주세요.", `/contracts/${contractId}`);
}

export async function sbApproveCompletion(userId: string, contractId: string) {
  const detail = await sbGetContract(userId, contractId);
  if (!detail || detail.client_id !== userId) throw new Error("완료 승인 권한이 없습니다.");
  if (detail.project?.status !== "delivered" || !detail.payment) {
    throw new Error("납품 요청 후에만 완료 승인할 수 있습니다.");
  }
  const supabase = await sb();
  await supabase.from("projects").update({ status: "completed" }).eq("id", detail.project_id);
  await supabase
    .from("payments")
    .update({ status: "paid_out", paid_out_at: new Date().toISOString() })
    .eq("id", detail.payment.id);
  await notify(
    detail.freelancer_id,
    "completion_approved",
    "프로젝트가 완료되었습니다",
    "수수료 차감 후 정산이 완료되었습니다.",
    `/contracts/${contractId}`,
  );
  await notify(detail.client_id, "review_requested", "상호 평가를 남겨 주세요", "프로젝트 리뷰를 작성할 수 있습니다.", `/reviews/new/${contractId}`);
  await notify(
    detail.freelancer_id,
    "review_requested",
    "상호 평가를 남겨 주세요",
    "프로젝트 리뷰를 작성할 수 있습니다.",
    `/reviews/new/${contractId}`,
  );
}

export async function sbCreateReview(userId: string, contractId: string, rating: number, content: string, tags: string[]) {
  const detail = await sbGetContract(userId, contractId);
  if (!detail || detail.project?.status !== "completed") throw new Error("완료된 프로젝트만 평가할 수 있습니다.");
  const supabase = await sb();
  const { data, error } = await supabase
    .from("reviews")
    .insert({
      contract_id: contractId,
      project_id: detail.project_id,
      reviewer_id: userId,
      reviewee_id: detail.client_id === userId ? detail.freelancer_id : detail.client_id,
      rating,
      content,
      tags,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message.includes("duplicate") ? "리뷰는 한 번만 작성할 수 있습니다." : error.message);
  return data as Review;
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

export async function sbListFreelancers() {
  const supabase = await sb();
  const { data } = await supabase.from("profiles").select("*").eq("role", "freelancer");
  return ((data ?? []) as Profile[]).map(asProfile);
}

export async function sbGetPublicProfile(id: string) {
  const supabase = await sb();
  const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  return data ? asProfile(data as Profile) : null;
}

export async function sbUpdateProfile(userId: string, patch: Partial<Profile>) {
  const supabase = await sb();
  const { data, error } = await supabase
    .from("profiles")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", userId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return asProfile(data as Profile);
}
