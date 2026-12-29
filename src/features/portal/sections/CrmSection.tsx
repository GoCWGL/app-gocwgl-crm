"use client";

import { useState } from "react";
import { Badge, Button, Icon, LoadState, TabBar, type TabOption } from "@/components/ui";
import {
  BLUEPRINT_CARE,
  BLUEPRINT_EXPLAINER,
  BLUEPRINT_FACTS,
  BLUEPRINT_FAQ,
  BLUEPRINT_PAGE,
  BLUEPRINT_PRICING,
  BLUEPRINT_STEPS,
  LARGER_BUILDS,
  SYSTEM_PARTS,
  WHY_BLUEPRINT,
} from "@/data/blueprint";
import { CRM_CARE_PLAN, CRM_PACKAGES, canUpgradeCrm, crmPlanOf, crmPlanSummary, pricedInBlueprint, type CrmPackageKey } from "@/data/portal";
import { formatCents } from "@/utils/format/money";
import type { Tone } from "@/lib/tones";
import type { ClientCrmRequestOut } from "@/utils/api/models";
import { formatShort } from "@/utils/format/dates";
import { usePortalBuilds, usePortalCrmRequests } from "@/utils/hooks/useDelivery";
import { useOverview, usePortalTodos } from "@/utils/hooks/usePortal";
import { BuildSection } from "./BuildSection";
import { CrmCompletionCards, CrmFeatures, CrmRevisions, useCrmLaunched } from "./CrmAfterLaunch";
import { BuildCards } from "../components/BuildCards";
import { BlueprintRequestModal } from "../components/BlueprintRequestModal";
import { CrmUpgradeModal } from "../components/CrmUpgradeModal";
import { PayConfirmModal } from "../components/PayConfirmModal";
import { usePortal } from "../state/PortalContext";
import { useShowPackages } from "../lib/vaAccess";

type CrmTab = "builds" | "packages" | "progress" | "revisions" | "features";

/** The client's system builds and open requests, and the System Blueprint page tab that's showing (also used by the menu). */
export function useCrmTab() {
  const query = usePortalBuilds();
  // Every build, funnels included: what gets built depends on the Blueprint.
  const builds = query.data ?? [];
  // Requests not turned into a build yet, plus any still being paid (a fully paid, started one shows as its build).
  const requests = (usePortalCrmRequests().data ?? []).filter(
    (r) => r.status !== "declined" && (!r.projectId || (!!r.invoice && r.paymentsPaid < r.paymentsTotal)),
  );
  const { state } = usePortal();
  const showPackages = useShowPackages("crm");
  // Revisions and New features open once a build is launched.
  const launched = useCrmLaunched();
  // Open on their builds or requests when they have some, otherwise on the Blueprint offer (when the team shows them).
  const picked: CrmTab = state.crmView || (builds.length || requests.length || !showPackages ? "builds" : "packages");
  const hidden = (picked === "packages" && !showPackages) || ((picked === "revisions" || picked === "features") && !launched);
  const tab: CrmTab = hidden ? "builds" : picked;
  return { query, builds, requests, tab, showPackages, launched };
}

/**
 * Whether this client has the CRM service: the team offers it (applying for a Blueprint turns it on), or they
 * already have builds or requests to follow. Until then the whole System Blueprint menu, My Sessions and Updates & Resources
 * included, stays hidden.
 */
export function useHasCrm(): boolean {
  const { builds, requests, showPackages } = useCrmTab();
  return showPackages || builds.length > 0 || requests.length > 0;
}

/** Whether useHasCrm's answer is final: false while the client's settings, builds or requests are still loading. */
export function useCrmKnown(): boolean {
  const overview = useOverview(30);
  const builds = usePortalBuilds();
  const requests = usePortalCrmRequests();
  return overview.isSuccess && builds.isSuccess && requests.isSuccess;
}

