"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Building2, CalendarClock, ClipboardList, RefreshCw } from "lucide-react";
import { properties } from "@/data/properties";
import { useAccount } from "@/lib/account-client";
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

/* Team workspace for employees and admins: site visits, bookings and new projects. */

type Data = { crm: boolean; visits: VisitView[]; bookings: BookingView[] };

export function StaffDashboard() {
  const { user, loading } = useAccount();
  const [data, setData] = useState<Data>();
  const [denied, setDenied] = useState(false);
  const [tab, setTab] = useState<"visits" | "bookings" | "projects">("visits");
  const [show, setShow] = useState<"open" | "requested" | "all">("open");
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(
    () =>
      fetch("/api/visits/team")
        .then((r) => r.json())
        .then((d) => (d.ok ? setData(d) : setDenied(true))),
    [],
  );
  useEffect(() => {
    if (user) refresh();
  }, [user, refresh]);

  if (loading) return <div className="card h-96 animate-pulse bg-cream" />;
  if (!user || denied || (user.role !== "staff" && user.role !== "admin"))
    return (
      <div className="card p-10 text-center">
        <p className="font-serif text-2xl">Employees only</p>
        <p className="mt-2 text-muted">
          {user
            ? "This account doesn't have an employee login. Ask an admin to set your role to Employee on the team dashboard."
            : "Log in with your employee account."}
        </p>
        {!user && (
          <Link href="/account/login" className="btn btn-primary mt-6">
            Log in
          </Link>
        )}
      </div>
    );
  if (!data) return <div className="card h-96 animate-pulse bg-cream" />;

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

  const visits = data.visits
    .filter((v) =>
      show === "all"
        ? true
        : show === "requested"
          ? v.status === "requested"
          : v.status === "requested" || v.status === "confirmed",
    )
    .sort((a, b) =>
      show === "all" ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at),
    );
  const waiting = data.visits.filter((v) => v.status === "requested").length;

  const tabs = [
    ["visits", `Site visits${waiting ? ` (${waiting} to confirm)` : ""}`, CalendarClock],
    ["bookings", `Bookings (${data.bookings.length})`, ClipboardList],
    ["projects", "New projects", Building2],
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`btn btn-sm ${tab === k ? "btn-primary" : "btn-outline"}`}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
        <button type="button" onClick={() => { setNote("Checking the CRM for changes…"); refresh().then(() => setNote("Up to date.")); }} className="btn btn-sm btn-outline ml-auto">
          <RefreshCw className="size-4" /> Refresh
        </button>
      </div>

      {!data.crm && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Auto Appy CRM is not connected yet (CRM_SYNC_URL is empty), so visits are kept on the website only.
        </p>
      )}
      {note && (
        <p role="status" className="rounded-xl bg-cream px-4 py-3 text-sm">
          {note}
        </p>
      )}

      {tab === "visits" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2 text-sm">
            {(
              [
                ["open", "Upcoming"],
                ["requested", "To confirm"],
                ["all", "All"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setShow(k)}
                className={`rounded-full px-3 py-1 ${show === k ? "bg-ink text-white" : "bg-cream"}`}
              >
                {l}
              </button>
            ))}
          </div>
          {visits.length === 0 && <p className="card p-6 text-sm text-muted">No visits here.</p>}
          {visits.map((v) => (
            <article key={v.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">{when(v.at)}</p>
                  <p className="text-sm">
                    <Link href={v.href || "#"} className="font-medium hover:text-gold">
                      {v.homeTitle}
                    </Link>{" "}
                    · {v.mode} · Visit {v.id}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {v.name} ·{" "}
                    <a href={`tel:${v.phone.replace(/\s/g, "")}`} className="underline">
                      {v.phone}
                    </a>{" "}
                    · {v.email}
                  </p>
                  {v.note && <p className="mt-1 text-sm">“{v.note}”</p>}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusPill status={v.status} />
                  <span className={`text-xs ${v.crm?.error ? "text-red-700" : "text-muted"}`}>
                    {!data.crm
                      ? ""
                      : v.crm?.error
                        ? `CRM: ${v.crm.error.slice(0, 80)}`
                        : v.crm?.activity
                          ? `In CRM · checked ${v.crm.checked ? when(v.crm.checked) : "—"}`
                          : "Not in CRM yet"}
                  </span>
                </div>
              </div>

              {(v.status === "requested" || v.status === "confirmed") &&
                (editing === v.id ? (
                  <form
                    className="mt-4 flex flex-wrap items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run("reschedule", { id: v.id, at: new FormData(e.currentTarget).get("at") }, "New time saved, sent to the CRM, and the customer was told.");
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
                    {v.status === "requested" && (
                      <button type="button" disabled={busy} onClick={() => run("confirm", { id: v.id }, "Confirmed. The customer got an email.")} className="btn btn-primary btn-sm">
                        Confirm
                      </button>
                    )}
                    <button type="button" onClick={() => setEditing(v.id)} className="btn btn-outline btn-sm">
                      Reschedule
                    </button>
                    <button type="button" disabled={busy} onClick={() => run("done", { id: v.id }, "Marked as visited.")} className="btn btn-outline btn-sm">
                      Mark visited
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const reason = window.prompt("Cancel this visit? Reason (shown in the history):", "");
                        if (reason !== null) run("cancel", { id: v.id, reason }, "Visit cancelled. The customer was told.");
                      }}
                      className="btn btn-outline btn-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const n = window.prompt("Add a note to this visit:");
                        if (n) run("note", { id: v.id, note: n }, "Note added.");
                      }}
                      className="btn btn-outline btn-sm"
                    >
                      Add note
                    </button>
                  </div>
                ))}
              <History items={v.history} />
            </article>
          ))}
        </section>
      )}

      {tab === "bookings" && (
        <section className="space-y-6">
          <form
            className="card grid gap-4 p-6 md:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              if (await run("booking-create", Object.fromEntries(new FormData(form)), "Booking started. The customer can follow it in their account."))
                form.reset();
            }}
          >
            <h2 className="font-serif text-xl md:col-span-2">Start a booking</h2>
            <label>
              <span className="label">Customer&apos;s account email</span>
              <input name="email" type="email" required className="field" placeholder="customer@gmail.com" />
            </label>
            <label>
              <span className="label">Home</span>
              <select name="home" required className="field">
                <option value="">Choose…</option>
                {properties.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Token / booking amount (optional)</span>
              <input name="amount" className="field" placeholder="₹2,00,000 token" />
            </label>
            <label>
              <span className="label">Steps already done</span>
              <select name="stage" className="field" defaultValue="0">
                <option value="0">None yet</option>
                <option value="1">Token paid</option>
              </select>
            </label>
            <label className="md:col-span-2">
              <span className="label">Note for the customer (optional)</span>
              <input name="note" maxLength={500} className="field" />
            </label>
            <div className="md:col-span-2">
              <button disabled={busy} className="btn btn-primary">Start booking</button>
            </div>
          </form>

          {data.bookings.length === 0 && <p className="card p-6 text-sm text-muted">No bookings yet.</p>}
          <div className="grid gap-5 lg:grid-cols-2">
            {data.bookings.map((b) => (
              <article key={b.id} className="card p-6">
                <Link href={b.href || "#"} className="font-serif text-xl hover:text-gold">
                  {b.homeTitle}
                </Link>
                <p className="text-sm text-muted">
                  {b.customer?.name} · {b.customer?.phone} · {b.customer?.email}
                </p>
                <p className="text-xs text-muted">
                  Booking {b.id}
                  {b.amount && ` · ${b.amount}`} · updated {when(b.updatedAt)}
                </p>
                <p className="mt-4 text-xs text-muted">Tap a step to mark it done (or tap a done step to undo it). The customer gets an email.</p>
                <div className="mt-2">
                  <Tracker
                    b={b}
                    onSet={(stage) => !busy && run("booking-stage", { id: b.id, stage }, "Step saved. The customer was told.")}
                  />
                </div>
                <form
                  className="mt-4 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run("booking-note", { id: b.id, note: new FormData(e.currentTarget).get("note") }, "Note saved.");
                  }}
                >
                  <input name="note" defaultValue={b.note} maxLength={500} placeholder="Note shown to the customer" className="field" />
                  <button disabled={busy} className="btn btn-outline btn-sm">Save</button>
                </form>
                <History items={b.history} />
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "projects" && (
        <section className="card p-6">
          <h2 className="font-serif text-xl">Add a new project</h2>
          <p className="mt-2 text-sm text-muted">
            Add the builder, RERA number, launch date, prices and photos. When you
            publish, it goes live and members who searched for homes like it in the
            last month get an email.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/account/listings?new=1" className="btn btn-primary">
              Add new project
            </Link>
            <Link href="/account/listings" className="btn btn-outline">
              My projects
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
