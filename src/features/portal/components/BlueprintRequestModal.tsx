"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, FormError, Icon, IconTile, Input, Modal, Textarea, buttonClass } from "@/components/ui";
import { BLUEPRINT_PAGE, BLUEPRINT_TEAM_SIZES, BLUEPRINT_TOOLS } from "@/data/blueprint";
import { CRM_BOOKING_URL } from "@/data/portal";
import { useCreateCrmRequest } from "@/utils/hooks/useDelivery";
import { PaymentNotes } from "./PayConfirmModal";
import { AddName, RemovableChip, bookingTab, same } from "./RequestFormParts";

/** The most tools the API takes. */
const MAX_TOOLS = 20;
/** Long answers are shortened in the booking link (links have a length limit); the team has them in full on the request. */
const NOTE_MAX = 400;
const short = (text: string) => (text.length > NOTE_MAX ? `${text.slice(0, NOTE_MAX).trimEnd()}…` : text);

/** Fill in → check it over → saved (the booking page opens in a new tab, or a link to it if the browser blocked that). */
type Step = "edit" | "review" | "saved";

/**
 * "Request a Blueprint": the business, how it runs today and what's in the way. The design
 * itself (menus, portals, features) is what the Blueprint works out, so it isn't asked here. After the client confirms,
 * it's saved for the team (Blueprint Requests) and the discovery call opens in a new tab with the same details in the
 * booking note, so the client stays in their portal and sees the request there.
 */
