"use client";

import { useState } from "react";
import { Badge, Button, FormError, LoadState, SegmentedControl } from "@/components/ui";
import { roleLabel } from "@/data/admin";
import type { Tone } from "@/lib/tones";
import type { AuditOut, BlockedAccountOut } from "@/utils/api/models";
import { formatRelative, formatShortDateTime, formatTime } from "@/utils/format/dates";
import { useBlockedSignIns, useLetBackIn, useSignInLog } from "@/utils/hooks/useAuth";

type Filter = "auth.login_failed" | "auth.account_" | "auth.";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "auth.login_failed", label: "Failed" },
  { value: "auth.account_", label: "Blocks" },
  { value: "auth.", label: "Everything" },
];

/** Why a sign-in was refused. */
const REASONS: Record<string, string> = {
  wrong_password: "Wrong password",
  unknown_email: "No account with this email",
  account_disabled: "Account was removed",
  account_blocked: "Tried while blocked",
  account_locked: "Tried while paused",
  too_many_tries: "Too many tries in a row",
  bot_check_failed: "Didn’t pass the “I’m human” check",
  bot: "Bot (filled in the hidden field)",
};

const EVENTS: Record<string, { label: string; tone: Tone }> = {
  "auth.login": { label: "Signed in", tone: "green" },
  "auth.mfa_failed": { label: "Wrong 2-step code", tone: "amber" },
  "auth.account_blocked": { label: "Blocked", tone: "red" },
  "auth.account_locked": { label: "Paused", tone: "red" },
  "auth.account_unblocked": { label: "Unblocked", tone: "green" },
  "auth.password_reset_sent": { label: "Reset link sent by the team", tone: "cyan" },
  "auth.password_reset": { label: "Password reset", tone: "cyan" },
  "auth.password_changed": { label: "Password changed", tone: "cyan" },
  "auth.refresh_token_reuse": { label: "Stolen session stopped", tone: "red" },
};

function eventOf(e: AuditOut): { label: string; tone: Tone } {
  if (e.action === "auth.login_failed") {
    const reason = String(e.details.reason ?? "");
    return { label: REASONS[reason] ?? "Failed sign-in", tone: "amber" };
  }
  // The row's email is the teammate who sent it, so name the person it went to.
  if (e.action === "auth.password_reset_sent" && e.details.email) return { label: `Sent a reset link to ${String(e.details.email)}`, tone: "cyan" };
  const words = e.action.replace(/^auth\./, "").replace(/_/g, " ");
  return EVENTS[e.action] ?? { label: words.charAt(0).toUpperCase() + words.slice(1), tone: "slate" };
}

/** Settings › Sign-in log: who is blocked (and letting them back in), and every sign-in attempt. */
export function SignInLog({ onMessage }: { onMessage: (message: string) => void }) {
  return (
    <div className="stack stack--16">
      <Blocked onMessage={onMessage} />
      <Attempts />
    </div>
  );
}

function Blocked({ onMessage }: { onMessage: (message: string) => void }) {
  const query = useBlockedSignIns();
  const letIn = useLetBackIn();
  const [sent, setSent] = useState<ReadonlySet<string>>(new Set());

  const send = (a: BlockedAccountOut) => {
    onMessage("");
    letIn.mutate(a.id, {
      onSuccess: () => {
        setSent((s) => new Set(s).add(a.id));
        onMessage(`Reset link sent to ${a.email}. They can sign in again once they choose a new password.`);
      },
    });
  };

  return (
    <div className="stack stack--6">
      <span className="text-strong">Blocked accounts</span>
      <span className="text-small">
        After 5 failed attempts, clients, VAs and shareholders stay blocked until you send them a reset link. Make sure the request really comes from
        them first. Team accounts are only paused for 15 minutes.
      </span>
      <FormError error={letIn.error} />
      <LoadState query={query} isEmpty={!query.data?.length} empty="Nobody is blocked.">
        {query.data?.map((a) => (
          <div className="list-row" key={a.id}>
            <span className="stack stack--2 u-grow">
              <span className="u-strong">
                {a.fullName} <span className="u-muted">· {roleLabel(a.role)}</span>
              </span>
              <span className="text-small">
                {a.email} · {a.blockedAt ? `blocked ${formatRelative(a.blockedAt)}` : `paused until ${formatTime(a.lockedUntil)}`}
              </span>
            </span>
            <Button size="sm" variant="outline" disabled={letIn.isPending} onClick={() => send(a)}>
              {letIn.isPending && letIn.variables === a.id ? "Sending…" : sent.has(a.id) ? "Send again" : "Send reset link"}
            </Button>
          </div>
        ))}
      </LoadState>
    </div>
  );
}

function Attempts() {
  const [filter, setFilter] = useState<Filter>("auth.login_failed");
  const log = useSignInLog(filter);
  const rows = log.data?.pages.flat() ?? [];

  return (
    <div className="stack stack--12">
      <div className="cluster cluster--between">
        <span className="text-strong">Sign-in attempts</span>
        <SegmentedControl label="Which attempts" size="sm" options={FILTERS} value={filter} onChange={setFilter} />
      </div>
      <LoadState query={log} isEmpty={!rows.length} empty="Nothing here yet.">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Email</th>
                <th>What happened</th>
                <th>IP address</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const event = eventOf(e);
                return (
                  <tr key={e.id}>
                    <td className="u-nowrap">{formatShortDateTime(e.createdAt)}</td>
                    <td className="data-table__strong">{e.actorEmail || "—"}</td>
                    <td>
                      <Badge tone={event.tone}>{event.label}</Badge>
                    </td>
                    <td className="u-nowrap" title={e.userAgent}>
                      {e.ip || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {log.hasNextPage && (
          <Button size="sm" className="u-self-start" disabled={log.isFetchingNextPage} onClick={() => log.fetchNextPage()}>
            {log.isFetchingNextPage ? "Loading…" : "Show older"}
          </Button>
        )}
      </LoadState>
    </div>
  );
}
