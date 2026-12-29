import type { CrmPaymentPlan } from "@/utils/api/models";
import type { IconName } from "@/components/ui";
import type { Tone } from "@/lib/tones";

// =============================================================================
// Client portal copy and options (pure UI constants). Everything the client or
// the server creates (to-dos, funnels, invoices, reports…) comes from the API.
// =============================================================================

// ------------------------------------------------------------------ Types
export type PortalTab =
  | "dashboard"
  | "funnels"
  | "crm"
  | "attendance"
  | "assets"
  | "journal"
  | "team"
  | "agreement"
  | "vateam"
  | "projects"
  | "ratings"
  | "build"
  | "support"
  | "billing"
  | "training"
  | "sops"
  | "affiliate"
  | "account"
  | "recordings"
  | "appointments"
  | "announcements"
  | "documents"
  | "forms";

/** Old ?tab= links that point at a page with a new name. */
export const PORTAL_TAB_ALIASES: Record<string, PortalTab> = { va: "team", invoices: "billing", overview: "dashboard", feedback: "ratings", live: "attendance", vaprojects: "projects", tasks: "projects" };

export type FunnelStatus = "live" | "build" | "pay" | "queued" | "quote";
export type FunnelTypeKey = "lead" | "booking" | "webinar" | "sales" | "membership" | "custom";
export type FunnelPackageKey = "foundation" | "bundle" | "vip";
/**
 * "growth" (Growth CRM) and "custom" (Premium CRM, which was called Custom CRM) are no longer
 * offered: requests made for them keep their names, prices and plans. "upgrade" takes a client paying for Growth to
 * Premium; "simple" only on older requests. Everyone else asks for a "build": the System Blueprint (see data/blueprint.ts).
 */
export type CrmPackageKey = "simple" | "growth" | "custom" | "upgrade" | "build";

/** What the client fills in when requesting a funnel (the API's FunnelRequestIn, minus the name). */
export type FunnelRequestDetails = {
  typeKey: FunnelTypeKey;
  offer: string;
  audience: string;
  notes: string;
  /** Missing on requests from before packages. */
  package?: FunnelPackageKey;
};

export type SocialKey = "facebook" | "instagram" | "tiktok" | "linkedin" | "youtube" | "x" | "google";
export type CustomLink = { id: string; label: string; url: string; touched: boolean };

// ------------------------------------------------------------- Navigation
export const PORTAL_PAGES: Record<PortalTab, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "Your VA team right now, and everything that needs a look." },
  funnels: { title: "Funnels", subtitle: "The funnels built for you, how they perform, and requests for new ones." },
  crm: { title: "System Blueprint", subtitle: "The plan for your business system, your builds, and the progress on everything GoCWGL is building for you." },
  attendance: { title: "Attendance", subtitle: "When your VAs clock in and out, and whether they're on time for the schedule you set." },
  assets: { title: "Assets", subtitle: "Logins, links and notes your VAs need. You choose which VA can see each one." },
  journal: { title: "VA tracker", subtitle: "Everything your VAs logged for your business, day by day." },
  team: { title: "Request VA", subtitle: "Ask GoCWGL for a VA, and follow each request until you're matched." },
  agreement: { title: "Agreement", subtitle: "Your GoCWGL VA agreement: the maintenance and training fees, billing and when to pay. Come back anytime to check it." },
  vateam: { title: "Team", subtitle: "The virtual assistants working with your business right now." },
  projects: { title: "Tasks & projects", subtitle: "Tasks go to the VAs already on your team. Projects are one-time work that needs specific skills, done by a different VA." },
  ratings: { title: "Ratings", subtitle: "Rate each VA on your team. Ratings go to GoCWGL and help us support them." },
  build: { title: "Build progress", subtitle: "Follow along as we build your system." },
  support: { title: "Request support", subtitle: "Ask for changes, report a problem, or message your team." },
  billing: { title: "Invoices", subtitle: "Invoices from your VAs and from GoCWGL." },
  training: { title: "Training", subtitle: "Short lessons from GoCWGL on getting the most from your VA team." },
  sops: { title: "SOPs", subtitle: "Your own SOPs for your VAs, and step-by-step guides from GoCWGL." },
  affiliate: { title: "Affiliate", subtitle: "Everyone you referred to GoCWGL, and the bonus for each." },
  account: { title: "Account", subtitle: "Your profile, alerts, password & 2-step verification, and who can see this portal." },
  recordings: { title: "My Recordings", subtitle: "Recordings of your sessions with GoCWGL, to watch again anytime." },
  appointments: { title: "My Appointments", subtitle: "Your calls with GoCWGL: what's coming up, and the ones you've had." },
  announcements: { title: "Announcements", subtitle: "News from GoCWGL: new features, changes and things to know." },
  documents: { title: "My Documents", subtitle: "Files you and GoCWGL share: blueprints, guides, logos and anything else for your system." },
  forms: { title: "My Forms", subtitle: "Forms GoCWGL asks you to fill in, and the answers you've sent." },
};

