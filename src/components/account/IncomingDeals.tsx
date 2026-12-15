"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { dealsApi } from "@/lib/account-client";
import { formatCompactMoney } from "@/lib/format";
import { Pill } from "@/components/account/AccountExtras";

type HomeRef = { title: string; href: string; price: number } | undefined;
type Contact = { email: string; phone: string } | undefined;
type Offer = {
  id: string;
  name: string;
  amount: number;
  counter?: number;
  funding: string;
  message: string;
  status: string;
  at: string;
  homeInfo: HomeRef;
  contact: Contact;
};
type App = {
  id: string;
  kind: "rent" | "loan";
  name: string;
  phone: string;
  details: Record<string, string | number | boolean>;
  docs: string[];
  notes: string[];
  status: string;
  at: string;
  homeInfo: HomeRef;
  contact: Contact;
};

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const show = (k: string, v: string | number | boolean) =>
  typeof v === "boolean"
    ? v
      ? "Yes"
      : "No"
    : typeof v === "number" && /income|amount|emi/i.test(k)
      ? formatCompactMoney(v)
      : String(v);

/** Offers and applications to answer: the owner's own listings, or everything for the team. */
export function IncomingDeals({
  empty = "No offers or applications yet.",
}: {
  empty?: string;
}) {
  const [data, setData] = useState<{
    offers: Offer[];
    applications: App[];
  } | null>(null);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<"all" | "open">("open");
  const load = useCallback(
    () =>
      fetch("/api/deals/incoming")
        .then((r) => r.json())
        .then((d) => d.ok && setData(d)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);
  if (!data) return <div className="h-24 animate-pulse rounded-xl bg-cream" />;

  async function act(path: string, body: object, done: string) {
    const d = await dealsApi(path, body);
    setNote(d.ok ? done : (d.error ?? ""));
    load();
  }
  async function counter(o: Offer) {
    const v = window.prompt(
      `Counter-offer for “${o.homeInfo?.title}” (₹). The buyer offered ${formatCompactMoney(o.amount)}.`,
      String(o.homeInfo?.price ?? ""),
    );
    if (v)
      act(
        "offer-act",
        { id: o.id, act: "counter", amount: v },
        "Counter-offer sent to the buyer.",
      );
  }
  const live = (s: string) =>
    ["pending", "countered", "in progress"].includes(s);
  const offers = data.offers.filter((o) => open === "all" || live(o.status));
  const apps = data.applications.filter(
    (a) => open === "all" || live(a.status),
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2 text-sm">
        {(["open", "all"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setOpen(k)}
            className={`rounded-full px-3 py-1 font-semibold ${open === k ? "bg-ink text-white" : "bg-cream"}`}
          >
            {k === "open" ? "Waiting for an answer" : "All"}
          </button>
        ))}
      </div>
      {note && (
        <p role="status" className="rounded-lg bg-cream px-3 py-2 text-sm">
          {note}
        </p>
      )}
      {!offers.length && !apps.length && (
        <p className="text-sm text-muted">{empty}</p>
      )}

      {offers.map((o) => (
        <div key={o.id} className="card p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              <b>{formatCompactMoney(o.amount)}</b> offered by {o.name} for{" "}
              {o.homeInfo ? (
                <Link href={o.homeInfo.href} className="underline">
                  {o.homeInfo.title}
                </Link>
              ) : (
                "a removed home"
              )}
            </p>
            <Pill s={o.status} />
          </div>
          <p className="mt-1 text-xs text-muted">
            {day(o.at)} · paying with {o.funding}
            {o.homeInfo
              ? ` · asking ${formatCompactMoney(o.homeInfo.price)}`
              : ""}
            {o.counter
              ? ` · you countered ${formatCompactMoney(o.counter)}`
              : ""}
            {o.contact
              ? ` · ${o.contact.email}${o.contact.phone ? `, ${o.contact.phone}` : ""}`
              : ""}
          </p>
          {o.message && (
            <p className="mt-2 rounded-lg bg-cream p-2">“{o.message}”</p>
          )}
          {o.status === "pending" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  act(
                    "offer-act",
                    { id: o.id, act: "accept" },
                    "Offer accepted. Other open offers on this home were declined.",
                  )
                }
                className="btn btn-primary btn-sm"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => counter(o)}
                className="btn btn-outline btn-sm"
              >
                Counter
              </button>
              <button
                type="button"
                onClick={() =>
                  act(
                    "offer-act",
                    { id: o.id, act: "decline" },
                    "Offer declined.",
                  )
                }
                className="btn btn-outline btn-sm text-red-600"
              >
                Decline
              </button>
            </div>
          )}
        </div>
      ))}

      {apps.map((a) => (
        <div key={a.id} className="card p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              {a.kind === "rent" ? (
                <>
                  Rental application from <b>{a.name}</b> for{" "}
                  {a.homeInfo ? (
                    <Link href={a.homeInfo.href} className="underline">
                      {a.homeInfo.title}
                    </Link>
                  ) : (
                    "a removed home"
                  )}
                </>
              ) : (
                <>
                  Home-loan application from <b>{a.name}</b>
                </>
              )}
            </p>
            <Pill s={a.status} />
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
            {Object.entries(a.details)
              .filter(([, v]) => v !== "" && v !== undefined)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd>{show(k, v)}</dd>
                </div>
              ))}
            <div>
              <dt className="text-xs text-muted">Phone</dt>
              <dd>{a.phone}</dd>
            </div>
          </dl>
          {a.notes.map((n) => (
            <p
              key={n}
              className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-900"
            >
              ⚠ {n}
            </p>
          ))}
          {a.docs.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-3">
              {a.docs.map((d, i) => (
                <a
                  key={d}
                  href={`/api/documents/${d}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline"
                >
                  <FileText className="size-3.5" />
                  Document {i + 1}
                </a>
              ))}
            </p>
          )}
          {live(a.status) && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  act(
                    "app-act",
                    { id: a.id, act: "approve" },
                    "Approved. The applicant was told.",
                  )
                }
                className="btn btn-primary btn-sm"
              >
                Approve
              </button>
              {a.status === "pending" && (
                <button
                  type="button"
                  onClick={() =>
                    act(
                      "app-act",
                      { id: a.id, act: "progress" },
                      "Marked as in progress.",
                    )
                  }
                  className="btn btn-outline btn-sm"
                >
                  In progress
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  act(
                    "app-act",
                    { id: a.id, act: "decline" },
                    "Declined. The applicant was told.",
                  )
                }
                className="btn btn-outline btn-sm text-red-600"
              >
                Decline
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
