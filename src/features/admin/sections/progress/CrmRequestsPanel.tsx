"use client";

import { useState } from "react";
import { Avatar, Badge, Button, FormError, LoadState, Select, ConfirmDialog } from "@/components/ui";
import { CRM_PACKAGES, crmPaymentCents, crmPlanOf, crmPlanSummary, pricedInBlueprint, type CrmPackageKey } from "@/data/portal";
import { avatarTone, type Tone } from "@/lib/tones";
import type { AdminCrmRequestOut, CrmRequestStatus } from "@/utils/api/models";
import { formatShort } from "@/utils/format/dates";
import { formatCents } from "@/utils/format/money";
import {
  useCrmRequests,
  useDeleteCrmRequest,
  useMarkCrmRequestPaid,
  useSendCrmRequestInvoice,
  useStartCrmRequestBuild,
  useUpdateCrmRequest,
} from "@/utils/hooks/useDelivery";
import { useAdmin } from "../../state/AdminContext";
import { RequestInvoiceRow } from "./RequestInvoiceRow";

const STATUSES: Array<{ value: CrmRequestStatus; label: string; tone: Tone }> = [
  { value: "new", label: "New", tone: "brand" },
  { value: "contacted", label: "Call booked", tone: "cyan" },
  { value: "started", label: "Build started", tone: "green" },
  { value: "declined", label: "Declined", tone: "neutral" },
];
export const crmRequestStatus = (s: string) => STATUSES.find((x) => x.value === s) ?? STATUSES[0];

/** Blueprint Requests › Blueprint requests: what each client asked for in "Request Blueprint", so you can prepare for the call. */
export function CrmRequestsPanel({ canWrite }: { canWrite: boolean }) {
  const { update } = useAdmin();
  const query = useCrmRequests();
  const updateRequest = useUpdateCrmRequest();
  const start = useStartCrmRequestBuild();
  const remove = useDeleteCrmRequest();
  const invoice = useSendCrmRequestInvoice();
  const markPaid = useMarkCrmRequestPaid();
  const requests = query.data ?? [];
  // Starting a build is asked first, so it can't happen by accident.
  const [confirming, setConfirming] = useState<(typeof requests)[number] | null>(null);

  return (
    <LoadState
      query={query}
      isEmpty={!requests.length}
      empty="No Blueprint requests yet. When a client uses “Request Blueprint” in their portal, it shows up here."
    >
      <FormError error={updateRequest.error ?? start.error ?? remove.error ?? invoice.error ?? markPaid.error} />
      <div className="stack stack--10">
        {requests.map((r) => (
          <RequestCard
            key={r.id}
            request={r}
            canWrite={canWrite}
            busy={updateRequest.isPending || start.isPending || remove.isPending || invoice.isPending || markPaid.isPending}
            sending={invoice.isPending && invoice.variables === r.id}
            onMarkPaid={() => r.invoice && markPaid.mutate(r.invoice.id, { onSuccess: () => update({ toast: `${r.invoice?.number} marked paid.` }) })}
            onSendInvoice={() =>
              invoice.mutate(r.id, {
                onSuccess: (row) => update({ toast: `Invoice ${row.invoice?.number ?? ""} sent to ${row.email || row.clientName}.` }),
              })
            }
            onStatus={(status) => updateRequest.mutate({ id: r.id, status })}
            onStart={() => setConfirming(r)}
            onDelete={() => remove.mutate(r.id)}
          />
        ))}
      </div>
      {confirming && (
        <ConfirmDialog
          title="Start this build?"
          confirmLabel="Yes, start build"
          pending={start.isPending}
          error={start.error}
          onConfirm={() =>
            start.mutate(confirming.id, {
              // Jump to the new build on the Builds tab.
              onSuccess: (build) => (setConfirming(null), update({ progressView: "builds", projectId: build.id, toast: `${build.package} build started.` })),
            })
          }
          onClose={() => setConfirming(null)}
        >
          <p>
            This starts the build for <b>{confirming.name}</b> ({confirming.clientName}) with the Blueprint checklist. The client sees it in their portal’s Build progress.
          </p>
        </ConfirmDialog>
      )}
    </LoadState>
  );
}