/**
 * "About this page": what each portal page is for and what the client can do there, shown in a card under the
 * page title (PageGuide). Plain words for someone opening the page for the first time.
 */
/** One side of a side-by-side comparison in "About this page" (Tasks vs Projects). */
export type PortalGuideCompare = {
  title: string;
  icon: IconName;
  tone: "brand" | "purple";
  /** Who it's for, in a pill next to the title. */
  tag: string;
  /** Same labels, in the same order, on both sides. */
  rows: Array<{ label: string; value: string }>;
};

export const PORTAL_PAGE_GUIDE: Record<PortalTab, { purpose: string; points: string[]; compare?: [PortalGuideCompare, PortalGuideCompare] }> = {
  dashboard: {
    purpose: "Your starting point. It sums up your VA team, your open tasks, your builds and anything waiting on you.",
    points: ["See who's working right now and your hours this week", "Jump to open tasks, unpaid invoices and build to-dos", "Click any card to open the page behind it"],
  },
  funnels: {
    purpose: "Everything about the funnels GoCWGL builds for you: the ones you have, new ones to request, and how each build is going.",
    points: ["Your funnel builds: live funnels and the ones being built", "Request Funnel: compare the packages and send a request", "Build progress: the timeline and the to-dos we need from you"],
  },
  crm: {
    purpose: "Your business system with GoCWGL, from the Blueprint to the changes you want after it launches.",
    points: ["Request Blueprint: see what you get and the price, tell us what you need, and book a free call", "Your builds and their build progress", "After launch: ask for revisions or new features"],
  },
  recordings: {
    purpose: "Every recorded session with GoCWGL (discovery, blueprint, training) in one place.",
    points: ["Watch a recording again whenever you need it", "Read the notes your team added", "New recordings show up here after each session"],
  },
  appointments: {
    purpose: "Your calls with GoCWGL, so you always know what's next.",
    points: ["See your upcoming calls and join with one click", "Look back at the calls you've had", "Book a new call when you need one"],
  },
  announcements: {
    purpose: "Updates from GoCWGL about your system and our services.",
    points: ["Pinned updates stay at the top", "Read new features, changes and tips", "Open the link on an update for more"],
  },
  documents: {
    purpose: "The files for your system, shared between you and GoCWGL.",
    points: ["Download what your team shares with you", "Upload logos, spreadsheets or anything we need", "Remove files you uploaded"],
  },
  forms: {
    purpose: "Forms GoCWGL needs from you, like onboarding questions before your blueprint call.",
    points: ["Open a form and send your answers", "See when you last sent each one", "Read the answers you've sent"],
  },
  attendance: {
    purpose: "Checks that your VAs show up on time. It compares each VA's clock-ins and clock-outs to the schedule you set.",
    points: ["See today's clock-ins, late starts and early finishes", "Look back day by day for each VA", "Set each VA's schedule, work days and grace time"],
  },
  assets: {
    purpose: "A safe place for the logins, links and notes your VAs need to do their work.",
    points: ["Add a login or link once instead of sending it in chat", "Choose exactly which VAs can see each one", "Update or remove access at any time"],
  },
  journal: {
    purpose: "A day-by-day record of what your VAs did for your business, from their time tracker.",
    points: ["See the time logged and the tasks each VA completed", "Filter by VA, date, project code or tag", "Use it to check hours before an invoice"],
  },
  team: {
    purpose: "Where you ask GoCWGL for a virtual assistant and follow the hiring until you're matched.",
    points: ["Request a VA: the role, the hours and what you need", "Follow each request: review, finding candidates, interviews", "Review applicants when GoCWGL shares them"],
  },
  agreement: {
    purpose: "Your VA agreement with GoCWGL, kept here so you can check the terms whenever you need to.",
    points: ["The maintenance and training fees", "How billing works and when payments are due", "Confirm you've read it, then come back to check it anytime"],
  },
  vateam: {
    purpose: "Meet the virtual assistants working with your business right now.",
    points: ["See how many VAs are working for you right now", "Open a VA for their profile, tracker and ratings", "Answer rate requests from your VAs"],
  },
  projects: {
    purpose: "Two ways to give work to VAs. Request a task for everyday work your team knows how to do, or a project for one-time work that needs skills they don't have.",
    points: [],
    compare: [
      {
        title: "Task",
        icon: "clipboard",
        tone: "brand",
        tag: "Your current VAs",
        rows: [
          { label: "Who does it", value: "A VA already on your team. You pick the main VA and any backups." },
          { label: "What it's for", value: "Everyday work your VAs know how to do." },
          { label: "How often", value: "Ongoing. Request as many as you need." },
          { label: "Afterwards", value: "Your VA keeps working with you as usual." },
        ],
      },
      {
        title: "Project",
        icon: "briefcase",
        tone: "purple",
        tag: "A new, skilled VA",
        rows: [
          { label: "Who does it", value: "A different VA that GoCWGL assigns for the skills it needs." },
          { label: "What it's for", value: "One-time work your VAs don't know how to complete." },
          { label: "How often", value: "Once, with a due date and a payment GoCWGL quotes." },
          { label: "Afterwards", value: "The VA's work ends. They only become a daily VA if you ask and they agree." },
        ],
      },
    ],
  },
  ratings: {
    purpose: "Tell GoCWGL how each VA is doing. Your ratings help us coach and support them.",
    points: ["Rate each VA on your team", "Add a comment about what's going well or not", "Rate again whenever things change"],
  },
  build: {
    purpose: "Follow along as GoCWGL builds your system.",
    points: ["See each phase of the build and where it is", "Find the to-dos we need from you", "Read the updates your team posts"],
  },
  support: {
    purpose: "Your line to the GoCWGL team for anything about your system or your VAs.",
    points: ["Ask for a change or a new feature", "Report something that's broken", "Message your team and follow each request's status"],
  },
  billing: {
    purpose: "All your invoices in one place: from your VAs and from GoCWGL.",
    points: ["See what's waiting for payment and what's paid", "Open an invoice for the hours and the breakdown", "Find how to pay each one"],
  },
  training: {
    purpose: "Short lessons from GoCWGL on working well with your VA team.",
    points: ["Watch or read each lesson at your own pace", "Track which lessons you've finished", "Come back to any lesson later"],
  },
  sops: {
    purpose: "Step-by-step instructions (SOPs) for your VAs, so work is done the same way every time.",
    points: ["Write your own SOPs and share them with your VAs", "Read GoCWGL's ready-made guides", "Keep them up to date as your process changes"],
  },
  affiliate: {
    purpose: "Earn a bonus for referring other businesses to GoCWGL.",
    points: ["Share your referral ID", "See every business you referred and when they joined", "Track the bonus you earn for each one"],
  },
  account: {
    purpose: "Your own settings for this portal.",
    points: ["Update your profile and photo", "Choose your email alerts", "Change your password, set up 2-step verification, and manage who can see this portal"],
  },
};

