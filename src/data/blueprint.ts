import type { IconName } from "@/components/ui";
import { BLUEPRINT_OFFER } from "./auth";

// =============================================================================
// The System Blueprint offer in the client portal ("Blueprint & Build"): one project, two phases, two separate payments.
// Same as gocwgl.com/pricing/blueprint (gocwgl-frontend: features/landing/offer.ts, crm-pricing/data.ts, landing/Faq):
// change both together. The Blueprint's price and what it includes are shared with the sign-in page (BLUEPRINT_OFFER).
// =============================================================================

const PRICE = BLUEPRINT_OFFER.price;
const BLUEPRINT_TIME = "15 days";
const BUILD_TIME = "60 days";
const PAYMENT_PLANS = "Payment plans are available for custom CRM builds.";
/** The Care plan has no set price: it depends on the build. */
export const BLUEPRINT_CARE = "The Care plan after launch is quoted in your Blueprint, based on what we build.";

export const BLUEPRINT_PAGE = {
  price: PRICE,
  kicker: "Blueprint & Build",
  title: "Start with the Blueprint.",
  titleAccent: "Then decide on the build.",
  lead: "We map how your business runs and design one system your whole team can follow. You approve the plan and the price. Then we build it.",
  summary: "The Blueprint and Build are priced separately. You’ll see your fixed build price before you decide.",
  closing: `The discovery call is free. The Blueprint is ${PRICE}, paid before we start. The build is a separate price, billed only after you approve the plan and price in writing.`,
};

/** The Blueprint at a glance, in the hero. */
export const BLUEPRINT_FACTS = [
  { value: BLUEPRINT_TIME, label: "to deliver your Blueprint, once it’s paid for and we have the access we need" },
  { value: "2 rounds", label: "of revisions included in your Blueprint" },
  { value: "100%", label: "of the plan is yours to keep, whether or not we build it" },
  { value: "$0", label: "more to pay if you stop after the Blueprint" },
];

/** The two priced steps, side by side. */
export const BLUEPRINT_PRICING = [
  {
    key: "blueprint",
    title: "Step 1: Blueprint",
    price: PRICE,
    terms: `Paid before we start. You keep the plan whether or not you continue. The ${PRICE} is non-refundable once we deliver the plan. If we don’t deliver it, we refund you in full.`,
    listTitle: "What you get",
    items: BLUEPRINT_OFFER.includes,
  },
  {
    key: "build",
    title: "Step 2: Build",
    price: "Quoted in your Blueprint",
    terms: `The price depends on what your Blueprint calls for. It’s a separate fixed price, and we bill it only after you approve the plan and price in writing. ${PAYMENT_PLANS}`,
    listTitle: "What the build covers",
    items: [
      "The system you approved in your Blueprint, built and set up for you",
      `About ${BUILD_TIME} from approval to launch`,
      "Your data imported, and your branding on your own domain",
      "Team training and 90 days of priority support after launch",
      "Unlimited team logins to what we build, with no subscription or per-login fees",
    ],
  },
];

/** "What is a Blueprint?", in plain words. */
export const BLUEPRINT_EXPLAINER = {
  kicker: "Phase 1: the Blueprint",
  title: "What is a Blueprint?",
  lead: "It’s the plan for your business system. An architect draws a house before anyone builds it. We do the same for the way your business runs: who does what, which tools they use, and what happens next.",
  points: [
    { icon: "pipeline", title: "It shows how work moves today", text: "We map each step, from the first enquiry to the follow-up after the work is done, so everyone can see the same picture." },
    { icon: "clipboard", title: "It shows what’s in the way", text: "You get a list of what’s unclear, what’s done twice and which tools don’t connect to each other." },
    { icon: "journal", title: "It shows what to do next", text: "You get the design of your new system, a plan in order of priority, and a fixed price to build it." },
  ] satisfies Array<{ icon: IconName; title: string; text: string }>,
};

export const WHY_BLUEPRINT: Array<{ icon: IconName; title: string; text: string }> = [
  { icon: "card", title: "You know the price first", text: "Your Blueprint includes a fixed build price, so you know what the build costs before you decide on it." },
  { icon: "shield", title: "You decide between the steps", text: "We build only after you approve the plan and price in writing. If you stop after the Blueprint, you owe nothing more." },
  { icon: "users", title: "Designed around your team", text: "The design shows what your managers and employees will see, and what each of them does next." },
  { icon: "bolt", title: "You build only what you need", text: "The Blueprint shows which tools to keep, which to connect and which to replace. If your current tools can do the job, we’ll tell you." },
];

/** What a build can include. A custom CRM is one part of it. */
export const SYSTEM_PARTS: Array<{ icon: IconName; title: string; items: string[] }> = [
  { icon: "bolt", title: "Follow-up automation", items: ["Messages and follow-up reminders for leads and clients", "Email campaigns and automation workflows"] },
  { icon: "funnel", title: "Funnels", items: ["Forms, landing pages and your website pages", "Course sales pages with inquiry and registration forms"] },
  { icon: "calendar", title: "Booking", items: ["Appointments, sessions and a shared team calendar", "Booking calendars that work on any website"] },
  { icon: "chart", title: "Reporting", items: ["A dashboard with your key numbers", "Lead, sales, revenue and client reports"] },
  { icon: "lock", title: "Client portal", items: ["Session recordings, announcements and shared documents", "Appointments, goals and milestones"] },
  { icon: "users", title: "Custom CRM", items: ["Leads, contacts, companies and your sales pipeline", "Client records, tasks, invoices and online payments"] },
];
export const LARGER_BUILDS =
  "Larger builds can add custom modules, multi-step automations, a full course platform, custom reports and large data moves. Your Blueprint also estimates third-party costs, such as email, SMS, payment or video hosting services.";

