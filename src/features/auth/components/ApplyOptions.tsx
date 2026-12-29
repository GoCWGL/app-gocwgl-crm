"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, Checkbox, Dropdown, Field, FormError, Icon, IconTile, Input, Modal, Select, Textarea, type IconName } from "@/components/ui";
import { browserZone, zoneOptions } from "@/features/booking/zones";
import { isEmail } from "@/lib/utils";
import { BLUEPRINT_OFFER } from "@/data/auth";
import { STRATEGY_CALL_URL } from "@/data/portal";
import { applyAsClient, applyAsVa } from "@/utils/api/applications";
import { fieldErrors } from "@/utils/errors";
import { dollarsToCents } from "@/utils/format/money";
import { useBotCheck } from "./useBotCheck";

type Kind = "client" | "va";

const OPTIONS: Record<Kind, { icon: IconName; title: string; text: string }> = {
  client: { icon: "rocket", title: "Become a client", text: "Start with a Blueprint: the plan for your business system." },
  va: { icon: "briefcase", title: "Join our VA team", text: "Apply to work with GoCWGL clients as a virtual assistant." },
};

/** Under the sign-in form: no self sign-up, but people can ask to become a client. */
export function BecomeClient() {
  const [open, setOpen] = useState(false);
  const { icon, title, text } = OPTIONS.client;
  return (
    <section className="auth-apply" aria-label="New to GoCWGL?">
      <div className="auth-divider" aria-hidden="true">
        NEW TO GOCWGL?
      </div>
      <button type="button" className="auth-apply__option" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <IconTile tone="orange" size="sm">
          <Icon name={icon} size={15} strokeWidth={2} />
        </IconTile>
        <span className="stack stack--2 u-grow">
          <span className="auth-apply__title">{title}</span>
          <span className="auth-apply__text">{text}</span>
        </span>
        <Icon name="arrowRight" size={15} />
      </button>
      {/* Rendered into <body>: the sign-in card floats (CSS transform), which would
          otherwise trap these full-screen pop-ups inside the card. */}
      {open && createPortal(<ClientApplyModal onClose={() => setOpen(false)} />, document.body)}
    </section>
  );
}

/** In the sign-in page's footer, away from the client option: opens the VA application. */
export function JoinVaTeam() {
  const [open, setOpen] = useState(false);
  return (
    <p className="auth-careers">
      Virtual assistant?{" "}
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {OPTIONS.va.title}
      </button>
      {open && createPortal(<VaApplyModal onClose={() => setOpen(false)} />, document.body)}
    </p>
  );
}

// ------------------------------------------------------------------ Shared pieces

/** The popup around each form: the form, or the thank-you once it's sent (clients go to the booking page instead). */
function ApplyModal({
  kind,
  done,
  onClose,
  onSubmit,
  sending,
  canSend,
  botNote,
  children,
}: {
  kind: Kind;
  done: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  sending: boolean;
  canSend: boolean;
  botNote: ReactNode;
  children: ReactNode;
}) {
  const option = OPTIONS[kind];
  const client = kind === "client";
  return (
    <Modal
      open
      className={client ? "apply-modal apply-modal--client" : "apply-modal"}
      onClose={onClose}
      onSubmit={done ? undefined : onSubmit}
      titleId={`apply-${kind}`}
      kicker={client ? undefined : "VA APPLICATION"}
      title={option.title}
      subtitle={client ? "Tell us about your business, then book your free discovery call." : done ? undefined : option.text}
      width={client ? 960 : 560}
      media={client ? undefined : (
        <IconTile brand size="lg">
          <Icon name={option.icon} size={18} />
        </IconTile>
      )}
      footer={
        done ? (
          <>
            <span className="u-spacer" />
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </>
        ) : (
          <>
            {botNote}
            <span className="u-spacer" />
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={sending || !canSend}>
              {sending ? "Sending…" : client ? "Send and book a call" : "Send application"}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="auth-apply__done" role="status">
          <span className="auth-apply__done-icon" aria-hidden="true">
            <Icon name="check" size={22} strokeWidth={2.6} />
          </span>
          <strong>Application sent</strong>
          <p>{done}</p>
        </div>
      ) : (
        children
      )}
    </Modal>
  );
}

