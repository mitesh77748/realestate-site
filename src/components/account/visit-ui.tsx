"use client";

import { Check, Circle } from "lucide-react";

/* Small pieces shared by the customer's "My visits and bookings" page and the team workspace. */

export type VisitView = {
  id: string;
  uid: string;
  name: string;
  email: string;
  phone: string;
  home: string;
  homeTitle: string;
  href: string;
  price: string;
  advisor: { name: string; phone: string } | null;
  mode: string;
  at: string;
  status: "requested" | "confirmed" | "done" | "cancelled";
  note: string;
  crm?: { activity?: string; checked?: string; error?: string };
  history: { at: string; by: string; text: string }[];
  createdAt: string;
};

export type BookingView = {
  id: string;
  uid: string;
  home: string;
  homeTitle: string;
  href: string;
  price: string;
  advisor: { name: string; phone: string } | null;
  purpose: "sale" | "rent";
  stage: number;
  steps: string[];
  amount: string;
  note: string;
  history: { at: string; by: string; text: string }[];
  updatedAt: string;
  customer?: { name: string; email: string; phone: string };
};

export async function visitsApi<T = Record<string, unknown>>(
  action: string,
  body: object = {},
) {
  const r = await fetch(`/api/visits/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await r
    .json()
    .catch(() => ({ ok: false, error: "Something went wrong. Please try again." }))) as {
    ok: boolean;
    error?: string;
    field?: string;
  } & T;
}

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** The value a date-time box needs ("2026-12-20T11:00"), in India time. */
export const boxValue = (iso: string) =>
  new Date(Date.parse(iso) + 5.5 * 3_600_000).toISOString().slice(0, 16);

/** Earliest time the box allows: 2 hours from now, India time. */
export const boxMin = () => boxValue(new Date(Date.now() + 2 * 3_600_000).toISOString());

const STATUS = {
  requested: ["Waiting for confirmation", "bg-amber-100 text-amber-900"],
  confirmed: ["Confirmed", "bg-emerald-100 text-emerald-900"],
  done: ["Visited", "bg-cream text-ink"],
  cancelled: ["Cancelled", "bg-red-50 text-red-800"],
} as const;

export function StatusPill({ status }: { status: VisitView["status"] }) {
  const [label, cls] = STATUS[status];
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

/** The booking steps as a vertical tracker. With onSet, each step is a button (team only). */
export function Tracker({
  b,
  onSet,
}: {
  b: BookingView;
  onSet?: (stage: number) => void;
}) {
  return (
    <ol className="space-y-2">
      {b.steps.map((s, i) => {
        const done = i < b.stage;
        const next = i === b.stage;
        const body = (
          <span className="flex items-center gap-3">
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                done
                  ? "bg-gold text-white"
                  : next
                    ? "border-2 border-gold text-gold"
                    : "border border-line text-muted"
              }`}
            >
              {done ? <Check className="size-4" /> : next ? <Circle className="size-3 fill-gold" /> : i + 1}
            </span>
            <span className={done ? "font-medium" : next ? "font-semibold" : "text-muted"}>
              {s}
              {next && <span className="ml-2 text-xs font-normal text-gold">Next step</span>}
            </span>
          </span>
        );
        return (
          <li key={s}>
            {onSet ? (
              <button
                type="button"
                onClick={() => onSet(done ? i : i + 1)}
                className="w-full rounded-xl px-2 py-1 text-left text-sm hover:bg-cream"
                title={done ? "Mark this step as not done" : "Mark done up to this step"}
              >
                {body}
              </button>
            ) : (
              <div className="px-2 py-1 text-sm">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function History({ items }: { items: { at: string; by: string; text: string }[] }) {
  if (!items.length) return null;
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted">History ({items.length})</summary>
      <ul className="mt-2 space-y-1">
        {items.slice(0, 20).map((h, i) => (
          <li key={i} className="text-muted">
            <span className="text-ink">{h.text}</span> · {h.by} · {when(h.at)}
          </li>
        ))}
      </ul>
    </details>
  );
}