/** One page in the portal menu. `view` opens one tab of that page (System Blueprint, Funnels and VA tracker have tabs). */
export type PortalMenuItem = {
  key: string;
  tab: PortalTab;
  label: string;
  icon: IconName;
  view?: "builds" | "packages" | "progress" | CrmAfterLaunchView;
  /** Shown only once the client has an active VA: new clients don't see it yet. */
  needsVa?: boolean;
  /** Stands out in the brand orange (Request Blueprint, Request Funnel). */
  highlight?: boolean;
};

/** A category in the menu that opens its own second sidebar listing its pages (under headings). */
export type PortalFlyout = {
  key: string;
  label: string;
  icon: IconName;
  /** One line under the panel title. */
  description: string;
  groups: Array<{ title?: string; needsVa?: boolean; items: PortalMenuItem[] }>;
};

export type PortalMenuEntry = PortalMenuItem | PortalFlyout;

export const isPortalFlyout = (e: PortalMenuEntry): e is PortalFlyout => "groups" in e;

const page = (tab: PortalTab, label: string, icon: IconName, extra?: Partial<PortalMenuItem>): PortalMenuItem => ({
  key: tab,
  tab,
  label,
  icon,
  ...extra,
});

/** System Blueprint pages that open once a build is launched: change what's built, or ask for something new. */
export type CrmAfterLaunchView = "revisions" | "features";

