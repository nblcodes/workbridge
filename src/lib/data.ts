import "server-only";

import { isSupabaseConfigured } from "@/lib/config";
import * as demo from "@/lib/demo/store";
import * as sb from "@/lib/supabase/data";
import type { AiEstimate, Profile, Project, ProjectQuery, Role } from "@/lib/types";

export async function listProjects(query: ProjectQuery, viewerId?: string | null) {
  return isSupabaseConfigured() ? sb.sbListProjects(query, viewerId) : demo.demoListProjects(query, viewerId);
}

export async function getProject(id: string, viewerId?: string | null) {
  return isSupabaseConfigured() ? sb.sbGetProject(id, viewerId) : demo.demoGetProject(id, viewerId);
}

export async function recommendedProjects(projectId: string, viewerId?: string | null) {
  return isSupabaseConfigured() ? sb.sbRecommended(projectId, viewerId) : demo.demoRecommended(projectId, viewerId);
}

/** 최신순 프로젝트. pgvector를 쓸 수 없을 때 AI가 비교할 대상이기도 합니다. */
export async function listRecentProjects(options: { limit: number; recruitingOnly: boolean }, viewerId?: string | null) {
  return isSupabaseConfigured() ? sb.sbListRecent(options, viewerId) : demo.demoListRecent(options, viewerId);
}