function RequestCard({
  request: r,
  canWrite,
  busy,
  sending,
  onSendInvoice,
  onMarkPaid,
  onStatus,
  onStart,
  onDelete,
}: {
  request: AdminCrmRequestOut;
  canWrite: boolean;
  busy: boolean;
  sending: boolean;
  onSendInvoice: () => void;
  onMarkPaid: () => void;
  onStatus: (status: CrmRequestStatus) => void;
  onStart: () => void;
  onDelete: () => void;
}) {
  const { update } = useAdmin();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pkg = CRM_PACKAGES[r.package as CrmPackageKey];
  const plan = crmPlanOf(r.paymentPlan, r.package);
  const monthly = plan.payments > 1;
  const status = crmRequestStatus(r.status);
  const client = r.clientName || r.company || r.email;

  return (
    <article className="card stack stack--10 crm-request">
      <div className="cluster cluster--nowrap">
        <Avatar name={client} tone={avatarTone(r.contactId)} size="md" />
        <div className="stack stack--2 u-grow">
          <span className="text-strong">{r.name}</span>
          <span className="text-small">
            {client}
            {r.company && r.company !== client && ` · ${r.company}`}
            {r.email && ` · ${r.email}`} · requested {formatShort(r.createdAt)}
          </span>
        </div>
        <Badge tone={r.package === "growth" ? "cyan" : "purple"} mono>
          {(pkg?.label ?? r.package).toUpperCase()}
          {pricedInBlueprint(r.package) ? " · PRICED IN BLUEPRINT" : pkg && (monthly ? ` · ${crmPlanSummary(plan, formatCents)}` : ` · ${formatCents(plan.totalCents)}`)}
        </Badge>
        <Badge tone={status.tone} dot>
          {status.label}
        </Badge>
      </div>

      <div className="inset">
        {r.workflow && (
          <>
            <span className="kicker kicker--sm kicker--muted">HOW IT RUNS TODAY{r.teamSize && ` · ${r.teamSize.toUpperCase()}`}</span>
            <p className="text-body u-ink crm-request__goal crm-request__goal--more">{r.workflow}</p>
          </>
        )}
        <span className="kicker kicker--sm kicker--muted">{r.workflow ? "WHAT THEY WANT TO FIX" : "GOAL"}</span>
        <p className="text-body u-ink crm-request__goal">{r.goal}</p>
      </div>

      {r.tools?.length ? (
        <div className="inset">
          <TagList label="TOOLS THEY USE NOW" items={r.tools} />
        </div>
      ) : null}

      {/* CRM and upgrade requests: the client's starting picture (not final), who logs in and the menus they imagine. */}
      {(r.portals?.length || r.menus?.length) ? (
        <div className="inset stack stack--8">
          <TagList label="PORTALS" items={r.portals} />
          <TagList label="MENUS" items={r.menus} />
          <span className="text-tiny">A starting point from the client, to go through on the discovery call.</span>
        </div>
      ) : null}

      {/* Whether you've invoiced them yet, for the package they chose. */}
      {pricedInBlueprint(r.package) ? (
        <div className="cluster cluster--8 crm-request__invoice">
          <span className="kicker kicker--sm kicker--muted">INVOICE</span>
          <span className="text-small">The price comes from their Blueprint. Create the invoices in Billing.</span>
        </div>
      ) : (
        <RequestInvoiceRow
          invoice={r.invoice ?? null}
          email={r.email}
          newInvoiceLabel={
            monthly
              ? `${formatCents(crmPaymentCents(plan, r.paymentsPaid + 1))} ${plan.downCents && r.paymentsPaid === 0 ? "down payment" : "payment"} ${r.paymentsPaid + 1} of ${r.paymentsTotal}`
              : pkg
                ? `${formatCents(plan.totalCents)} ${pkg.label}`
                : undefined
          }
          // A monthly plan: once a payment is in, the next one can be sent.
          nextPayment={monthly && r.invoice?.status === "Paid" && r.paymentsPaid < r.paymentsTotal}
          progress={monthly ? `${r.paymentsPaid} of ${r.paymentsTotal} payments paid` : undefined}
          canWrite={canWrite}
          busy={busy}
          sending={sending}
          onSend={onSendInvoice}
          onMarkPaid={onMarkPaid}
        />
      )}

      {canWrite && (
        <div className="cluster cluster--8">
          {r.projectId ? (
            <Button variant="outline" size="sm" onClick={() => update({ progressView: "builds", projectId: r.projectId ?? "" })}>
              Open the build
            </Button>
          ) : (
            <Button variant="primary" size="sm" disabled={busy} onClick={onStart} title={`Starts a build named “${r.name}”`}>
              Start build
            </Button>
          )}
          <Select
            size="sm"
            className="crm-request__status"
            aria-label={`Status of ${r.name}`}
            value={r.status}
            disabled={busy}
            options={STATUSES.filter((s) => s.value !== "started" || r.projectId).map((s) => ({ value: s.value, label: s.label }))}
            onChange={(e) => onStatus(e.target.value as CrmRequestStatus)}
          />
          <span className="u-spacer" />
          {confirmDelete ? (
            <>
              <Button variant="danger-solid" size="sm" disabled={busy} onClick={onDelete}>
                Yes, delete request
              </Button>
              <Button size="sm" onClick={() => setConfirmDelete(false)}>
                Keep
              </Button>
            </>
          ) : (
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          )}
        </div>
      )}
    </article>
  );
}

/** "TOOLS · 3" over a row of tags; nothing when there are none. */
function TagList({ label, items }: { label: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div className="stack stack--4">
      <span className="kicker kicker--sm kicker--muted">
        {label} · {items.length}
      </span>
      <div className="cluster cluster--6">
        {items.map((x) => (
          <span className="tag-chip" key={x}>
            {x}
          </span>
        ))}
      </div>
    </div>
  );
}
