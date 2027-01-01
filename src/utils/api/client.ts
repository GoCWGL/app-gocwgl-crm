"use client";

import { ApiError, type ApiErrorBody } from "@/utils/errors";
import { clearSession, getAccessToken, getSession, setSession } from "@/utils/auth/session";
import type { SessionResponse } from "./models";

export { ApiError };

const BASE = "/api";

const csrf = () =>
  typeof document === "undefined" ? "" : decodeURIComponent(document.cookie.match(/(?:^|; )gocwgl_csrf=([^;]+)/)?.[1] ?? "");

/** Ask the parent window for a fresh token (used inside the "View as client" iframe). */
let parentTokenRequester: (() => Promise<boolean>) | null = null;
export function setParentTokenRequester(fn: (() => Promise<boolean>) | null) {
  parentTokenRequester = fn;
}

/**
 * `ended`: the API says there is no session any more. `unreachable`: no clear answer (offline, a restart, too many
 * requests), so the refresh cookie may still be good and nobody should be signed out.
 */
export type RefreshResult = "ok" | "ended" | "unreachable";

/** One refresh at a time in this tab. */
let refreshing: Promise<RefreshResult> | null = null;

/** And one at a time across tabs, so each tab sends the cookie the previous one just received. */
const oneTabAtATime = async (task: () => Promise<RefreshResult>): Promise<RefreshResult> =>
  navigator.locks ? navigator.locks.request("gocwgl:refresh", task) : task();

async function requestRefresh(): Promise<RefreshResult> {
  try {
    const r = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRF-Token": csrf() },
      // A hung request would hold the lock and keep every other tab waiting.
      signal: AbortSignal.timeout(15_000),
    });
    if (r.status === 401 || r.status === 403) {
      clearSession();
      return "ended";
    }
    if (!r.ok) return "unreachable";
    const body = (await r.json()) as { data: SessionResponse };
    setSession(body.data);
    return "ok";
  } catch {
    return "unreachable";
  }
}

export async function tryRefresh(): Promise<RefreshResult> {
  if (getSession().embedded) return parentTokenRequester && (await parentTokenRequester()) ? "ok" : "ended";
  refreshing ??= oneTabAtATime(requestRefresh).finally(() => (refreshing = null));
  return refreshing;
}

export const refresh = async (): Promise<boolean> => (await tryRefresh()) === "ok";

/** Sign-in endpoints answer 401 for a wrong password or code; that must not trigger a refresh. */
const NO_REFRESH = /^\/(auth\/(login|register|email|password\/(forgot|reset)|refresh|logout$)|invitations\/|public\/)/;

/** Paged list endpoints return `{ data, meta }`; the client turns that into this shape. */
export type Page<T> = { items: T[]; total: number; limit: number; offset: number };

type Json = Record<string, unknown> | unknown[];

export type RequestOptions = Omit<RequestInit, "body"> & {
  body?: Json | FormData;
  /** Query string values; undefined, null and "" are skipped. */
  query?: Record<string, string | number | boolean | null | undefined>;
};

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return `${BASE}${path}${qs ? `?${qs}` : ""}`;
}

function authHeaders(path: string, headers: Headers) {
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const { viewAsClientId, viewAsVaId } = getSession();
  if (viewAsClientId && path.startsWith("/portal/")) headers.set("X-Client-Id", viewAsClientId);
  if (viewAsVaId && path.startsWith("/va/")) headers.set("X-Va-Id", viewAsVaId);
}

async function send(path: string, opts: RequestOptions, retry: boolean): Promise<Response> {
  const { body, query, ...init } = opts;
  const headers = new Headers(init.headers);
  authHeaders(path, headers);
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }
  if (path.startsWith("/auth/logout")) headers.set("X-CSRF-Token", csrf());
  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), { ...init, body: payload, headers, credentials: "include" });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiError(0, "timeout", "This is taking too long. Check your connection and try again.");
    }
    throw new ApiError(0, "network", "Can't reach the server. Check your connection and try again.");
  }
  if (res.status === 401 && retry && !NO_REFRESH.test(path)) {
    const result = await tryRefresh();
    if (result === "ok") return send(path, opts, false);
    // Still signed in as far as we know: report a connection problem instead of signing out.
    if (result === "unreachable") throw new ApiError(0, "network", "Can't reach the server. Check your connection and try again.");
  }
  return res;
}

async function toError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
  // No API error body: something in front of the API answered (the hosting firewall or CDN), not GoCWGL itself.
  const e = body?.error ?? {
    code: "http_error",
    message:
      res.status === 403 || res.status === 413
        ? "The request was blocked before it reached GoCWGL (often because it was too large). Please tell the GoCWGL team."
        : res.status >= 500
          ? "GoCWGL couldn't be reached just now. Please try again in a minute."
          : res.statusText || "Request failed.",
  };
  return new ApiError(res.status, e.code, e.message, e.details, Number(res.headers.get("Retry-After")) || undefined);
}

/** Call the API and return the unwrapped `data` (or `{ items, total, limit, offset }` for paged lists). */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const res = await send(path, opts, true);
  if (res.status === 401 && !NO_REFRESH.test(path) && !getSession().embedded) clearSession();
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!body) return undefined as T;
  return (body.meta ? { items: body.data, ...body.meta } : body.data) as T;
}

export const get = <T>(path: string, query?: RequestOptions["query"]) => api<T>(path, { method: "GET", query });
export const post = <T>(path: string, body?: Json | FormData) => api<T>(path, { method: "POST", body });
export const put = <T>(path: string, body?: Json) => api<T>(path, { method: "PUT", body });
export const patch = <T>(path: string, body?: Json) => api<T>(path, { method: "PATCH", body });
export const del = <T = void>(path: string) => api<T>(path, { method: "DELETE" });

/**
 * Downloads need the Authorization header, so a plain <a href> won't work:
 * fetch with the token, then open (or save) a blob URL.
 */
export async function download(path: string, filename?: string): Promise<void> {
  const res = await send(path, { method: "GET" }, true);
  if (!res.ok) throw await toError(res);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  if (filename) {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    window.open(url, "_blank", "noopener");
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Fetch a signed-in file (e.g. a photo) and return a blob: URL for an <img>. Revoke it when done. */
export async function blobUrl(path: string): Promise<string> {
  const res = await send(path, { method: "GET" }, true);
  if (!res.ok) throw await toError(res);
  return URL.createObjectURL(await res.blob());
}

/** Full-page navigation into the API (OAuth starts here; it must not be a fetch). */
export function apiUrl(path: string, query?: RequestOptions["query"]): string {
  return buildUrl(path, query);
}