export function BlueprintRequestModal({ onClose, onRequested }: { onClose: () => void; onRequested: () => void }) {
  const create = useCreateCrmRequest();
  const [step, setStep] = useState<Step>("edit");
  const [tried, setTried] = useState(false);
  const [f, setF] = useState({ name: "", teamSize: "", workflow: "", goal: "", tools: [] as string[] });
  const set = (patch: Partial<typeof f>) => setF((d) => ({ ...d, ...patch }));
  const name = f.name.trim();
  const workflow = f.workflow.trim();
  const goal = f.goal.trim();
  const missing = [!name && "your business name", !workflow && "how your business runs today", !goal && "what you want to fix"].filter(Boolean);

  // Only the client's own answers go in the link (never their name or email); they add those on the booking page.
  const booking = new URL(CRM_BOOKING_URL);
  const notes = [
    "Request: System Blueprint",
    `Business: ${name}`,
    f.teamSize && `Team size: ${f.teamSize}`,
    `How it runs today: ${short(workflow)}`,
    `What to fix: ${short(goal)}`,
    f.tools.length > 0 && `Tools: ${short(f.tools.join(", "))}`,
  ].filter(Boolean);
  booking.search = new URLSearchParams({ package: "build", notes: notes.join("\n") }).toString();

  const review = (e: FormEvent) => {
    e.preventDefault();
    if (missing.length) return setTried(true);
    setStep("review");
  };

  const confirm = () => {
    const tab = bookingTab();
    create.mutate(
      { package: "build", name, workflow, goal, teamSize: f.teamSize, tools: f.tools },
      {
        onSuccess: () => (tab.go(booking.toString()) ? onRequested() : setStep("saved")),
        onError: tab.close,
      },
    );
  };

  const addTool = (tool: string) => !f.tools.some((x) => same(x, tool)) && set({ tools: [...f.tools, tool] });

  const footer =
    step === "edit" ? (
      <>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary">
          Review request
        </Button>
      </>
    ) : step === "review" ? (
      <>
        <Button onClick={() => setStep("edit")} disabled={create.isPending}>
          Back to edit
        </Button>
        <Button variant="primary" onClick={confirm} disabled={create.isPending}>
          {create.isPending ? "Sending…" : "Confirm & book a call ↗"}
        </Button>
      </>
    ) : (
      <>
        <Button onClick={onRequested}>Done</Button>
        <a className={buttonClass({ variant: "primary" })} href={booking.toString()} target="_blank" rel="noopener noreferrer" onClick={onRequested}>
          Book your call ↗
        </a>
      </>
    );

  return (
    <Modal
      open
      onClose={step === "saved" ? onRequested : onClose}
      onSubmit={step === "edit" ? review : undefined}
      titleId="blueprint-req-title"
      kicker={step === "edit" ? "SYSTEM BLUEPRINT" : step === "review" ? "CHECK YOUR REQUEST" : "REQUEST SENT"}
      title={step === "saved" ? "Now book your call" : "Request a Blueprint"}
      subtitle={
        step === "edit"
          ? `Tell us how your business runs, then book your free discovery call. If we’re a good fit, we start your Blueprint for ${BLUEPRINT_PAGE.price}.`
          : step === "review"
            ? "Make sure this is right. Confirming sends it to your team and opens the booking page in a new tab."
            : "Your team has your request. Your browser blocked the new tab, so use the button below to pick a time."
      }
      width={620}
      media={
        <IconTile tone="purple" size="lg">
          <Icon name={step === "edit" ? "clipboard" : "check"} size={18} />
        </IconTile>
      }
      footer={footer}
    >
      {step === "edit" ? (
        <>
          <span className="kicker">01 · YOUR BUSINESS</span>
          <Field label="Business name" htmlFor="bp-req-name" required hint="The business, or the part of it, that the Blueprint is for.">
            <Input
              id="bp-req-name"
              maxLength={100}
              value={f.name}
              aria-invalid={tried && !name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="e.g. Acme Coaching"
            />
          </Field>
          <Field label="Team size">
            <div className="cluster cluster--6" role="group" aria-label="Team size">
              {BLUEPRINT_TEAM_SIZES.map((size) => (
                <ToggleChip key={size} label={size} on={f.teamSize === size} onToggle={() => set({ teamSize: f.teamSize === size ? "" : size })} />
              ))}
            </div>
          </Field>

          <span className="kicker">02 · HOW IT WORKS TODAY</span>
          <Field
            label="How does your business run today?"
            htmlFor="bp-req-workflow"
            required
            hint="From the first enquiry to the follow-up after the work is done. A rough outline is fine."
          >
            <Textarea
              id="bp-req-workflow"
              rows={4}
              maxLength={1500}
              value={f.workflow}
              aria-invalid={tried && !workflow}
              onChange={(e) => set({ workflow: e.target.value })}
              placeholder="e.g. Leads message us on Facebook, I reply and book a call, then my assistant sends the invoice and adds them to a spreadsheet."
            />
          </Field>
          <Field label="Tools you use now" hint="Your Blueprint shows which to keep, connect or replace. Tap a suggestion or type your own.">
            {f.tools.length > 0 && (
              <div className="cluster cluster--6">
                {f.tools.map((t) => (
                  <RemovableChip key={t} label={t} onRemove={() => set({ tools: f.tools.filter((x) => x !== t) })} />
                ))}
              </div>
            )}
            <AddName id="bp-req-tool" placeholder="Another tool, e.g. Calendly" full={f.tools.length >= MAX_TOOLS} onAdd={addTool} />
            <div className="cluster cluster--6 crm-req-suggest">
              {BLUEPRINT_TOOLS.filter((s) => !f.tools.some((t) => same(t, s))).map((s) => (
                <button key={s} type="button" className="chip chip--sm" disabled={f.tools.length >= MAX_TOOLS} onClick={() => addTool(s)}>
                  <Icon name="plus" size={12} strokeWidth={2.6} />
                  {s}
                </button>
              ))}
            </div>
          </Field>

          <span className="kicker">03 · WHAT YOU WANT TO FIX</span>
          <Field
            label="What’s unclear, slow or getting missed?"
            htmlFor="bp-req-goal"
            required
            hint="And what should be better once it’s fixed? Your team reads this before the call."
          >
            <Textarea
              id="bp-req-goal"
              rows={4}
              maxLength={1500}
              value={f.goal}
              aria-invalid={tried && !goal}
              onChange={(e) => set({ goal: e.target.value })}
              placeholder="e.g. Follow-ups get missed and nobody knows where each client is. I want everyone to see what happens next."
            />
          </Field>

          {tried && missing.length > 0 && (
            <p className="text-error" role="alert">
              Please add {new Intl.ListFormat("en").format(missing as string[])}.
            </p>
          )}
        </>
      ) : (
        <>
          <dl className="inset crm-request-review">
            <dt className="kicker kicker--sm kicker--muted">PRICE</dt>
            <dd className="text-strong">
              Blueprint {BLUEPRINT_PAGE.price}, paid before we start. Your build is a separate fixed price, quoted in your Blueprint.
            </dd>
            <dt className="kicker kicker--sm kicker--muted">BUSINESS</dt>
            <dd className="text-strong">
              {name} {f.teamSize && <span className="text-small">({f.teamSize})</span>}
            </dd>
            <dt className="kicker kicker--sm kicker--muted">HOW IT RUNS TODAY</dt>
            <dd className="text-body u-ink crm-request-review__goal">{workflow}</dd>
            <dt className="kicker kicker--sm kicker--muted">TOOLS</dt>
            <dd className="text-body u-ink">{f.tools.length ? f.tools.join(", ") : "None added"}</dd>
            <dt className="kicker kicker--sm kicker--muted">WHAT YOU WANT TO FIX</dt>
            <dd className="text-body u-ink crm-request-review__goal">{goal}</dd>
          </dl>
          {/* Payment comes later (an invoice after the call), but the same rules apply when they pay it. */}
          <PaymentNotes later="blueprint" />
        </>
      )}
      <FormError error={create.error} />
    </Modal>
  );
}

/** A chip that turns on and off, with a check when it's on. */
function ToggleChip({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="chip chip--square" aria-pressed={on} onClick={onToggle}>
      {on && <Icon name="check" size={13} strokeWidth={2.6} />}
      {label}
    </button>
  );
}
