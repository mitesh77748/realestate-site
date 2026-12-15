"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Flag, Handshake, KeyRound } from "lucide-react";
import { dealsApi, useAccount } from "@/lib/account-client";
import { formatCompactMoney } from "@/lib/format";

type Doc = { id: string; name: string; label: string };
const REASONS = [
  "Wrong price or details",
  "Already sold or let",
  "Photos aren't of this home",
  "Looks like a scam",
  "Other",
];

/** Pick documents to attach to an application. */
function DocPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  useEffect(() => {
    fetch("/api/deals/mine")
      .then((r) => r.json())
      .then((d) => setDocs(d.documents ?? []));
  }, []);
  if (!docs) return null;
  return (
    <fieldset className="text-sm">
      <legend className="label">Attach documents (optional)</legend>
      {docs.length === 0 ? (
        <p className="text-xs text-muted">
          Upload salary slips or ID under{" "}
          <Link href="/account#deals" className="underline">
            Account → Documents
          </Link>{" "}
          to attach them.
        </p>
      ) : (
        docs.map((d) => (
          <label key={d.id} className="flex items-center gap-2 py-0.5">
            <input
              type="checkbox"
              className="accent-gold"
              checked={value.includes(d.id)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...value, d.id]
                    : value.filter((x) => x !== d.id),
                )
              }
            />
            {d.label}: {d.name}
          </label>
        ))
      )}
    </fieldset>
  );
}

/**
 * "Make an offer" (homes for sale), "Apply to rent" (rentals) and "Report this listing", for
 * logged-in members. home = "p:slug" for the site's listings, "o:id" for website listings.
 */
export function HomeActions({
  home,
  purpose,
  price,
  title,
}: {
  home: string;
  purpose: "sale" | "rent";
  price: number;
  title: string;
}) {
  const { user, loading, flags } = useAccount();
  const [open, setOpen] = useState<"deal" | "report" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [docs, setDocs] = useState<string[]>([]);

  if (loading) return null;
  const dealOn =
    purpose === "sale" ? flags.offers !== false : flags.applications !== false;
  if (!user)
    return (
      <p className="rounded-xl bg-cream p-4 text-sm">
        <Link href="/account/login" className="font-semibold underline">
          Log in or create a free account
        </Link>{" "}
        to {purpose === "sale" ? "make an offer" : "apply to rent"} online and
        track it.
      </p>
    );

  async function send(e: React.FormEvent<HTMLFormElement>, action: string) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    setBusy(true);
    const d = await dealsApi<{ hidden?: boolean }>(action, {
      ...f,
      home,
      pets: f.pets === "on",
      docs,
    });
    setBusy(false);
    if (!d.ok)
      return setMsg({ ok: false, text: d.error ?? "Something went wrong." });
    setOpen(null);
    setMsg({
      ok: true,
      text:
        action === "offer"
          ? "Offer sent. You'll get a notification and an email when the seller answers."
          : action === "apply-rent"
            ? "Application sent to the landlord. Track it on your account page."
            : "Thank you. Our team will check this listing.",
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {dealOn && (
          <button
            type="button"
            onClick={() => setOpen(open === "deal" ? null : "deal")}
            className="btn btn-primary flex-1"
          >
            {purpose === "sale" ? (
              <Handshake className="size-4" />
            ) : (
              <KeyRound className="size-4" />
            )}
            {purpose === "sale" ? "Make an offer" : "Apply to rent"}
          </button>
        )}
        {flags.reports !== false && (
          <button
            type="button"
            onClick={() => setOpen(open === "report" ? null : "report")}
            className="btn btn-outline"
            aria-label="Report this listing"
            title="Report this listing"
          >
            <Flag className="size-4" />
          </button>
        )}
      </div>
      {msg && (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-700"}`}
        >
          {msg.text}
        </p>
      )}

      {open === "deal" && purpose === "sale" && (
        <form
          onSubmit={(e) => send(e, "offer")}
          className="space-y-3 rounded-xl border border-line p-4"
        >
          <p className="text-sm text-muted">
            Asking price {formatCompactMoney(price)}. The seller can accept,
            decline or counter.
          </p>
          <label className="block">
            <span className="label">Your offer (₹)</span>
            <input
              name="amount"
              inputMode="numeric"
              required
              defaultValue={price}
              className="field"
            />
          </label>
          <label className="block">
            <span className="label">Paying with</span>
            <select name="funding" className="field">
              {["Home loan", "Own funds", "Both"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">Note to the seller (optional)</span>
            <textarea
              name="message"
              rows={2}
              maxLength={500}
              className="field"
              placeholder="e.g. Ready to pay the token amount this week"
            />
          </label>
          <button disabled={busy} className="btn btn-primary w-full">
            {busy ? "Sending…" : "Send offer"}
          </button>
        </form>
      )}

      {open === "deal" && purpose === "rent" && (
        <form
          onSubmit={(e) => send(e, "apply-rent")}
          className="space-y-3 rounded-xl border border-line p-4"
        >
          <p className="text-sm text-muted">
            Rent {formatCompactMoney(price)}/month for “{title}”. Most landlords
            look for a take-home income of at least 3× the rent.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Monthly take-home (₹)</span>
              <input
                name="income"
                inputMode="numeric"
                required
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Move-in date</span>
              <input
                name="move"
                type="date"
                min={today}
                required
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">People</span>
              <input
                name="people"
                type="number"
                min={1}
                max={12}
                defaultValue={2}
                required
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Tenant type</span>
              <select name="tenant" className="field">
                {["Family", "Bachelor(s)", "Company lease"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="label">Mobile number</span>
            <input
              name="phone"
              type="tel"
              defaultValue={user.phone}
              required
              className="field"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="pets" className="accent-gold" /> I have
            pets
          </label>
          <DocPicker value={docs} onChange={setDocs} />
          <label className="block">
            <span className="label">Note to the landlord (optional)</span>
            <textarea
              name="message"
              rows={2}
              maxLength={400}
              className="field"
            />
          </label>
          <button disabled={busy} className="btn btn-primary w-full">
            {busy ? "Sending…" : "Send application"}
          </button>
        </form>
      )}

      {open === "report" && (
        <form
          onSubmit={(e) => send(e, "report")}
          className="space-y-3 rounded-xl border border-line p-4"
        >
          <p className="text-sm font-semibold">
            What&apos;s wrong with this listing?
          </p>
          <select name="reason" required className="field" defaultValue="">
            <option value="" disabled>
              Choose a reason…
            </option>
            {REASONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <textarea
            name="details"
            rows={2}
            maxLength={500}
            className="field"
            placeholder="Anything that helps our team check it (optional)"
          />
          <button disabled={busy} className="btn btn-outline w-full">
            {busy ? "Sending…" : "Send report"}
          </button>
        </form>
      )}
    </div>
  );
}