/** Build pages (System Blueprint, Funnels) share the same three tabs. */
const buildPages = (tab: "crm" | "funnels", builds: string, request: string, icon: IconName): PortalMenuItem[] => [
  // First and highlighted: where the client asks for a new one (the packages to pick from).
  page(tab, request, "sparkle", { key: `${tab}-packages`, view: "packages", highlight: true }),
  page(tab, builds, icon, { key: `${tab}-builds`, view: "builds" }),
  page(tab, "Build progress", "gauge", { key: `${tab}-progress`, view: "progress" }),
];

/**
 * The client portal menu, the same way as the admin's: System Blueprint (key "crm"), Funnel and VA each open their own second sidebar with
 * their pages, and the main menu shrinks to its icons beside it.
 */
export const PORTAL_MENU: Array<{ title: string; items: PortalMenuEntry[] }> = [
  { title: "Overview", items: [page("dashboard", "Dashboard", "grid")] },
  {
    title: "Services",
    items: [
      {
        key: "crm-menu",
        label: "System Blueprint",
        icon: "clipboard",
        description: "Your Blueprint, builds and progress",
        groups: [
          { items: buildPages("crm", "Your builds", "Request Blueprint", "rocket") },
          {
            title: "After launch",
            items: [
              page("crm", "Revisions", "edit", { key: "crm-revisions", view: "revisions" }),
              page("crm", "New features", "bolt", { key: "crm-features", view: "features" }),
            ],
          },
          { title: "My Account", items: [page("account", "My Profile", "user", { key: "crm-profile" })] },
          {
            title: "My Sessions",
            items: [page("recordings", "My Recordings", "video"), page("appointments", "My Appointments", "calendar")],
          },
          {
            title: "Updates & Resources",
            items: [
              page("announcements", "Announcements", "bell"),
              page("documents", "My Documents", "folder"),
              page("forms", "My Forms", "form"),
            ],
          },
        ],
      },
      {
        key: "funnel-menu",
        label: "Funnel",
        icon: "funnel",
        description: "Your funnels, packages and progress",
        groups: [{ items: buildPages("funnels", "Your funnel builds", "Request Funnel", "funnel") }],
      },
      {
        key: "vas",
        label: "Hire a VA",
        icon: "briefcase",
        description: "Your virtual assistant team and their work",
        groups: [
          { title: "Hiring", items: [page("team", "Request VA", "briefcase"), page("agreement", "Agreement", "shield")] },
          {
            title: "Your team",
            needsVa: true,
            items: [page("vateam", "Team", "users"), page("projects", "Tasks & projects", "clipboard"), page("assets", "Assets", "lock")],
          },
          {
            title: "Time & activity",
            needsVa: true,
            items: [
              page("journal", "VA tracker", "journal"),
              page("attendance", "Attendance", "calendarCheck"),
            ],
          },
          { title: "Feedback", needsVa: true, items: [page("ratings", "Ratings", "star")] },
          { title: "Learn", needsVa: true, items: [page("training", "Training", "graduation"), page("sops", "SOPs", "form")] },
        ],
      },
    ],
  },
  { title: "Earn", items: [page("affiliate", "Affiliate", "gift")] },
  {
    title: "Account",
    items: [
      page("support", "Request support", "lifebuoy", { needsVa: true }),
      page("billing", "Invoices", "invoice"),
    ],
  },
];

/** Every page in the menu, with whether it needs an active VA (its own flag or its heading's). */
const PORTAL_MENU_PAGES: Array<{ item: PortalMenuItem; group: string; needsVa: boolean }> = PORTAL_MENU.flatMap((g) =>
  g.items.flatMap((e) =>
    isPortalFlyout(e)
      ? e.groups.flatMap((fg) => fg.items.map((item) => ({ item, group: e.label, needsVa: !!(fg.needsVa || item.needsVa) })))
      : [{ item: e, group: g.title, needsVa: !!e.needsVa }],
  ),
);

