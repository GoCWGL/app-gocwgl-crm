import type { Tone } from "@/lib/tones";

// -----------------------------------------------------------------------------
// Sign-in page copy and options (pure UI constants). Accounts and roles come from the API.
// -----------------------------------------------------------------------------

export type BrandRow = { icon: string; label: string; value: string; tone: Tone };

/** Left-hand brand panel on the sign-in page. */
export const BRAND_PANEL = {
  kicker: "// CLIENT PORTAL",
  title: "Watch your system work, live.",
  body: "See your funnels, build progress and transactions, all in one portal.",
  panelTitle: "YOUR SYSTEM · ALL GREEN",
  rows: [
    { icon: "▲", label: "Funnels online", value: "4 / 4", tone: "green" },
    { icon: "+", label: "Leads captured today", value: "23", tone: "cyan" },
    { icon: "%", label: "Uptime, last 30 days", value: "99.98%", tone: "amber" },
  ] satisfies BrandRow[],
};

/** Sign-in buttons on the login page. Microsoft sign-in still works in the API; add it back here to show it again. */
export const SSO_PROVIDERS: Array<{ id: "google" | "microsoft"; label: string; mark: string; tone: Tone }> = [
  { id: "google", label: "Google", mark: "G", tone: "green" },
];

/** The offer in "Become a client". Same as gocwgl.com/pricing/blueprint: change both together. */
export const BLUEPRINT_OFFER = {
  price: "$250",
  text: "We map how your business runs and design one system your whole team can follow. The plan is yours to keep, whether or not we build it.",
  includes: [
    "A map of your current workflow",
    "A list of gaps and disconnected tools",
    "The recommended system design",
    "A prioritized action plan",
    "A fixed build price",
    "Delivered in 15 days, with two rounds of revisions",
  ],
  build: "A separate fixed price, quoted in your Blueprint and billed only after you approve it.",
  url: "https://www.gocwgl.com/pricing/blueprint",
};