/** Hidden from people; bots fill it in and the API quietly ignores them. */
function Honeypot({ onChange }: { onChange: (v: string) => void }) {
  return (
    <input
      className="sr-only"
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      name="website"
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** "How did you hear about us?" (both forms), with an icon and accent each. */
const HEARD_FROM: Array<{ value: string; icon: IconName; color: string; section?: string }> = [
  { value: "Google search", icon: "search", color: "#4285f4", section: "Search & social" },
  { value: "Facebook", icon: "users", color: "#1877f2" },
  { value: "Instagram", icon: "sparkle", color: "#e1306c" },
  { value: "TikTok", icon: "video", color: "#0b1424" },
  { value: "YouTube", icon: "play", color: "#ff0000" },
  { value: "LinkedIn", icon: "briefcase", color: "#0a66c2" },
  { value: "A friend or referral", icon: "userPlus", color: "#10b981", section: "People & events" },
  { value: "An event or webinar", icon: "calendar", color: "#7c3aed" },
  { value: "Other", icon: "grid", color: "#4f6280" },
];

const REFERRAL = "A friend or referral";

/** What's sent as `heardFrom`: the choice, plus who referred them when it's a referral. */
const heardFromValue = (heard: string, referrer: string) =>
  heard === REFERRAL && referrer.trim() ? `${REFERRAL}: ${referrer.trim()}` : heard;

function HeardIcon({ icon, color }: { icon: IconName; color: string }) {
  return (
    <span className="apply-heard__icon" style={{ "--c": color } as CSSProperties} aria-hidden="true">
      <Icon name={icon} size={14} strokeWidth={2.2} />
    </span>
  );
}

function HeardFromField({
  id,
  value,
  onChange,
  referrer,
  onReferrerChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  referrer: string;
  onReferrerChange: (v: string) => void;
}) {
  const chosen = HEARD_FROM.find((h) => h.value === value);
  return (
    <div className="stack stack--8">
      <Field label="How did you hear about us?" htmlFor={id}>
        <Dropdown
          id={id}
          label="How did you hear about us?"
          className="apply-heard"
          menuClassName="apply-heard__menu"
          value={value}
          onChange={onChange}
          items={HEARD_FROM.map((h) => ({ value: h.value, section: h.section, label: h.value, lead: <HeardIcon icon={h.icon} color={h.color} /> }))}
        >
          {chosen ? (
            <>
              <HeardIcon icon={chosen.icon} color={chosen.color} />
              <span className="apply-heard__value">{chosen.value}</span>
            </>
          ) : (
            <>
              <span className="apply-heard__icon apply-heard__icon--empty" aria-hidden="true">
                <Icon name="globe" size={14} strokeWidth={2.2} />
              </span>
              <span className="apply-heard__value apply-heard__value--empty">Choose one</span>
            </>
          )}
        </Dropdown>
      </Field>
      {value === REFERRAL && (
        <Field label="Who referred you?" htmlFor={`${id}-who`}>
          <Input
            id={`${id}-who`}
            placeholder="Their name"
            maxLength={80}
            autoFocus
            value={referrer}
            onChange={(e) => onReferrerChange(e.target.value)}
          />
        </Field>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Become a client

/** The API matches this value exactly (the new portal shows Request CRM, where the build is requested). */
const WANTS_BLUEPRINT = "The Blueprint";
/** The most the API takes, in cents. */
const MAX_BUDGET_CENTS = 100_000_000;

/** A typed budget ("5000", "$5,000") in cents; null when empty, NaN when it isn't one amount (e.g. "5-8k"). */
function budgetToCents(input: string): number | null {
  const v = input.trim();
  if (!v) return null;
  if (!/^\$?\s*\d[\d,]*(\.\d{1,2})?$/.test(v)) return NaN;
  const cents = dollarsToCents(v);
  return cents > 0 && cents <= MAX_BUDGET_CENTS ? cents : NaN;
}

/** Beside the form (above it on phones, where the details start folded): the Blueprint, its price and what's in it. */
function BlueprintOffer() {
  const [open, setOpen] = useState(false);
  return (
    <aside className="apply-offer" aria-labelledby="ca-offer">
      <div className="apply-offer__inner">
        <div className="apply-offer__head">
          <h3 className="apply-offer__title" id="ca-offer">
            The Blueprint
          </h3>
          <span className="apply-offer__price">{BLUEPRINT_OFFER.price}</span>
        </div>
        <button type="button" className="apply-offer__toggle" aria-expanded={open} aria-controls="ca-offer-more" onClick={() => setOpen(!open)}>
          {open ? "Hide details" : "See what’s included"}
          <Icon name="chevronDown" size={14} strokeWidth={2.4} />
        </button>
        <div className={`apply-offer__more${open ? " apply-offer__more--open" : ""}`} id="ca-offer-more">
          <p>{BLUEPRINT_OFFER.text}</p>
          <ul className="apply-offer__list">
            {BLUEPRINT_OFFER.includes.map((item) => (
              <li key={item}>
                <Icon name="check" size={14} strokeWidth={2.6} />
                {item}
              </li>
            ))}
          </ul>
          <div className="apply-offer__build">
            <strong>Then, the build</strong>
            <p>{BLUEPRINT_OFFER.build}</p>
            <a href={BLUEPRINT_OFFER.url} target="_blank" rel="noreferrer">
              See full pricing
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}

/** A titled group of fields in the client form. */
function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="apply-form__section" aria-label={title}>
      <h3 className="apply-form__title">{title}</h3>
      {children}
    </section>
  );
}

function ClientApplyModal({ onClose }: { onClose: () => void }) {
  const bot = useBotCheck("apply_client");
  const honeypot = useRef("");
  const [tried, setTried] = useState(false);
  const [f, setF] = useState({ first: "", last: "", email: "", phone: "", company: "", site: "", budget: "", readNext: false, heard: "", referrer: "", message: "" });
  const set = (patch: Partial<typeof f>) => setF((d) => ({ ...d, ...patch }));
  const send = useMutation({ mutationFn: applyAsClient, onSettled: bot.reset });
  const api = fieldErrors(send.error);
  const siteOk = !f.site.trim() || /^https?:\/\/\S+$/.test(f.site.trim());

  const budgetCents = budgetToCents(f.budget);
  const budgetOk = !Number.isNaN(budgetCents);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!f.first.trim() || !isEmail(f.email) || !siteOk || !budgetOk || !f.readNext || !bot.ready) {
      // The form scrolls: bring the first problem into view.
      requestAnimationFrame(() => document.querySelector(".apply-form .field__error")?.scrollIntoView({ block: "center" }));
      return;
    }
    send.mutate({
      firstName: f.first.trim(),
      lastName: f.last.trim(),
      email: f.email.trim(),
      phone: f.phone.trim(),
      company: f.company.trim(),
      businessWebsite: f.site.trim(),
      interest: WANTS_BLUEPRINT,
      budgetCents,
      heardFrom: heardFromValue(f.heard, f.referrer),
      message: f.message.trim(),
      bookCallAcknowledged: f.readNext,
      captchaToken: bot.token,
      website: honeypot.current,
    }, {
      // Straight on to book the discovery call, with what they asked for as the booking's note.
      onSuccess: () => {
        const call = new URL(STRATEGY_CALL_URL);
        call.searchParams.set("notes", `Interested in: ${WANTS_BLUEPRINT}`);
        window.location.assign(call.href);
      },
    });
  };

  return (
    <ApplyModal
      kind="client"
      done=""
      onClose={onClose}
      onSubmit={submit}
      sending={send.isPending || send.isSuccess}
      canSend={bot.ready || !tried}
      botNote={tried && !bot.ready ? <span className="field__error">{bot.message}</span> : null}
    >
      <BlueprintOffer />
      <div className="apply-form">
        <FormError error={Object.keys(api).length ? null : send.error} />
        <FormSection title="Your details">
          <div className="form-grid">
            <Field label="First name" htmlFor="ca-first" required error={(tried && !f.first.trim() && "Enter your first name.") || api.firstName}>
              <Input id="ca-first" autoComplete="given-name" value={f.first} onChange={(e) => set({ first: e.target.value })} autoFocus />
            </Field>
            <Field label="Last name" htmlFor="ca-last">
              <Input id="ca-last" autoComplete="family-name" value={f.last} onChange={(e) => set({ last: e.target.value })} />
            </Field>
            <Field label="Email" htmlFor="ca-email" required error={(tried && !isEmail(f.email) && "Enter a valid email.") || (api.email && "Enter a valid email address.")}>
              <Input id="ca-email" type="email" autoComplete="email" value={f.email} onChange={(e) => set({ email: e.target.value })} />
            </Field>
            <Field label="Phone" htmlFor="ca-phone" error={api.phone}>
              <Input id="ca-phone" type="tel" autoComplete="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} />
            </Field>
          </div>
        </FormSection>
        <FormSection title="Your business">
          <div className="form-grid">
            <Field label="Business name" htmlFor="ca-company">
              <Input id="ca-company" autoComplete="organization" value={f.company} onChange={(e) => set({ company: e.target.value })} />
            </Field>
            <Field label="Website" htmlFor="ca-site" error={(tried && !siteOk && "Start with https://") || api.businessWebsite}>
              <Input id="ca-site" type="url" placeholder="https://" value={f.site} onChange={(e) => set({ site: e.target.value })} />
            </Field>
          </div>
          <Field label="Tell us about your business" htmlFor="ca-message">
            <Textarea
              id="ca-message"
              rows={3}
              placeholder="What you sell, who your customers are, and what feels unclear or slow today."
              value={f.message}
              onChange={(e) => set({ message: e.target.value })}
            />
          </Field>
        </FormSection>
        <FormSection title="Your project">
          <div className="form-grid">
            <Field
              label="Budget for the build (USD)"
              htmlFor="ca-budget"
              hint="Optional. A rough amount is fine."
              error={(tried && !budgetOk && "Enter one amount up to $1,000,000, e.g. 5,000") || api.budgetCents}
            >
              <div className="input-group">
                <span className="input-group__addon" aria-hidden="true">
                  $
                </span>
                <Input id="ca-budget" inputMode="decimal" placeholder="5,000" value={f.budget} onChange={(e) => set({ budget: e.target.value })} />
              </div>
            </Field>
            <HeardFromField
              id="ca-heard"
              value={f.heard}
              onChange={(heard) => set({ heard })}
              referrer={f.referrer}
              onReferrerChange={(referrer) => set({ referrer })}
            />
          </div>
        </FormSection>
        <Honeypot onChange={(v) => (honeypot.current = v)} />
        {bot.widget}
        <div className={`apply-next${tried && !f.readNext ? " apply-next--missing" : ""}`}>
          <Checkbox
            brand
            checked={f.readNext}
            onChange={(e) => set({ readNext: e.target.checked })}
            label="I understand: I'll book a call with GoCWGL to discuss my project."
            aria-invalid={tried && !f.readNext}
          />
          <p>Our calendar opens as soon as you send this. The call is free, and you pay for the Blueprint only if we go ahead.</p>
          {tried && !f.readNext && <span className="field__error">Tick the box to confirm you’ll book a call.</span>}
        </div>
      </div>
    </ApplyModal>
  );
}

// ------------------------------------------------------------------ Apply as a VA

function VaApplyModal({ onClose }: { onClose: () => void }) {
  const bot = useBotCheck("apply_va");
  const honeypot = useRef("");
  const [tried, setTried] = useState(false);
  const [f, setF] = useState({
    first: "",
    last: "",
    email: "",
    phone: "",
    country: "",
    timezone: browserZone("Asia/Manila"),
    headline: "",
    experience: "",
    skills: "",
    rate: "",
    portfolio: "",
    heard: "",
    referrer: "",
    about: "",
  });
  const set = (patch: Partial<typeof f>) => setF((d) => ({ ...d, ...patch }));
  const send = useMutation({ mutationFn: applyAsVa, onSettled: bot.reset });
  const api = fieldErrors(send.error);
  const rateCents = f.rate.trim() === "" ? null : Math.round(Number(f.rate) * 100);
  const rateOk = rateCents === null || (Number.isFinite(rateCents) && rateCents >= 0);
  const portfolioOk = !f.portfolio.trim() || /^https?:\/\/\S+$/.test(f.portfolio.trim());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!f.first.trim() || !isEmail(f.email) || !rateOk || !portfolioOk || !f.experience.trim() || !bot.ready) return;
    send.mutate({
      firstName: f.first.trim(),
      lastName: f.last.trim(),
      email: f.email.trim(),
      phone: f.phone.trim(),
      country: f.country.trim(),
      timezone: f.timezone,
      headline: f.headline.trim(),
      experience: f.experience.trim(),
      skills: [...new Set(f.skills.split(",").map((s) => s.trim()).filter(Boolean))],
      hourlyRateCents: rateCents,
      portfolioUrl: f.portfolio.trim(),
      heardFrom: heardFromValue(f.heard, f.referrer),
      about: f.about.trim(),
      captchaToken: bot.token,
      website: honeypot.current,
    });
  };

  return (
    <ApplyModal
      kind="va"
      done={send.data?.message ?? ""}
      onClose={onClose}
      onSubmit={submit}
      sending={send.isPending}
      canSend={bot.ready || !tried}
      botNote={tried && !bot.ready ? <span className="field__error">{bot.message}</span> : null}
    >
      <div className="stack stack--12">
        <FormError error={Object.keys(api).length ? null : send.error} />
        <span className="kicker kicker--sm">ABOUT YOU</span>
        <div className="form-grid">
          <Field label="First name" htmlFor="va-first" required error={(tried && !f.first.trim() && "Enter your first name.") || api.firstName}>
            <Input id="va-first" autoComplete="given-name" value={f.first} onChange={(e) => set({ first: e.target.value })} autoFocus />
          </Field>
          <Field label="Last name" htmlFor="va-last">
            <Input id="va-last" autoComplete="family-name" value={f.last} onChange={(e) => set({ last: e.target.value })} />
          </Field>
          <Field label="Email" htmlFor="va-email" required error={(tried && !isEmail(f.email) && "Enter a valid email.") || (api.email && "Enter a valid email address.")}>
            <Input id="va-email" type="email" autoComplete="email" value={f.email} onChange={(e) => set({ email: e.target.value })} />
          </Field>
          <Field label="Phone" htmlFor="va-phone" error={api.phone}>
            <Input id="va-phone" type="tel" autoComplete="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} />
          </Field>
          <Field label="Country" htmlFor="va-country">
            <Input id="va-country" autoComplete="country-name" value={f.country} onChange={(e) => set({ country: e.target.value })} />
          </Field>
          <Field label="Time zone" htmlFor="va-tz">
            <Select id="va-tz" value={f.timezone} options={zoneOptions([f.timezone])} onChange={(e) => set({ timezone: e.target.value })} />
          </Field>
        </div>

        <span className="kicker kicker--sm">YOUR EXPERIENCE</span>
        <Field label="Headline" htmlFor="va-headline" hint="What you do best, in a few words.">
          <Input id="va-headline" placeholder="Inbox, calendar & customer support" value={f.headline} onChange={(e) => set({ headline: e.target.value })} />
        </Field>
        <Field label="Experience" htmlFor="va-exp" required error={tried && !f.experience.trim() ? "Tell us about your experience." : api.experience}>
          <Textarea
            id="va-exp"
            rows={4}
            placeholder="Past roles, tools and industries, e.g. 3 years supporting coaches with GoHighLevel and Canva"
            value={f.experience}
            onChange={(e) => set({ experience: e.target.value })}
          />
        </Field>
        <Field label="Skills" htmlFor="va-skills" hint="Separate with commas.">
          <Input id="va-skills" placeholder="Email, Scheduling, Canva" value={f.skills} onChange={(e) => set({ skills: e.target.value })} />
        </Field>
        <div className="form-grid">
          <Field label="Hourly rate (USD)" htmlFor="va-rate" error={tried && !rateOk ? "Enter an amount, e.g. 6.50" : api.hourlyRateCents}>
            <Input id="va-rate" inputMode="decimal" placeholder="0.00" value={f.rate} onChange={(e) => set({ rate: e.target.value })} />
          </Field>
          <Field label="Portfolio or LinkedIn" htmlFor="va-portfolio" error={(tried && !portfolioOk && "Start with https://") || api.portfolioUrl}>
            <Input id="va-portfolio" type="url" placeholder="https://" value={f.portfolio} onChange={(e) => set({ portfolio: e.target.value })} />
          </Field>
        </div>
        <HeardFromField
          id="va-heard"
          value={f.heard}
          onChange={(heard) => set({ heard })}
          referrer={f.referrer}
          onReferrerChange={(referrer) => set({ referrer })}
        />
        <Field label="Anything else?" htmlFor="va-about">
          <Textarea id="va-about" rows={3} value={f.about} onChange={(e) => set({ about: e.target.value })} />
        </Field>
        <Honeypot onChange={(v) => (honeypot.current = v)} />
        {bot.widget}
      </div>
    </ApplyModal>
  );
}