/** The menu category a page belongs to ("Hire a VA"), for the page kicker. */
export const PORTAL_GROUP_OF: Partial<Record<PortalTab, string>> = Object.fromEntries(
  // Account is also opened from the profile button, so it keeps its own "My account" kicker.
  PORTAL_MENU_PAGES.filter((p) => p.item.tab !== "account").map((p) => [p.item.tab, p.group]),
);

export const ALERT_OPTIONS = [
  { key: "report", label: "Daily report email", desc: "Your numbers every morning at 7:00 AM" },
  { key: "lead", label: "New lead alerts", desc: "An email the moment someone signs up" },
  { key: "build", label: "Build updates", desc: "When your GoCWGL team posts progress" },
] as const;


export const SOCIAL_NETWORKS: Array<{
  key: SocialKey;
  label: string;
  short: string;
  tone: Tone;
  placeholder: string;
  hosts: string[];
}> = [
  { key: "facebook", label: "Facebook", short: "Fb", tone: "sky", placeholder: "facebook.com/yourpage", hosts: ["facebook.com", "fb.com"] },
  { key: "instagram", label: "Instagram", short: "Ig", tone: "pink", placeholder: "instagram.com/yourhandle", hosts: ["instagram.com"] },
  { key: "tiktok", label: "TikTok", short: "Tt", tone: "ink", placeholder: "tiktok.com/@yourhandle", hosts: ["tiktok.com"] },
  { key: "linkedin", label: "LinkedIn", short: "In", tone: "cyan", placeholder: "linkedin.com/company/yourbusiness", hosts: ["linkedin.com"] },
  { key: "youtube", label: "YouTube", short: "Yt", tone: "red", placeholder: "youtube.com/@yourchannel", hosts: ["youtube.com", "youtu.be"] },
  { key: "x", label: "X (Twitter)", short: "X", tone: "ink", placeholder: "x.com/yourhandle", hosts: ["x.com", "twitter.com"] },
  { key: "google", label: "Google Business Profile", short: "G", tone: "green", placeholder: "g.page/yourbusiness", hosts: ["g.page", "google.com", "maps.app.goo.gl", "goo.gl"] },
];

// ----------------------------------------------------------------- Support
export const REQUEST_TYPES = {
  change: { label: "Change request", titlePh: "e.g. Add testimonials to my landing page", detailsPh: "What would you like changed, and where?" },
  feature: { label: "New feature", titlePh: "e.g. Add a second booking calendar", detailsPh: "Describe what you want and why it would help." },
  bug: { label: "Something is broken", titlePh: "e.g. My form is not sending emails", detailsPh: "What happened? What did you expect? When did it start?" },
  question: { label: "Question", titlePh: "e.g. How do I export my leads?", detailsPh: "Ask anything about your system." },
  feedback: {
    label: "Feedback",
    titlePh: "e.g. The dashboard is easy to follow",
    detailsPh: "What do you like about the portal, what’s confusing, and what would make it better?",
  },
} as const;

export type RequestType = keyof typeof REQUEST_TYPES;

export const BUG_AREAS = ["Landing page", "Forms", "Booking calendar", "Emails & automations", "Payments", "Reports", "Something else"];
/** Request priorities (the API's Priority values) with friendlier labels. */
export const PRIORITIES: Array<{ value: "Low" | "Medium" | "High" | "Critical"; label: string }> = [
  { value: "Low", label: "Low" },
  { value: "Medium", label: "Medium" },
  { value: "High", label: "High" },
  { value: "Critical", label: "Critical — my system is down" },
];

// --------------------------------------------------------- Funnel requests
/** Descriptions for each funnel type. Names, steps and prices come from GET /portal/funnels/catalog. */
export const FUNNEL_TYPE_COPY: Record<FunnelTypeKey, string> = {
  lead: "Free guide or checklist in exchange for an email.",
  booking: "Landing page that gets people to book a call.",
  webinar: "Registration, reminders and replay pages.",
  sales: "Sell a product or package with online payment.",
  membership: "Recurring membership with onboarding.",
  custom: "Something else. Describe it in the details below.",
};