/** 넘긴 id 순서대로 돌려줍니다. 삭제된 프로젝트는 빠집니다. */
export async function getProjectsByIds(ids: string[], viewerId?: string | null) {
  if (!ids.length) return [];
  const rows = isSupabaseConfigured() ? await sb.sbGetProjectsByIds(ids, viewerId) : demo.demoGetProjectsByIds(ids, viewerId);
  const byId = new Map(rows.map((item) => [item.id, item]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export async function createProject(
  userId: string,
  input: Omit<Project, "id" | "client_id" | "status" | "deleted_at" | "created_at">,
) {
  return isSupabaseConfigured() ? sb.sbCreateProject(userId, input) : demo.demoCreateProject(userId, input);
}

export async function updateProject(userId: string, projectId: string, input: Partial<Project>) {
  return isSupabaseConfigured() ? sb.sbUpdateProject(userId, projectId, input) : demo.demoUpdateProject(userId, projectId, input);
}

export async function softDeleteProject(userId: string, projectId: string) {
  return isSupabaseConfigured() ? sb.sbSoftDeleteProject(projectId) : demo.demoSoftDeleteProject(userId, projectId);
}

export async function closeProject(userId: string, projectId: string) {
  return isSupabaseConfigured() ? sb.sbCloseProject(projectId) : demo.demoCloseProject(userId, projectId);
}

export async function cancelProject(userId: string, projectId: string) {
  return isSupabaseConfigured() ? sb.sbCancelProject(projectId) : demo.demoCancelProject(userId, projectId);
}

export async function applyToProject(userId: string, projectId: string, cover: string, amount: number, days: number) {
  return isSupabaseConfigured()
    ? sb.sbApply(projectId, cover, amount, days)
    : demo.demoApply(userId, projectId, cover, amount, days);
}

export async function listApplicants(userId: string, projectId: string) {
  return isSupabaseConfigured() ? sb.sbListApplicants(userId, projectId) : demo.demoListApplicants(userId, projectId);
}

export async function myApplications(userId: string) {
  return isSupabaseConfigured() ? sb.sbMyApplications(userId) : demo.demoMyApplications(userId);
}

export async function myProjects(userId: string) {
  return isSupabaseConfigured() ? sb.sbMyProjects(userId) : demo.demoMyProjects(userId);
}

export async function acceptApplication(userId: string, applicationId: string, agreedAmount: number) {
  return isSupabaseConfigured()
    ? sb.sbAcceptApplication(applicationId, agreedAmount)
    : demo.demoAcceptApplication(userId, applicationId, agreedAmount);
}

export async function rejectApplication(userId: string, applicationId: string) {
  return isSupabaseConfigured()
    ? sb.sbRejectApplication(applicationId)
    : demo.demoRejectApplication(userId, applicationId);
}

export async function respondAmount(userId: string, contractId: string, accept: boolean) {
  return isSupabaseConfigured()
    ? sb.sbRespondAmount(contractId, accept)
    : demo.demoRespondAmount(userId, contractId, accept);
}

export async function counterAmount(userId: string, contractId: string, amount: number) {
  return isSupabaseConfigured()
    ? sb.sbCounterAmount(contractId, amount)
    : demo.demoCounterAmount(userId, contractId, amount);
}

export async function proposeAmount(userId: string, contractId: string, amount: number) {
  return isSupabaseConfigured()
    ? sb.sbProposeAmount(contractId, amount)
    : demo.demoProposeAmount(userId, contractId, amount);
}

export async function signContract(userId: string, contractId: string) {
  return isSupabaseConfigured() ? sb.sbSignContract(contractId) : demo.demoSignContract(userId, contractId);
}

export async function getContract(userId: string, contractId: string) {
  return isSupabaseConfigured() ? sb.sbGetContract(userId, contractId) : demo.demoGetContract(userId, contractId);
}

export async function listContracts(userId: string) {
  return isSupabaseConfigured() ? sb.sbListContracts(userId) : demo.demoListContracts(userId);
}

export async function getPaymentByContract(userId: string, contractId: string) {
  return isSupabaseConfigured()
    ? sb.sbGetPaymentByContract(userId, contractId)
    : demo.demoGetPaymentByContract(userId, contractId);
}

export async function getPaymentByOrderId(userId: string, orderId: string) {
  return isSupabaseConfigured()
    ? sb.sbGetPaymentByOrderId(userId, orderId)
    : demo.demoGetPaymentByOrderId(userId, orderId);
}

// PG 승인을 먼저 받은 뒤 저장에 실패하지 않도록, 승인/취소 요청 전에 호출합니다.
export function assertPaymentStoreReady() {
  if (isSupabaseConfigured() && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("결제를 처리하려면 SUPABASE_SERVICE_ROLE_KEY가 필요합니다.");
  }
}

export async function confirmPayment(userId: string, orderId: string, amount: number, paymentKey: string) {
  if (!isSupabaseConfigured()) return demo.demoConfirmPayment(userId, orderId, amount, paymentKey);
  const detail = await sb.sbGetPaymentByOrderId(userId, orderId);
  if (!detail || detail.payment.payer_id !== userId) throw new Error("결제 권한이 없습니다.");
  return sb.sbConfirmPayment(orderId, amount, paymentKey);
}
export async function listPayments(userId: string) {
  return isSupabaseConfigured() ? sb.sbListPayments() : demo.demoListPayments(userId);
}

export async function requestDelivery(userId: string, contractId: string, note: string, url: string) {
  return isSupabaseConfigured()
    ? sb.sbRequestDelivery(contractId, note, url)
    : demo.demoRequestDelivery(userId, contractId, note, url);
}

/** 환불할 수 있는 결제인지 확인합니다. PG 취소를 요청하기 전에 반드시 호출해야 합니다. */
export async function getRefundablePayment(userId: string, contractId: string) {
  const detail = await getPaymentByContract(userId, contractId);
  if (!detail || detail.contract.client_id !== userId) throw new Error("환불 권한이 없습니다.");
  if (detail.payment.status !== "paid") throw new Error("에스크로 보관 중인 결제만 환불할 수 있습니다.");
  return detail.payment;
}

export async function refundPayment(userId: string, contractId: string, reason: string) {
  if (!isSupabaseConfigured()) return demo.demoRefundPayment(userId, contractId, reason);
  const payment = await getRefundablePayment(userId, contractId);
  return sb.sbRefundPayment(payment.order_id, reason);
}

/** PG에서 다시 조회한 상태만 넘겨야 합니다. 웹훅 본문의 상태를 그대로 넘기지 마세요. */
export async function applyWebhookPayment(orderId: string, paymentKey: string, status: string) {
  if (!isSupabaseConfigured()) return demo.demoApplyWebhookPayment(orderId, paymentKey, status);
  const payment = await sb.sbFindPaymentByOrderId(orderId);
  if (!payment) return null;
  if (status === "DONE" && payment.status === "ready") return sb.sbConfirmPayment(orderId, payment.amount, paymentKey);
  if (status === "CANCELED" && payment.status === "paid") return sb.sbRefundPayment(orderId, "PG에서 결제가 취소되었습니다.");
  return payment;
}

export async function findPaymentByOrderId(orderId: string) {
  return isSupabaseConfigured() ? sb.sbFindPaymentByOrderId(orderId) : demo.demoFindPaymentByOrderId(orderId);
}
export async function approveCompletion(userId: string, contractId: string) {
  return isSupabaseConfigured()
    ? sb.sbApproveCompletion(contractId)
    : demo.demoApproveCompletion(userId, contractId);
}

export async function createReview(userId: string, contractId: string, rating: number, content: string, tags: string[]) {
  return isSupabaseConfigured()
    ? sb.sbCreateReview(contractId, rating, content, tags)
    : demo.demoCreateReview(userId, contractId, rating, content, tags);
}

export async function reviewsFor(userId: string) {
  return isSupabaseConfigured() ? sb.sbReviewsFor(userId) : demo.demoReviewsFor(userId);
}

export async function hasReviewed(userId: string, contractId: string) {
  return isSupabaseConfigured() ? sb.sbHasReviewed(userId, contractId) : demo.demoHasReviewed(userId, contractId);
}

export async function averageRating(userId: string) {
  return isSupabaseConfigured() ? sb.sbAverageRating(userId) : demo.demoAverageRating(userId);
}

export function ratingFromReviews(reviews: { rating: number }[]) {
  if (!reviews.length) return 0;
  return reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length;
}

export async function toggleBookmark(userId: string, projectId: string) {
  return isSupabaseConfigured() ? sb.sbToggleBookmark(userId, projectId) : demo.demoToggleBookmark(userId, projectId);
}

export async function listBookmarks(userId: string) {
  return isSupabaseConfigured() ? sb.sbListBookmarks(userId) : demo.demoListBookmarks(userId);
}

export async function listNotifications(userId: string) {
  return isSupabaseConfigured() ? sb.sbListNotifications(userId) : demo.demoListNotifications(userId);
}

export async function unreadCount(userId: string) {
  return isSupabaseConfigured() ? sb.sbUnreadCount(userId) : demo.demoUnreadCount(userId);
}

export async function markRead(userId: string, notificationId: string) {
  return isSupabaseConfigured() ? sb.sbMarkRead(userId, notificationId) : demo.demoMarkRead(userId, notificationId);
}

export async function markAllRead(userId: string) {
  return isSupabaseConfigured() ? sb.sbMarkAllRead(userId) : demo.demoMarkAllRead(userId);
}

export async function saveEstimate(estimate: AiEstimate) {
  return isSupabaseConfigured() ? sb.sbSaveEstimate(estimate) : demo.demoSaveEstimate(estimate);
}

export async function countEstimatesSince(userId: string, since: string) {
  return isSupabaseConfigured() ? sb.sbCountEstimatesSince(userId, since) : demo.demoCountEstimatesSince(userId, since);
}

export async function getEstimate(id: string) {
  return isSupabaseConfigured() ? sb.sbGetEstimate(id) : demo.demoGetEstimate(id);
}

export async function listFreelancers(query: { q?: string; category?: string; skill?: string } = {}) {
  return isSupabaseConfigured() ? sb.sbListFreelancers(query) : demo.demoListFreelancers(query);
}

/** 넘긴 id 순서대로 돌려줍니다. */
export async function getFreelancersByIds(ids: string[]) {
  if (!ids.length) return [];
  const rows = isSupabaseConfigured() ? await sb.sbGetFreelancersByIds(ids) : demo.demoListFreelancers();
  const byId = new Map(rows.map((item) => [item.id, item]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export async function getPublicProfile(id: string) {
  return isSupabaseConfigured() ? sb.sbGetPublicProfile(id) : demo.demoGetPublicProfile(id);
}

export async function updateProfile(userId: string, patch: Partial<Profile>) {
  return isSupabaseConfigured() ? sb.sbUpdateProfile(userId, patch) : demo.demoUpdateProfile(userId, patch);
}

export async function setRole(userId: string, role: Role) {
  return updateProfile(userId, { role });
}

export function isClientProfileComplete(profile: Profile) {
  return demo.isClientProfileComplete(profile);
}

export function isFreelancerProfileComplete(profile: Profile) {
  return demo.isFreelancerProfileComplete(profile);
}
