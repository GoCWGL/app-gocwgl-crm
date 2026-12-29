"use client";

import { useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { PORTAL_PAGES, PORTAL_TAB_ALIASES, type PortalTab, type RequestType } from "@/data/portal";
import { isStaffAdmin, useSession } from "@/utils/auth/session";
import { oneOf, useUrlParams } from "@/utils/navigation";

/** Draft of the support request form; other pages can prefill it. */
export type SupportDraft = {
  view: "requests" | "messages";
  type: RequestType;
  title: string;
  details: string;
};

/**
 * UI-only state for the client portal: the open page, drawers and the support draft.
 * Everything the server owns comes from TanStack Query hooks in src/utils/hooks.
 */
export type PortalState = {
  tab: PortalTab;
  toast: string;
  support: SupportDraft;
  /** To-do shown in the details drawer ("" = closed). */
  openTodoId: string;
  /** The embed codes dialog (System Blueprint page). */
  embedsOpen: boolean;
  /** Build shown on Build progress ("" = the first one). */
  buildId: string;
  /** CRM page tab ("" = pick by what the client has). Build progress lives here as the "progress" tab. */
  crmView: "" | "builds" | "packages" | "progress" | "revisions" | "features";
  /** VAs page tab. */
  teamView: "requests" | "matched";
  /** Tasks & projects tab ("" = Tasks when the client has a VA, else Projects). */
  workView: "" | "tasks" | "projects";
};

/** Build progress is a tab on the CRM page: links to it open that tab. */
function withBuildInCrm(s: PortalState): PortalState {
  if (s.tab === "build") return { ...s, tab: "crm", crmView: "progress" };
  return s;
}

/** What the address says is open: a refresh (see urlParams) or a deep link, e.g. /portal?tab=billing from an invoice email. */
function initialState(params: URLSearchParams | null): PortalState {
  const asked = params?.get("tab") ?? "";
  // Old links may name a page that no longer exists (e.g. ?tab=overview).
  const tab = asked in PORTAL_PAGES ? (asked as PortalTab) : (PORTAL_TAB_ALIASES[asked] ?? "dashboard");
  const view = params?.get("view");
  return withBuildInCrm({
    tab,
    toast: "",
    support: { view: tab === "support" && view === "messages" ? "messages" : "requests", type: "change", title: "", details: "" },
    openTodoId: "",
    embedsOpen: false,
    buildId: tab === "crm" ? (params?.get("build") ?? "") : "",
    crmView: tab === "crm" ? oneOf<PortalState["crmView"]>(view, ["builds", "packages", "progress", "revisions", "features"], "") : "",
    teamView: tab === "team" && view === "matched" ? "matched" : "requests",
    // Old links to the separate Projects page open its tab on Tasks & projects.
    workView: asked === "vaprojects" ? "projects" : tab === "projects" ? oneOf<PortalState["workView"]>(view, ["tasks", "projects"], "") : "",
  });
}

/** The open page and its view as query parameters: initialState reads them back after a refresh. */
function urlParams(s: PortalState): Record<string, string> {
  const on = (tab: PortalTab, value: string) => (s.tab === tab ? value : "");
  return {
    tab: s.tab === "dashboard" ? "" : s.tab,
    view: on("crm", s.crmView) || on("team", s.teamView) || on("projects", s.workView) || on("support", s.support.view),
    build: on("crm", s.buildId),
  };
}

type Patch = Partial<PortalState> | ((state: PortalState) => Partial<PortalState>);

type PortalStore = {
  state: PortalState;
  /** Shallow-merge a patch into the state. */
  update: (patch: Patch) => void;
  goTo: (tab: PortalTab) => void;
  notify: (message: string) => void;
  /** Jump to Support with the request form prefilled. */
  openSupport: (draft?: Partial<SupportDraft>) => void;
  /**
   * True when changes aren't allowed: a portal viewer, or staff other than owners and admins in "View as client".
   * The API refuses those writes (403) anyway; this just hides the controls.
   */
  readOnly: boolean;
  /** Portal owner (can manage the portal team). */
  isOwner: boolean;
};

const PortalContext = createContext<PortalStore | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  const [state, setState] = useState<PortalState>(() => initialState(params));
  useUrlParams(urlParams(state));
  const { user, viewAsClientId } = useSession();
  // Owners and admins act in a client's portal as the client would ("View as client"); other staff only look.
  const staffActing = !!user?.isStaff && !!viewAsClientId && isStaffAdmin(user);
  const readOnly = user?.isStaff ? !staffActing : user?.portalRole === "viewer";
  // The portal team stays the client owner's own business, even for admins.
  const isOwner = !user?.isStaff && user?.portalRole !== "viewer";

  const update = useCallback((patch: Patch) => {
    setState((s) => withBuildInCrm({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const store = useMemo<PortalStore>(
    () => ({
      state,
      update,
      readOnly,
      isOwner,
      // Links from other pages ("All tasks") open Tasks & projects on its default tab.
      goTo: (tab) => update(tab === "projects" ? { tab, workView: "" } : { tab }),
      notify: (toast) => update({ toast }),
      openSupport: (draft) => update((s) => ({ tab: "support", support: { ...s.support, view: "requests", ...draft } })),
    }),
    [state, update, readOnly, isOwner],
  );

  return <PortalContext.Provider value={store}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalStore {
  const store = useContext(PortalContext);
  if (!store) throw new Error("usePortal must be used inside <PortalProvider>");
  return store;
}