/** What each package includes (gocwgl.com/#pricing); labels and prices come from the catalog. */
export const FUNNEL_PACKAGE_COPY: Record<FunnelPackageKey, { tagline: string; tag?: string; includes: string[] }> = {
  foundation: {
    tagline: "The plumbing on its own.",
    includes: ["Pipeline / CRM setup", "Custom-coded funnel, hosted by us", "Email automation tied to the funnel", "Calendar booking built in"],
  },
  bundle: {
    tagline: "Everything connected, reporting included.",
    includes: [
      "Everything in Foundation Build",
      "Campaign email, social post and Canva graphic prompt templates",
      "AI-powered daily reporting emails",
      "Loyalty rate on future funnels",
    ],
  },
  vip: {
    tagline: "For existing Full Bundle clients.",
    includes: ["An additional custom-coded funnel", "Hosted on the same infrastructure", "Loyalty rate, accounts already in place"],
  },
};

// ------------------------------------------------------------- CRM builds
/** Where "Book a call" sends clients for a CRM build: the CRM discovery call calendar (gets ?package=simple|custom). Invoiced by the team with a Wise payment link. */
export const CRM_BOOKING_URL = "https://app.gocwgl.com/book/gocwgl-crm-discovery-call";

/** Where "Become a client" on the sign-in page sends someone who picked a CRM, once their request is sent (gets ?notes=). */
export const STRATEGY_CALL_URL = "https://app.gocwgl.com/book/gocwgl-strategy-call";

/**
 * Whether to offer this client the upgrade from Growth to Premium (the API checks the same): they've made their first
 * Growth payment (in full or the down payment), and don't have Premium yet (a Premium CRM with a payment made) or an
 * upgrade they asked for already. Declined requests don't count.
 */
export const canUpgradeCrm = (requests: Array<{ package: string; status: string; paymentsPaid: number }>) => {
  const live = requests.filter((r) => r.status !== "declined");
  const premium = live.some((r) => r.package === "upgrade" || (r.package === "custom" && r.paymentsPaid > 0));
  return !premium && live.some((r) => r.package === "growth" && r.paymentsPaid > 0);
};

/**
 * How a client pays for a CRM build: once, or a down payment then 6 or 12 monthly payments. Same as the API's
 * CRM_PACKAGE_PLANS. `payments` counts every invoice (the down payment is the first); `paymentCents` is the monthly
 * amount (the whole price for a one-time payment).
 */
export type CrmPaymentPlanKey = CrmPaymentPlan;
export type CrmPaymentPlanOption = {
  key: CrmPaymentPlanKey;
  label: string;
  payments: number;
  months: number;
  downCents: number;
  paymentCents: number;
  totalCents: number;
};
const oneTime = (cents: number): CrmPaymentPlanOption => ({
  key: "one_time", label: "One-time payment", payments: 1, months: 0, downCents: 0, paymentCents: cents, totalCents: cents,
});
const monthly = (key: CrmPaymentPlanKey, months: 6 | 12, paymentCents: number, downCents = 0): CrmPaymentPlanOption => ({
  key, label: `${months}-month plan`, payments: months + (downCents ? 1 : 0), months, downCents, paymentCents,
  totalCents: downCents + months * paymentCents,
});
/** The plans on Growth, Premium and upgrade requests. Only the upgrade can still be requested. */
const CRM_PLANS: Record<"growth" | "custom" | "upgrade", CrmPaymentPlanOption[]> = {
  growth: [oneTime(850_000), monthly("6_months_down", 6, 85_000, 340_000), monthly("12_months_down", 12, 42_500, 340_000)],
  custom: [oneTime(1_500_000), monthly("6_months_down", 6, 150_000, 600_000), monthly("12_months_down", 12, 75_000, 600_000)],
  upgrade: [oneTime(650_000), monthly("6_months_down", 6, 65_000, 260_000), monthly("12_months_down", 12, 32_500, 260_000)],
};
/** The older equal-payment plans (no down payment): no longer offered; requests made on them keep these amounts. */
const OLD_CRM_PLANS: Partial<Record<string, CrmPaymentPlanOption[]>> = {
  growth: [monthly("6_months", 6, 152_700), monthly("12_months", 12, 79_700)],
  custom: [monthly("6_months", 6, 269_700), monthly("12_months", 12, 139_700)],
};
/** A "build" has no set price or plan: both come from the client's Blueprint. */
export const pricedInBlueprint = (pkg: string | undefined) => pkg === "build";
/** A package's payment options (Simple CRM was one-time only, at its own price). */
export const crmPlansFor = (pkg: string | undefined): CrmPaymentPlanOption[] =>
  pkg === "growth" || pkg === "custom" || pkg === "upgrade" ? CRM_PLANS[pkg] : [oneTime(CRM_PACKAGES.simple.priceCents)];
