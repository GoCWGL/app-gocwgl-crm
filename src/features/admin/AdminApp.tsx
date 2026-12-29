"use client";

import { useEffect, type ComponentType } from "react";
import { AppShell, PageHeader } from "@/components/layout";
import { lazySection, usePreloadSections } from "@/components/layout/lazySections";
import { Button, TabBar, Toast } from "@/components/ui";
import { ADMIN_ONLY_TABS, ADMIN_PAGES, CONTACT_VIEWS, SUPER_ADMIN_TABS, TAB_GROUPS, TAB_MENU, type AdminTab } from "@/data/admin";
import { RequireStaff } from "@/utils/auth/guards";
import { canUseMenu, canWriteCrm, isStaffAdmin, isSuperAdmin } from "@/utils/auth/session";
import { useSettings } from "@/utils/hooks/useSettings";
import { useMe } from "@/utils/hooks/useUsers";
import { useSectionChangeSweep } from "@/utils/navigation";
import { AdminSidebar } from "./components/AdminSidebar";
import { NotificationBell } from "./components/NotificationBell";
import { AddClientModal } from "./modals/AddClientModal";
import { EditContactDrawer } from "./modals/EditContactDrawer";
import { VaProfileDrawer } from "./modals/VaProfileDrawer";
import { ViewAsClient } from "./modals/ViewAsClient";
import { NewBuildModal } from "./sections/progress/NewBuildModal";
import { AdminProvider, useAdmin } from "./state/AdminContext";

// Each page downloads when it's opened. Training and SOPs are one page each in the VAs menu and one in the Clients menu.
const LOADERS: Record<AdminTab, () => Promise<ComponentType>> = {
  dashboard: () => import("./sections/dashboard/DashboardSection").then((m) => m.DashboardSection),
  leads: () => import("./sections/contacts/LeadsSection").then((m) => m.LeadsSection),
  clients: () => import("./sections/contacts/ClientsSection").then((m) => m.ClientsSection),
  vas: () => import("./sections/vas/VasSection").then((m) => m.VasSection),
  tags: () => import("./sections/contacts/TagsSection").then((m) => m.TagsSection),
  calendar: () => import("./sections/calendar/CalendarSection").then((m) => m.CalendarSection),
  bonuses: () => import("./sections/affiliates/AffiliatesSection").then((m) => m.ReferralBonusSection),
  billingOverview: () => import("./sections/payments/BillingOverviewSection").then((m) => m.BillingOverviewSection),
  payments: () => import("./sections/payments/PaymentsSection").then((m) => m.PaymentsSection),
  expenses: () => import("./sections/payments/ExpensesSection").then((m) => m.ExpensesSection),
  products: () => import("./sections/payments/ProductsSection").then((m) => m.ProductsSection),
  affiliates: () => import("./sections/affiliates/AffiliatesSection").then((m) => m.AffiliatesSection),
  investorOverview: () => import("./sections/shareholders/InvestorOverviewSection").then((m) => m.InvestorOverviewSection),
  shareholders: () => import("./sections/shareholders/DirectorySection").then((m) => m.DirectorySection),
  capTable: () => import("./sections/shareholders/CapTableSection").then((m) => m.CapTableSection),
  distributions: () => import("./sections/shareholders/DistributionsSection").then((m) => m.DistributionsSection),
  investorUpdates: () => import("./sections/shareholders/InvestorUpdatesSection").then((m) => m.InvestorUpdatesSection),
  dataRoom: () => import("./sections/shareholders/DataRoomSection").then((m) => m.DataRoomSection),
  progress: () => import("./sections/progress/ProgressSection").then((m) => m.ProgressSection),
  media: () => import("./sections/media/MediaSection").then((m) => m.MediaSection),
  email: () => import("./sections/email/EmailSection").then((m) => m.EmailSection),
  forms: () => import("./sections/forms/FormsSection").then((m) => m.FormsSection),
  surveys: () => import("./sections/surveys/SurveysSection").then((m) => m.SurveysSection),
  automation: () => import("./sections/automation/AutomationSection").then((m) => m.AutomationSection),
  reporting: () => import("./sections/reporting/ReportingSection").then((m) => m.ReportingSection),
  bugs: () => import("./sections/bugs/BugsSection").then((m) => m.BugsSection),
  status: () => import("./sections/engagement/StatusSection").then((m) => m.StatusSection),
  training: () => import("./sections/trainings/TrainingsSection").then(({ TrainingsSection }) => function VaTrainingsSection() {
    return <TrainingsSection audience="va" />;
  }),
  sops: () => import("./sections/sops/SopsSection").then(({ SopsSection }) => function VaSopsSection() {
    return <SopsSection audience="va" />;
  }),
  clientStatus: () => import("./sections/engagement/ClientStatusSection").then((m) => m.ClientStatusSection),
  clientTraining: () => import("./sections/trainings/TrainingsSection").then(({ TrainingsSection }) => function ClientTrainingsSection() {
    return <TrainingsSection audience="client" />;
  }),
  clientSops: () => import("./sections/sops/SopsSection").then(({ SopsSection }) => function ClientSopsSection() {
    return <SopsSection audience="client" />;
  }),
  announcements: () => import("./sections/engagement/AnnouncementsSection").then((m) => m.AnnouncementsSection),
  support: () => import("./sections/engagement/SupportSection").then((m) => m.SupportSection),
  feedback: () => import("./sections/engagement/FeedbackSection").then((m) => m.FeedbackSection),
  clientFeedback: () => import("./sections/engagement/ClientFeedbackSection").then((m) => m.ClientFeedbackSection),
  jobs: () => import("./sections/jobs/JobPostingsSection").then((m) => m.JobPostingsSection),
  settings: () => import("./sections/settings/SettingsSection").then((m) => m.SettingsSection),
};

