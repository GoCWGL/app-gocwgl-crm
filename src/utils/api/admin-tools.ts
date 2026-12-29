import { get, post } from "./client";
import type { AcceptedResponse, AuditOut, BlockedAccountOut, JobOut, NotificationOut } from "./models";

export const listAuditLog = (filters: { action?: string; actor_id?: string; target_id?: string; before?: string; limit?: number } = {}) =>
  get<AuditOut[]>("/admin/audit-log", filters);
/** Accounts that can't sign in after too many failed tries (owners and admins). */
export const listBlockedSignIns = () => get<BlockedAccountOut[]>("/admin/sign-ins/blocked");
/** Email a blocked account a reset link; it can sign in again once the new password is set. */
export const letBackIn = (id: string) => post<AcceptedResponse>(`/admin/sign-ins/blocked/${id}/password-reset`);
export const listSentAlerts = (filters: { kind?: string; limit?: number } = {}) =>
  get<NotificationOut[]>("/admin/notifications", filters);
export const listJobs = (filters: { status?: string; kind?: string; limit?: number } = {}) => get<JobOut[]>("/admin/jobs", filters);
export const getJobsSummary = () => get<Record<string, number>>("/admin/jobs/summary");
export const retryJob = (id: string) => post<JobOut>(`/admin/jobs/${id}/retry`);