/** "Request a Blueprint": team sizes, and common tools to tap. */
export const BLUEPRINT_TEAM_SIZES = ["Just me", "2–5 people", "6–15 people", "16–50 people", "More than 50"];
export const BLUEPRINT_TOOLS = ["Spreadsheets", "Gmail", "Google Calendar", "Facebook", "WhatsApp", "GoHighLevel", "HubSpot", "QuickBooks", "Stripe", "Zapier"];

/** From the first call to launch. */
export const BLUEPRINT_STEPS = [
  { title: "Free discovery call", desc: "You tell us how your business runs and what feels unclear. We check that we’re a good fit." },
  {
    title: "Phase 1: Blueprint",
    desc: `We map how your business runs, find what’s unclear or disconnected, and design the system. It’s ${PRICE}, paid before we start, and it includes your fixed build price.`,
  },
  {
    title: "Your approval",
    desc: "You approve the Blueprint and the build price in writing. We don’t start building or bill you for the build before this. If you don’t continue, you keep the plan and owe nothing more.",
  },
  {
    title: "Phase 2: Build",
    desc: `We build the system you approved in about ${BUILD_TIME}, with weekly updates in Build progress. Anything outside the approved Blueprint is quoted separately.`,
  },
  { title: "Train and go live", desc: "We move your data in, train your team and launch together." },
];

export const BLUEPRINT_FAQ = [
  {
    q: `What do I get for ${PRICE}?`,
    a: "The full plan for your system: a map of your current workflow, a list of gaps and disconnected tools, the recommended system design, a prioritized action plan and a fixed build price. Two rounds of revisions are included.",
  },
  {
    q: "How do the payments work?",
    a: `There are two separate payments. The Blueprint is ${PRICE}, paid before we start. The build has its own fixed price, stated in your Blueprint, and we bill it only after you approve the plan and price in writing. ${PAYMENT_PLANS}`,
  },
  {
    q: `Does the ${PRICE} count toward the build?`,
    a: "No. The Blueprint and Build are priced separately. The Blueprint pays for the plan, and the plan is yours to keep.",
  },
  { q: `Is the ${PRICE} refundable?`, a: `Not once we’ve delivered your Blueprint. If we don’t deliver it, we refund the ${PRICE} in full.` },
  { q: "What if I stop after the Blueprint?", a: "You keep the plan and owe nothing more." },
  {
    q: "How long does it take?",
    a: `The Blueprint takes ${BLUEPRINT_TIME}: calendar days, counted from when your Blueprint is paid for and we have the access we need. The build takes about ${BUILD_TIME}, counted from when you approve your Blueprint in writing, with weekly updates in Build progress.`,
  },
  {
    q: "What decides the price of my build?",
    a: "What your Blueprint calls for. A few connected tools are a smaller build than a full system. Custom modules, advanced automations, a full course platform and large data moves make a build larger.",
  },
  {
    q: "Do I have to buy a CRM?",
    a: "No. A custom CRM is one part we may recommend, when the Blueprint shows it’s the right fit. If your current tools can do the job, we’ll tell you.",
  },
  {
    q: "Can you work with our current tools and website?",
    a: "Yes, where they fit. The Blueprint shows which tools to keep, which to connect and which to replace. The booking calendars and forms we build come with embed codes that work on any website.",
  },
  {
    q: "Do I own what you build?",
    a: "Yes. Everything we build and every record in it is yours, and you can export your data at any time. It runs on your own domain, with your branding.",
  },
  {
    q: "Is there a monthly fee?",
    a: `There’s no subscription or per-login fee for what we build. Third-party services, such as email, SMS or payments, can have their own costs, and your Blueprint estimates them. A Care plan covers security updates, backups and monitoring, keeping your code up to date, and unlimited revisions. ${BLUEPRINT_CARE}`,
  },
  {
    q: "Can you move our data?",
    a: "Yes. We import your spreadsheets and data from your current CRM, whether that’s GoHighLevel, HubSpot, Zoho or something else, so you start with your history in place. Large or complex moves cost more, and the price is in your Blueprint.",
  },
  {
    q: "What’s the difference between a revision and a new feature?",
    a: "A revision changes something already in your system: wording, fields, layout, pipeline stages, an automation’s timing. A new feature adds something it doesn’t do yet: a new menu, record type, integration or report. Revisions are unlimited with the Care plan; new features are quoted.",
  },
  {
    q: "Can I add to my system later?",
    a: "Yes. Once your system is launched and you and GoCWGL both mark it complete, each new feature starts at $100, depending on how complex it is. We quote it before any work starts.",
  },
];