/** System Blueprint page: the client's builds, the Blueprint offer to start one, and Build progress (every build's timeline). */
export function CrmSection() {
  const { query, builds, requests, tab, showPackages, launched } = useCrmTab();
  const { update, readOnly } = usePortal();
  const openTodos = (usePortalTodos().data ?? []).filter((t) => !t.done).length;
  const setPicked = (crmView: CrmTab) => update({ crmView });

  return (
    <div className="page-stack">
      <TabBar<CrmTab>
        label="System Blueprint"
        value={tab}
        onChange={setPicked}
        options={([
          { value: "builds", label: "Your builds", hint: "In progress and live", icon: "rocket", count: builds.length },
          { value: "packages", label: "Get a Blueprint", hint: "What’s included and pricing", icon: "sparkle", tone: "purple" },
          { value: "progress", label: "Build progress", hint: "Timelines and your to-dos", icon: "gauge", tone: "brand", count: openTodos || undefined },
          { value: "revisions", label: "Revisions", hint: "Change what’s built", icon: "edit", tone: "cyan" },
          { value: "features", label: "New features", hint: "Add something new", icon: "bolt", tone: "orange" },
        ] satisfies Array<TabOption<CrmTab>>).filter(
          (o) => (showPackages || o.value !== "packages") && (launched || (o.value !== "revisions" && o.value !== "features")),
        )}
      />
      {tab === "progress" ? (
        <BuildSection />
      ) : tab === "revisions" ? (
        <CrmRevisions />
      ) : tab === "features" ? (
        <CrmFeatures />
      ) : tab === "builds" ? (
        <>
        <CrmCompletionCards />
        <LoadState
          query={query}
          loadingText="Loading your builds…"
          isEmpty={!builds.length && !requests.length}
          empty={showPackages ? "No builds yet. It starts with your Blueprint: see Get a Blueprint to request one." : "No builds yet."}
        >
          {requests.length > 0 && (
            <section className="card stack stack--10">
              <span className="kicker">YOUR REQUESTS · {requests.length}</span>
              {requests.map((r) => (
                <CrmRequestRow key={r.id} request={r} readOnly={readOnly} />
              ))}
            </section>
          )}
          {builds.length > 0 && (
            <>
              <div className="section-head">
                <div className="stack stack--2">
                  <h2 className="section-title">Systems we’re building</h2>
                  <span className="text-muted">Everything your GoCWGL team is building for you, with its progress</span>
                </div>
                <Button variant="outline" size="sm" onClick={() => update({ embedsOpen: true })}>
                  <Icon name="code" size={14} /> Embed codes
                </Button>
              </div>
              <BuildCards builds={builds} />
            </>
          )}
        </LoadState>
        </>
      ) : (
        <BlueprintOffer
          onRequested={() => {
            // Back on their requests, where the new one now shows; the booking page is in its own tab.
            setPicked("builds");
            update({ toast: "Request sent to your GoCWGL team. Pick a time for your call in the new tab." });
          }}
        />
      )}
    </div>
  );
}

/** How the client reads their request's invoice. */
const PAYMENT: Record<string, { label: string; tone: Tone }> = {
  Sent: { label: "Awaiting payment", tone: "amber" },
  Overdue: { label: "Overdue", tone: "red" },
  Paid: { label: "Paid", tone: "green" },
  Refunded: { label: "Refunded", tone: "purple" },
};

