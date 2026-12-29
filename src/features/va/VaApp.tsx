"use client";

import { useEffect, type ComponentType } from "react";
import { AppShell, PageHeader } from "@/components/layout";
import { lazySection, usePreloadSections } from "@/components/layout/lazySections";
import { VA_CLIENT_TABS, VA_PAGES, type VaTab } from "@/data/va";
import { RequireVa } from "@/utils/auth/guards";
import { useSession } from "@/utils/auth/session";
import { usePresenceHeartbeat } from "@/utils/hooks/useUsers";
import { useMyClients } from "@/utils/hooks/useShifts";
import { useVaAccess } from "./lib/access";
import { clientLabel } from "./lib/time";
import { useSectionChangeSweep } from "@/utils/navigation";
import { StaffVaBar, StaffVaGate } from "./components/StaffVaGate";
import { VaSidebar } from "./components/VaSidebar";
import { VaProvider, useVa } from "./state/VaContext";

/** VA portal: one page with a sidebar, switching sections in place (like the admin and client portals). */
export function VaApp() {
  return (
    <RequireVa>
      <StaffVaGate>
        <VaProvider>
          <VaLayout />
        </VaProvider>
      </StaffVaGate>
    </RequireVa>
  );
}

function VaLayout() {
  const { tab, client, goTo } = useVa();
  const page = VA_PAGES[tab];
  // A client's pages (Attendance, Tasks, Assets, Time tracker, Invoices) are for one client at a time. Opened
  // without one (a shortcut or an old link), they go to the first active client.
  const clients = useMyClients(useVaAccess().ready).data?.clients;
  const forClient = VA_CLIENT_TABS.has(tab);
  const firstActive = clients?.find((c) => c.active)?.id;
  useEffect(() => {
    if (forClient && !client && firstActive) goTo(tab, firstActive);
  }, [forClient, client, firstActive, tab, goTo]);
  const current = forClient ? clients?.find((c) => c.id === client) : undefined;
  const clientName = current ? clientLabel(current) : "";
  // Online status for the team (not for staff looking at the VA portal).
  const { user } = useSession();
  usePresenceHeartbeat(!!user && !user.isStaff);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);
  useSectionChangeSweep(tab);
  usePreloadSections(ALL_LOADERS);

  return (
    <AppShell sidebar={<VaSidebar />}>
      <StaffVaBar />
      <PageHeader kicker={`VA PORTAL // ${clientName ? `${clientName.toUpperCase()} // ` : ""}${page.title.toUpperCase()}`} title={page.title} subtitle={page.subtitle} />
      <div className="page-enter" key={`${tab}:${client}`}>
        <Section tab={tab} />
      </div>
    </AppShell>
  );
}

// Each page downloads when it's opened.
const LOADERS: Record<VaTab, () => Promise<ComponentType>> = {
  dashboard: () => import("./sections/DashboardSection").then((m) => m.DashboardSection),
  agreement: () => import("./sections/AgreementSection").then((m) => m.AgreementSection),
  client: () => import("./sections/ClientDetailsSection").then((m) => m.ClientDetailsSection),
  clients: () => import("./sections/ClientsSection").then((m) => m.ClientsSection),
  tasks: () => import("./sections/TasksSection").then((m) => m.TasksSection),
  attendance: () => import("./sections/AttendanceSection").then((m) => m.AttendanceSection),
  assets: () => import("./sections/AssetsSection").then((m) => m.AssetsSection),
  "client-sops": () => import("./sections/SharedSopsSection").then((m) => m.ClientSopsTabSection),
  time: () => import("./sections/TimeTrackerSection").then((m) => m.TimeTrackerSection),
  invoices: () => import("./sections/InvoicesSection").then((m) => m.InvoicesSection),
  jobs: () => import("./sections/OpenJobsSection").then((m) => m.OpenJobsSection),
  training: () => import("./sections/TrainingSection").then((m) => m.TrainingSection),
  feedback: () => import("./sections/FeedbackSection").then((m) => m.FeedbackSection),
  referrals: () => import("./sections/ReferralsSection").then((m) => m.ReferralsSection),
  sops: () => import("./sections/SopLibrarySection").then((m) => m.SopLibrarySection),
  support: () => import("./sections/RequestSupportSection").then((m) => m.RequestSupportSection),
  resume: () => import("./sections/ResumeSection").then((m) => m.ResumeSection),
  account: () => import("./sections/AccountSection").then((m) => m.AccountSection),
};

const SECTIONS = Object.fromEntries(Object.entries(LOADERS).map(([tab, load]) => [tab, lazySection(load)])) as Record<VaTab, ComponentType>;
const ALL_LOADERS = Object.values(LOADERS);

function Section({ tab }: { tab: VaTab }) {
  const Page = SECTIONS[tab];
  return <Page />;
}
