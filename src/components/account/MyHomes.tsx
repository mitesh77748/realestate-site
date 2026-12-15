"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CalendarClock, CalendarPlus, Home, Phone } from "lucide-react";
import { properties } from "@/data/properties";
import { useAccount } from "@/lib/account-client";
import { useSaved } from "@/lib/favorites";
import {
  boxMin,
  boxValue,
  History,
  StatusPill,
  Tracker,
  visitsApi,
  when,
  type BookingView,
  type VisitView,
} from "@/components/account/visit-ui";

/* The customer's own site visits (change time, cancel, book) and booking progress. */

export function MyHomes() {
  const { user, loading } = useAccount();
  const router = useRouter();
  const saved = useSaved();
  const [data, setData] = useState<{ visits: VisitView[]; bookings: BookingView[] }>();
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState("");
  const [busy, setBusy] = useState(false);
  // "Book a visit" links can name the home: /account/homes?home=slug#book
  const [pick, setPick] = useState(() =>
    typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("home") ?? ""),
  );

  const refresh = useCallback(
    () =>
      fetch("/api/visits/mine")
        .then((r) => r.json())
        .then((d) => d.ok && setData(d)),
    [],
  );
  useEffect(() => {
    if (!loading && !user) router.replace("/account/login");
    if (user) refresh();
  }, [loading, user, router, refresh]);

  if (!user || !data) return <div className="card h-80 animate-pulse bg-cream" />;

  async function run(action: string, body: object, done: string) {
    setBusy(true);
    const r = await visitsApi(action, body);
    setBusy(false);
    setNote(r.ok ? done : (r.error ?? "Something went wrong."));
    if (r.ok) {
      setEditing("");
      refresh();
    }
    return r.ok;
  }

  const open = data.visits.filter((v) => v.status === "requested" || v.status === "confirmed");
  const past = data.visits.filter((v) => !open.includes(v));
  const choices = [
    ...saved.map((s) => properties.find((p) => p.slug === s)).filter((p) => p !== undefined),
    ...properties.filter((p) => !saved.includes(p.slug)),
  ];

  return (
    <div className="space-y-10">
      {note && (
        <p role="status" className="rounded-xl bg-cream px-4 py-3 text-sm">
          {note}
        </p>
      )}

      <section>
        <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl">
          <Home className="size-5 text-gold" /> Homes you&apos;re booking
        </h2>
        {data.bookings.length ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {data.bookings.map((b) => (
              <article key={b.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={b.href || "#"} className="font-serif text-xl hover:text-gold">
                      {b.homeTitle}
                    </Link>
                    <p className="text-sm text-muted">
                      {b.price}
                      {b.purpose === "rent" ? " /month" : ""} · Booking {b.id}
                      {b.amount && ` · ${b.amount}`}
                    </p>
                  </div>
                  <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold">
                    {b.stage >= b.steps.length
                      ? "Completed"
                      : `Step ${b.stage + 1} of ${b.steps.length}`}
                  </span>
                </div>
                <div className="mt-5">
                  <Tracker b={b} />
                </div>
                {b.note && (
                  <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-sm">
                    <span className="font-semibold">From our team: </span>
                    {b.note}
                  </p>
                )}
                {b.advisor && (
                  <a href={`tel:${b.advisor.phone.replace(/\s/g, "")}`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
                    <Phone className="size-4" /> {b.advisor.name}, {b.advisor.phone}
                  </a>
                )}
                <History items={b.history} />
              </article>
            ))}
          </div>
        ) : (
          <p className="card p-6 text-sm text-muted">
            When you book a home with us, every step shows here: token, agreement,
            home loan, registration and keys.
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl">
          <CalendarClock className="size-5 text-gold" /> Your site visits
        </h2>
        {open.length ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {open.map((v) => (
              <article key={v.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Link href={v.href || "#"} className="font-serif text-xl hover:text-gold">
                    {v.homeTitle}
                  </Link>
                  <StatusPill status={v.status} />
                </div>
                <p className="mt-2 text-lg font-semibold">{when(v.at)}</p>
                <p className="text-sm text-muted">
                  {v.mode} · Visit {v.id}
                  {v.advisor && ` · ${v.advisor.name}, ${v.advisor.phone}`}
                </p>
                {v.status === "requested" && (
                  <p className="mt-2 text-xs text-muted">
                    Our team will confirm this time, usually within a working hour.
                  </p>
                )}
                {editing === v.id ? (
                  <form
                    className="mt-4 flex flex-wrap items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const at = new FormData(e.currentTarget).get("at");
                      run("reschedule", { id: v.id, at }, "New time sent. Our team will confirm it.");
                    }}
                  >
                    <label className="grow">
                      <span className="label">New date and time (India time)</span>
                      <input name="at" type="datetime-local" required min={boxMin()} defaultValue={boxValue(v.at)} className="field" />
                    </label>
                    <button disabled={busy} className="btn btn-primary">Save</button>
                    <button type="button" onClick={() => setEditing("")} className="btn btn-outline">Back</button>
                  </form>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setEditing(v.id)} className="btn btn-outline btn-sm">
                      Change time
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        window.confirm("Cancel this site visit?") &&
                        run("cancel", { id: v.id }, "Visit cancelled.")
                      }
                      className="btn btn-outline btn-sm"
                    >
                      Cancel visit
                    </button>
                  </div>
                )}
                <History items={v.history} />
              </article>
            ))}
          </div>
        ) : (
          <p className="card p-6 text-sm text-muted">No visits booked yet. Book one below.</p>
        )}

        {past.length > 0 && (
          <details className="mt-5">
            <summary className="cursor-pointer text-sm font-semibold">Past and cancelled visits ({past.length})</summary>
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line">
              {past.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span>
                    <span className="font-medium">{v.homeTitle}</span> · {when(v.at)}
                  </span>
                  <StatusPill status={v.status} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section id="book" className="scroll-mt-28">
        <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl">
          <CalendarPlus className="size-5 text-gold" /> Book a site visit
        </h2>
        <form
          className="card grid gap-4 p-6 md:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = Object.fromEntries(new FormData(form));
            if (await run("book", f, "Visit requested. Our team will confirm the time, and you'll get an email.")) {
              form.reset();
              setPick("");
            }
          }}
        >
          <label className="md:col-span-2">
            <span className="label">Home</span>
            <select name="home" required value={pick} onChange={(e) => setPick(e.target.value)} className="field">
              <option value="">Choose a home…</option>
              {choices.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {saved.includes(p.slug) ? "♥ " : ""}
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Date and time (India time, 10 am – 7 pm)</span>
            <input name="at" type="datetime-local" required min={boxMin()} className="field" />
          </label>
          <label>
            <span className="label">Type</span>
            <select name="mode" className="field">
              <option>Site visit</option>
              <option>Video call</option>
            </select>
          </label>
          <label className="md:col-span-2">
            <span className="label">Anything we should know? (optional)</span>
            <input name="note" maxLength={500} className="field" placeholder="E.g. coming with family, need parking" />
          </label>
          <div className="md:col-span-2">
            <button disabled={busy} className="btn btn-primary">Request visit</button>
          </div>
        </form>
      </section>
    </div>
  );
}