/** One of the client's requests (a Blueprint, or an older CRM package): where it stands, whether it's paid, and Pay now (its package's Wise link) while it's open. */
function CrmRequestRow({ request: r, readOnly }: { request: ClientCrmRequestOut; readOnly: boolean }) {
  const [paying, setPaying] = useState<"" | "confirm" | "other-name">("");
  const pkg = CRM_PACKAGES[r.package as CrmPackageKey];
  const inv = r.invoice;
  const byHand = pricedInBlueprint(r.package);
  const payment = inv ? (PAYMENT[inv.status] ?? { label: inv.status, tone: "neutral" as Tone }) : null;

  return (
    <div className="crm-request-row">
      <div className="stack stack--2 u-grow">
        <span className="text-strong">
          {r.name} · {pkg?.label ?? r.package}
        </span>
        <span className="text-small">
          Requested {formatShort(r.createdAt)} ·{" "}
          {r.paymentsTotal > 1 &&
            `${crmPlanOf(r.paymentPlan, r.package).label}, ${crmPlanSummary(crmPlanOf(r.paymentPlan, r.package), formatCents)} · ${r.paymentsPaid} of ${r.paymentsTotal} payments made · `}
          {inv
            ? `Invoice ${inv.number} · ${formatCents(inv.totalCents)}${inv.paidAt ? ` · paid ${formatShort(inv.paidAt)}` : inv.dueDate ? ` · due ${formatShort(inv.dueDate)}` : ""}`
            : r.status === "contacted"
              ? r.package === "upgrade"
                ? "Discovery call booked · your invoice comes after you approve the quote"
                : byHand
                  ? `Discovery call booked · if we’re a good fit, your ${BLUEPRINT_PAGE.price} Blueprint invoice comes next`
                  : "Discovery call booked · if we’re a good fit, your Blueprint invoice comes next"
              : byHand && r.status === "started"
                ? "Your build has started · see Build progress"
                : "Your team will review it before your call"}
        </span>
      </div>
      {payment ? (
        <Badge tone={payment.tone} dot>
          {payment.label}
        </Badge>
      ) : (
        <Badge tone="neutral">{byHand ? "Build priced in your Blueprint" : "Not invoiced yet"}</Badge>
      )}
      {inv?.paymentUrl && !readOnly && (
        <>
          <Button variant="primary" size="sm" aria-haspopup="dialog" onClick={() => setPaying("confirm")}>
            Pay {formatCents(inv.totalCents)}
          </Button>
          <Button variant="link" size="sm" onClick={() => setPaying("other-name")}>
            Paid under a different name?
          </Button>
          {paying && (
            <PayConfirmModal
              target={{ number: inv.number, totalCents: inv.totalCents, payUrl: inv.paymentUrl, what: `${pkg?.label ?? "System build"} · ${r.name}` }}
              start={paying}
              onClose={() => setPaying("")}
            />
          )}
        </>
      )}
    </div>
  );
}

/**
 * The Blueprint offer, the same as gocwgl.com/pricing/blueprint. "Request a Blueprint" saves what they need for the
 * team, then sends them to book the discovery call on app.gocwgl.com. The team invoices the Blueprint, then the build.
 */
function BlueprintOffer({ onRequested }: { onRequested: () => void }) {
  const { readOnly } = usePortal();
  const [requesting, setRequesting] = useState<"build" | "upgrade" | null>(null);
  // Growth and Premium aren't offered anymore, but clients paying for Growth were promised the upgrade for the difference.
  const canUpgrade = canUpgradeCrm(usePortalCrmRequests().data ?? []);
  const request = readOnly ? undefined : () => setRequesting("build");
  const RequestModal = requesting === "upgrade" ? CrmUpgradeModal : BlueprintRequestModal;

  return (
    <div className="crm-offer">
      <BlueprintHero onRequest={request} />
      {canUpgrade && <GrowthUpgrade onRequest={readOnly ? undefined : () => setRequesting("upgrade")} />}
      <BlueprintPricing onRequest={request} />
      <WhatIsBlueprint />
      <WhyBlueprint />
      <WhatWeBuild />
      <BlueprintSteps />
      <BlueprintFaq />
      {request && (
        <section className="crm-cta">
          <div className="stack stack--4 u-grow">
            <h2 className="crm-cta__title">Start with the plan for your whole system.</h2>
            <span className="crm-cta__text">{BLUEPRINT_PAGE.closing}</span>
          </div>
          <RequestButton onClick={request} />
        </section>
      )}
      {requesting && (
        <RequestModal
          onClose={() => setRequesting(null)}
          onRequested={() => {
            setRequesting(null);
            onRequested();
          }}
        />
      )}
    </div>
  );
}

function RequestButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="primary" size="lg" aria-haspopup="dialog" onClick={onClick}>
      Request a Blueprint
      <Icon name="arrowRight" strokeWidth={2.4} />
    </Button>
  );
}

/** Eyebrow, title and lead above a section. */
function BlockHead({ kicker, title, lead }: { kicker: string; title: string; lead?: string }) {
  return (
    <header className="crm-block__head">
      <span className="crm-block__kicker">{kicker}</span>
      <h2 className="crm-block__title">{title}</h2>
      {lead && <p className="crm-block__lead">{lead}</p>}
    </header>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="crm-pkg__list">
      {items.map((item) => (
        <li key={item}>
          <span className="crm-plan__check">
            <Icon name="check" size={11} strokeWidth={3} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Top of the offer: the hook, Request a Blueprint, and the Blueprint at a glance. */
function BlueprintHero({ onRequest }: { onRequest?: () => void }) {
  const p = BLUEPRINT_PAGE;
  return (
    <section className="crm-intro">
      <div className="crm-intro__copy">
        <span className="crm-intro__eyebrow">
          <Icon name="sparkle" size={13} /> {p.kicker}
        </span>
        <h1 className="crm-intro__title">
          {p.title} <span className="crm-intro__accent">{p.titleAccent}</span>
        </h1>
        <p className="crm-intro__lead">{p.lead}</p>
        <div className="crm-intro__actions">
          {onRequest && <RequestButton onClick={onRequest} />}
          <a className="crm-intro__link" href="#blueprint-pricing">
            See the price <Icon name="chevronDown" size={15} />
          </a>
        </div>
      </div>
      <dl className="crm-intro__facts">
        {BLUEPRINT_FACTS.map((f) => (
          <div className="crm-intro__fact" key={f.value}>
            <dt>{f.value}</dt>
            <dd>{f.label}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Both prices side by side (the Blueprint, then the build), then the Care plan. */
function BlueprintPricing({ onRequest }: { onRequest?: () => void }) {
  return (
    <section className="crm-block" id="blueprint-pricing">
      <BlockHead kicker="Pricing" title="Two steps, two separate prices" lead={BLUEPRINT_PAGE.summary} />
      <div className="blueprint-prices">
        {BLUEPRINT_PRICING.map((step) => (
          <article className={`blueprint-price blueprint-price--${step.key}`} key={step.key}>
            <h3 className="blueprint-price__title">{step.title}</h3>
            <span className="blueprint-price__amount">{step.price}</span>
            <p className="blueprint-price__terms">{step.terms}</p>
            <span className="crm-pkg__section-title">{step.listTitle}</span>
            <CheckList items={step.items} />
            {step.key === "blueprint" && onRequest && (
              <div className="blueprint-price__action">
                <RequestButton onClick={onRequest} />
                <span className="text-small">Free discovery call first.</span>
              </div>
            )}
          </article>
        ))}
        <article className="blueprint-price blueprint-price--care">
          <div className="stack stack--6">
            <h3 className="blueprint-price__title">After launch: Care plan</h3>
            <p className="blueprint-price__terms">{BLUEPRINT_CARE}</p>
          </div>
          <CheckList items={CRM_CARE_PLAN.includes} />
        </article>
      </div>
    </section>
  );
}

/** For clients paying for a Growth CRM: the upgrade to Premium, for the difference. */
function GrowthUpgrade({ onRequest }: { onRequest?: () => void }) {
  const p = CRM_PACKAGES.upgrade;
  return (
    <section className="blueprint-price blueprint-price--care">
      <div className="stack stack--6">
        <span className="crm-block__kicker">{p.kind}</span>
        <h2 className="blueprint-price__title">
          {p.label} · {formatCents(p.priceCents)}
        </h2>
        <p className="blueprint-price__terms">{p.tagline}</p>
      </div>
      <div className="blueprint-price__action">
        {onRequest && (
          <Button variant="secondary" aria-haspopup="dialog" onClick={onRequest}>
            Request the upgrade
          </Button>
        )}
        <span className="text-small">Free call first. Nothing is billed until you approve the upgrade quote.</span>
      </div>
    </section>
  );
}

function WhatIsBlueprint() {
  const { kicker, title, lead, points } = BLUEPRINT_EXPLAINER;
  return (
    <section className="crm-explain" aria-labelledby="blueprint-explain-title">
      <header className="crm-explain__head">
        <span className="crm-explain__kicker">{kicker}</span>
        <h2 className="crm-explain__title" id="blueprint-explain-title">
          {title}
        </h2>
        <p className="crm-explain__text">{lead}</p>
      </header>
      <div className="crm-explain__points">
        {points.map((p) => (
          <article className="crm-explain__point" key={p.title}>
            <span className="crm-explain__point-icon">
              <Icon name={p.icon} size={18} />
            </span>
            <h3 className="crm-explain__point-title">{p.title}</h3>
            <p className="crm-explain__text">{p.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function WhyBlueprint() {
  return (
    <section className="crm-block">
      <BlockHead
        kicker="Why start with a Blueprint"
        title="See the whole plan before you pay for a build"
        lead="The Blueprint is useful on its own. You can have us build it, or keep the plan and stop there."
      />
      <div className="crm-why">
        {WHY_BLUEPRINT.map((r) => (
          <article className="crm-why__card" key={r.title}>
            <span className="crm-why__icon">
              <Icon name={r.icon} size={18} />
            </span>
            <h3 className="crm-why__title">{r.title}</h3>
            <p className="crm-why__desc">{r.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/** The parts a build can include. */
function WhatWeBuild() {
  return (
    <section className="crm-block">
      <BlockHead
        kicker="Phase 2: the Build"
        title="We build what your Blueprint calls for"
        lead="Your system may need one of these parts, or several working together. Your Blueprint says which ones, and why."
      />
      <div className="crm-pkg__groups">
        {SYSTEM_PARTS.map((g) => (
          <div className="crm-pkg__group" key={g.title}>
            <div className="crm-pkg__group-head">
              <span className="crm-pkg__group-icon">
                <Icon name={g.icon} size={16} />
              </span>
              <h3 className="crm-pkg__group-title">{g.title}</h3>
            </div>
            <CheckList items={g.items} />
          </div>
        ))}
      </div>
      <p className="crm-pkg__limits">
        <Icon name="help" size={15} />
        <span>{LARGER_BUILDS}</span>
      </p>
    </section>
  );
}

/** From the first call to launch, step by step. */
function BlueprintSteps() {
  return (
    <section className="crm-block">
      <BlockHead
        kicker="How it works"
        title="From first call to launch, in five steps"
        lead="Build timelines are estimates. They depend on how quickly we get access to your accounts, contacts and brand materials."
      />
      <ol className="crm-steps">
        {BLUEPRINT_STEPS.map((s, i) => (
          <li className="crm-steps__step" key={s.title}>
            <span className="crm-steps__num">{i + 1}</span>
            <h3 className="crm-steps__title">{s.title}</h3>
            <p className="crm-steps__desc">{s.desc}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function BlueprintFaq() {
  return (
    <section className="crm-block">
      <BlockHead kicker="Common questions" title="Straight answers" />
      <div className="crm-faq">
        {BLUEPRINT_FAQ.map((f) => (
          <details className="crm-faq__item" key={f.q}>
            <summary>
              <span>{f.q}</span>
              <Icon name="chevronDown" size={16} />
            </summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
