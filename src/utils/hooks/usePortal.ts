"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/utils/api/portal";
import type {
  HealthCheckIn,
  HealthCheckPatch,
  IncidentIn,
  IncidentPatch,
  ReportIn,
  TodoIn,
  TodoPatch,
} from "@/utils/api/models";
import { qk } from "./keys";
import { useApiMutation } from "./mutation";

// ------------------------------------------------------------------ Portal (signed-in client, or staff "view as")
export const useOverview = (range: api.Range) => useQuery({ queryKey: qk.overview(range), queryFn: () => api.getOverview(range) });

const TODO_KEYS = [qk.portalTodos, ["portal", "overview"]];
export const usePortalTodos = () => useQuery({ queryKey: qk.portalTodos, queryFn: api.listPortalTodos });
export const useCompleteTodo = () => useApiMutation(api.completeTodo, { invalidate: TODO_KEYS });
export const useRequestTodoChanges = () =>
  useApiMutation((v: { id: string; text: string }) => api.requestTodoChanges(v.id, v.text), { invalidate: TODO_KEYS });
export const useCommentOnTodo = () => useApiMutation((v: { id: string; text: string }) => api.commentOnTodo(v.id, v.text), { invalidate: TODO_KEYS });

// ------------------------------------------------------------------ Admin: a client's portal content
export const useClientTodos = (contactId: string) =>
  useQuery({ queryKey: qk.clientTodos(contactId), queryFn: () => api.listClientTodos(contactId), enabled: !!contactId });
export const useCreateClientTodo = () =>
  useApiMutation((v: { contactId: string; body: TodoIn }) => api.createClientTodo(v.contactId, v.body), {
    invalidate: (_, v) => [qk.clientTodos(v.contactId)],
  });
export const useUpdateClientTodo = () =>
  useApiMutation((v: { contactId: string; id: string; body: TodoPatch }) => api.updateClientTodo(v.contactId, v.id, v.body), {
    invalidate: (_, v) => [qk.clientTodos(v.contactId)],
  });
export const useDeleteClientTodo = () =>
  useApiMutation((v: { contactId: string; id: string }) => api.deleteClientTodo(v.contactId, v.id), {
    invalidate: (_, v) => [qk.clientTodos(v.contactId)],
  });
export const useCommentOnClientTodo = () =>
  useApiMutation((v: { contactId: string; id: string; text: string }) => api.commentOnClientTodo(v.contactId, v.id, v.text), {
    invalidate: (_, v) => [qk.clientTodos(v.contactId)],
  });

export const useClientReports = (contactId: string, days?: number) =>
  useQuery({ queryKey: [...qk.clientReports(contactId), days ?? 30], queryFn: () => api.listClientReports(contactId, days), enabled: !!contactId });
export const useSaveClientReport = () =>
  useApiMutation((v: { contactId: string; date: string; body: ReportIn }) => api.saveClientReport(v.contactId, v.date, v.body), {
    invalidate: (_, v) => [qk.clientReports(v.contactId)],
  });
export const useDeleteClientReport = () =>
  useApiMutation((v: { contactId: string; date: string }) => api.deleteClientReport(v.contactId, v.date), {
    invalidate: (_, v) => [qk.clientReports(v.contactId)],
  });

export const useClientHealth = (contactId: string) =>
  useQuery({ queryKey: qk.clientHealth(contactId), queryFn: () => api.getClientHealth(contactId), enabled: !!contactId });
const healthKeys = (contactId: string) => [qk.clientHealth(contactId)];
export const useCreateHealthCheck = () =>
  useApiMutation((v: { contactId: string; body: HealthCheckIn }) => api.createHealthCheck(v.contactId, v.body), {
    invalidate: (_, v) => healthKeys(v.contactId),
  });
export const useUpdateHealthCheck = () =>
  useApiMutation((v: { contactId: string; id: string; body: HealthCheckPatch }) => api.updateHealthCheck(v.contactId, v.id, v.body), {
    invalidate: (_, v) => healthKeys(v.contactId),
  });
export const useDeleteHealthCheck = () =>
  useApiMutation((v: { contactId: string; id: string }) => api.deleteHealthCheck(v.contactId, v.id), {
    invalidate: (_, v) => healthKeys(v.contactId),
  });
export const useCreateIncident = () =>
  useApiMutation((v: { contactId: string; body: IncidentIn }) => api.createIncident(v.contactId, v.body), {
    invalidate: (_, v) => healthKeys(v.contactId),
  });
export const useUpdateIncident = () =>
  useApiMutation((v: { contactId: string; id: string; body: IncidentPatch }) => api.updateIncident(v.contactId, v.id, v.body), {
    invalidate: (_, v) => healthKeys(v.contactId),
  });
export const useDeleteIncident = () =>
  useApiMutation((v: { contactId: string; id: string }) => api.deleteIncident(v.contactId, v.id), {
    invalidate: (_, v) => healthKeys(v.contactId),
  });