const SECTIONS = Object.fromEntries(Object.entries(LOADERS).map(([tab, load]) => [tab, lazySection(load)])) as Record<AdminTab, ComponentType>;
const ALL_LOADERS = Object.values(LOADERS);

/** Admin CRM: sidebar navigation, one section at a time, plus shared modals. */
export function AdminApp() {
  return (
    <RequireStaff>
      <AdminProvider>
        <AdminLayout />
      </AdminProvider>
    </RequireStaff>
  );
}

function AdminLayout() {
  const { state, update } = useAdmin();
  const { tab, contactView, settingsTab } = state;
  // The page showing: Settings counts each of its own pages.
  const view = tab === "settings" ? settingsTab : contactView;
  // Loads the business currency and time zone every admin screen formats with.
  useSettings();
  const me = useMe().data;
  const canWrite = canWriteCrm(me);
  // Settings › Team › Menus: a page this teammate can't use sends them to their first one (Settings if none).
  const can = (t: AdminTab) => canUseMenu(me, TAB_MENU[t]) && (!SUPER_ADMIN_TABS.has(t) || isSuperAdmin(me)) && (!ADMIN_ONLY_TABS.has(t) || isStaffAdmin(me));
  const allowed = can(tab);
  const firstAllowed = (Object.keys(SECTIONS) as AdminTab[]).find(can) ?? "settings";
  useEffect(() => {
    if (me && !allowed) update({ tab: firstAllowed, editContactId: "" });
  }, [me, allowed, firstAllowed, update]);

  // Start each section at the top of the page, with the top progress sweep.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, view]);
  useSectionChangeSweep(`${tab}:${view}`);
  usePreloadSections(ALL_LOADERS);

  const page = tab === "clients" ? CONTACT_VIEWS[contactView] : ADMIN_PAGES[tab];
  const Section = SECTIONS[tab];

  return (
    <AppShell
      sidebar={<AdminSidebar />}
      overlays={
        <>
          <AddClientModal />
          <NewBuildModal />
          <EditContactDrawer />
          <VaProfileDrawer />
          <ViewAsClient />
          <Toast floating message={state.toast} onClose={() => update({ toast: "" })} />
        </>
      }
    >
      <PageHeader
        kicker={`GOCWGL // ${page.title.toUpperCase()}`}
        title={page.title}
        subtitle={page.subtitle}
        actions={
          <>
            <NotificationBell />
            {canWrite && (
              <>
                {/* Tags only: the Clients page has its own Add client button. */}
                {tab === "tags" && (
                  <Button variant="primary" size="lg" aria-haspopup="dialog" onClick={() => update({ addClientOpen: true })}>
                    + Add client
                  </Button>
                )}
              </>
            )}
          </>
        }
      />
      <GroupTabs />
      {/* Keyed by view so filters reset when switching Contacts / Clients / Inactive, and the entrance replays. */}
      <div className="page-enter" key={tab === "clients" ? (contactView === "all" ? "contacts" : "clients") : tab}>
        {allowed ? <Section /> : <div className="empty-state">You don’t have access to this page. Ask a super admin for access.</div>}
      </div>
    </AppShell>
  );
}

/** Menus that hold several pages (Dashboard, Blueprint Requests): one tab per page the teammate may use. */
function GroupTabs() {
  const { state, goTo } = useAdmin();
  const me = useMe().data;
  const group = TAB_GROUPS.find((g) => g.tabs.some((t) => t.tab === state.tab));
  if (!group) return null;
  const options = group.tabs
    .filter((t) => canUseMenu(me, TAB_MENU[t.tab]))
    .map((t) => ({ value: t.tab, label: t.label, hint: t.hint, icon: t.icon, tone: t.tone }));
  if (options.length < 2) return null;
  return <TabBar label={group.label} value={state.tab} onChange={(t) => goTo(t)} options={options} />;
}
