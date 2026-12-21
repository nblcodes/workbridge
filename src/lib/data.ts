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
  return isSupabaseConfigured() ? sb.sbSoftDeleteProject(userId, projectId) : demo.demoSoftDeleteProject(userId, projectId);
}

export async function closeProject(userId: string, projectId: string) {
  return isSupabaseConfigured() ? sb.sbCloseProject(projectId) : demo.demoCloseProject(userId, projectId);
}

export async function cancelProject(userId: string, projectId: string) {
  return isSupabaseConfigured() ? sb.sbCancelProject(userId, projectId) : demo.demoCancelProject(userId, projectId);
}

export async function applyToProject(userId: string, projectId: string, cover: string, amount: number, days: number) {
  return isSupabaseConfigured()
    ? sb.sbApply(userId, projectId, cover, amount, days)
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
    ? sb.sbRejectApplication(userId, applicationId)
    : demo.demoRejectApplication(userId, applicationId);
}

export async function respondAmount(userId: string, contractId: string, accept: boolean) {
  return isSupabaseConfigured()
    ? sb.sbRespondAmount(userId, contractId, accept)
    : demo.demoRespondAmount(userId, contractId, accept);
}

export async function signContract(userId: string, contractId: string) {
  return isSupabaseConfigured() ? sb.sbSignContract(userId, contractId) : demo.demoSignContract(userId, contractId);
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

export async function confirmPayment(userId: string, orderId: string, amount: number, paymentKey: string) {
  return isSupabaseConfigured()
    ? sb.sbConfirmPayment(userId, orderId, amount, paymentKey)
    : demo.demoConfirmPayment(userId, orderId, amount, paymentKey);
}

export async function listPayments(userId: string) {
  return isSupabaseConfigured() ? sb.sbListPayments(userId) : demo.demoListPayments(userId);
}

export async function requestDelivery(userId: string, contractId: string) {
  return isSupabaseConfigured() ? sb.sbRequestDelivery(userId, contractId) : demo.demoRequestDelivery(userId, contractId);
}

export async function approveCompletion(userId: string, contractId: string) {
  return isSupabaseConfigured()
    ? sb.sbApproveCompletion(userId, contractId)
    : demo.demoApproveCompletion(userId, contractId);
}

export async function createReview(userId: string, contractId: string, rating: number, content: string, tags: string[]) {
  return isSupabaseConfigured()
    ? sb.sbCreateReview(userId, contractId, rating, content, tags)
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

export async function getEstimate(id: string) {
  return isSupabaseConfigured() ? sb.sbGetEstimate(id) : demo.demoGetEstimate(id);
}

export async function listFreelancers() {
  return isSupabaseConfigured() ? sb.sbListFreelancers() : demo.demoListFreelancers();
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