export const crmPlanOf = (key: string | undefined, pkg: string | undefined = "custom") => {
  const plans = crmPlansFor(pkg);
  return [...plans, ...(OLD_CRM_PLANS[pkg ?? ""] ?? [])].find((p) => p.key === key) ?? plans[0];
};
/** What payment `n` of a plan is (1 = the first: the down payment, when there is one). */
export const crmPaymentCents = (o: CrmPaymentPlanOption, n: number) => (o.downCents && n === 1 ? o.downCents : o.paymentCents);
/** "$3,400 down + $850/month for 6 months", or "$8,500" for a one-time payment. */
export const crmPlanSummary = (o: CrmPaymentPlanOption, cents: (n: number) => string) =>
  o.payments === 1
    ? cents(o.paymentCents)
    : `${o.downCents ? `${cents(o.downCents)} down + ` : ""}${cents(o.paymentCents)}/month for ${o.months} months`;

type CrmPackageCopy = {
  label: string;
  /** Missing for a "build": its price comes from the client's Blueprint. */
  priceCents?: number;
  kind: string;
  tagline: string;
  timeline: string;
};

export const CRM_PACKAGES = {
  simple: {
    label: "Simple CRM",
    priceCents: 1_000_000,
    kind: "Simple CRM",
    tagline: "Everything a growing business needs to track leads and close deals.",
    timeline: "About 8–10 weeks",
  },
  growth: {
    label: "Growth CRM",
    priceCents: 850_000,
    kind: "Business Growth CRM",
    tagline: "The complete CRM for smaller teams: leads, clients, sessions and payments in one place.",
    timeline: "About 12–15 weeks after approval",
  },
  custom: {
    label: "Premium CRM",
    priceCents: 1_500_000,
    kind: "Advanced Business CRM",
    tagline: "Everything in Growth, plus advanced automation, custom modules and a full course platform.",
    timeline: "About 12–15 weeks after approval",
  },
  upgrade: {
    label: "Upgrade to Premium",
    priceCents: 650_000,
    kind: "From your Growth CRM",
    tagline: "Add advanced automation, custom modules and a full course platform to the Growth CRM you already have. You pay only the difference.",
    timeline: "Timeline set in your upgrade quote",
  },
  build: {
    label: "System Blueprint",
    kind: "Blueprint & Build",
    tagline: "The plan for your business system, then the build if you approve it.",
    timeline: "Blueprint in 15 days, build about 60 days after approval",
  },
} satisfies Record<CrmPackageKey, CrmPackageCopy>;

/**
 * The yearly Care plan after launch: keeps the system secure and up to date, with unlimited revisions to what's built.
 * The price (after a free first year) is only for clients
 * with a Growth, Premium or older CRM; everyone else's is quoted in their Blueprint. New features are quoted separately
 * (`CRM_FEATURE_FROM_CENTS`).
 */
export const CRM_CARE_PLAN = {
  priceCents: 80_000,
  includes: [
    "Security updates, backups and monitoring",
    "Code, libraries and hosting kept up to date",
    "Unlimited revisions to what’s already built",
  ],
};

/** New features (new menus, records, integrations, reports) start at this once the build is complete. */
export const CRM_FEATURE_FROM_CENTS = 10_000;

/**
 * Pages a client only gets once they have an active VA. Tasks & projects, under "Your team", can show before: its
 * Projects tab follows project requests (the page decides with useWorkTabs).
 */
export const VA_ONLY_TABS = new Set<PortalTab>(PORTAL_MENU_PAGES.filter((p) => p.needsVa && p.item.tab !== "projects").map((p) => p.item.tab));

/** Pages switched off for now: not in the menu, and links to them open the dashboard. */
export const HIDDEN_PORTAL_TABS = new Set<PortalTab>([]);
