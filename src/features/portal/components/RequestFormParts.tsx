"use client";

import { useState, type KeyboardEvent } from "react";
import { Button, Icon, Input } from "@/components/ui";

/** Pieces shared by the request forms (Request a Blueprint, Upgrade to Premium). */

/** Whether two names are the same, ignoring case and spaces around them. */
export const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Opens the booking page in a new tab once a request is saved. Call it during the click: browsers block tabs opened
 * after the request comes back. `go` returns false when the browser blocked the tab.
 */
export function bookingTab() {
  const tab = window.open("", "_blank");
  return {
    go: (url: string) => {
      if (!tab) return false;
      tab.opener = null;
      tab.location.href = url;
      return true;
    },
    close: () => tab?.close(),
  };
}

/** A chip for something the client typed, with a button to remove it. */
export function RemovableChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="chip chip--square chip--on crm-req-chip">
      {label}
      <button type="button" className="crm-req-chip__remove" aria-label={`Remove ${label}`} onClick={onRemove}>
        <Icon name="close" size={12} strokeWidth={2.6} />
      </button>
    </span>
  );
}

/** A text box with Add: Enter adds the name too (instead of submitting the whole form). */
export function AddName({ id, placeholder, full, onAdd }: { id: string; placeholder: string; full: boolean; onAdd: (name: string) => void }) {
  const [value, setValue] = useState("");
  const add = () => {
    const n = value.trim().replace(/\s+/g, " ");
    if (!n || full) return;
    onAdd(n);
    setValue("");
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    add();
  };
  return (
    <div className="cluster cluster--nowrap cluster--6">
      <Input
        id={id}
        size="sm"
        maxLength={60}
        value={value}
        disabled={full}
        placeholder={full ? "That’s the most you can add here" : placeholder}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <Button size="sm" variant="outline" disabled={!value.trim() || full} onClick={add}>
        <Icon name="plus" size={13} strokeWidth={2.6} />
        Add
      </Button>
    </div>
  );
}
