"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Play, XCircle } from "lucide-react";
import { Pill } from "@/components/account/AccountExtras";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const post = (action: string, body: object) =>
  fetch(`/api/admin/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => r.json());

/** Visitors' reports about listings: remove the listing (uphold) or dismiss. */
export function ReportsTab() {
  type R = {
    id: string;
    reason: string;
    details: string;
    status: string;
    at: string;
    by: string;
    homeInfo?: { title: string; href: string };
  };
  const [list, setList] = useState<R[] | null>(null);
  const load = useCallback(
    () =>
      fetch("/api/admin/reports")
        .then((r) => r.json())
        .then((d) => setList(d.reports ?? [])),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);
  if (!list) return <div className="h-24 animate-pulse rounded-xl bg-cream" />;
  if (!list.length)
    return (
      <p className="card p-8 text-center text-muted">
        No reports. Visitors can report a listing from its page.
      </p>
    );
  return (
    <div className="space-y-3">
      {list.map((r) => (
        <div
          key={r.id}
          className="card flex flex-wrap items-start justify-between gap-3 p-4 text-sm"
        >
          <div>
            <p>
              <b>{r.reason}</b> ·{" "}
              {r.homeInfo ? (
                <Link href={r.homeInfo.href} className="underline">
                  {r.homeInfo.title}
                </Link>
              ) : (
                "removed home"
              )}
            </p>
            {r.details && <p className="mt-1 text-muted">“{r.details}”</p>}
            <p className="mt-1 text-xs text-muted">
              {when(r.at)} · by {r.by}
            </p>
          </div>
          {r.status === "open" ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  post("report-act", { id: r.id, act: "uphold" }).then(load)
                }
                className="btn btn-primary btn-sm"
              >
                Remove listing
              </button>
              <button
                type="button"
                onClick={() =>
                  post("report-act", { id: r.id, act: "dismiss" }).then(load)
                }
                className="btn btn-outline btn-sm"
              >
                Dismiss
              </button>
            </div>
          ) : (
            <Pill s={r.status === "upheld" ? "approved" : "withdrawn"} />
          )}
        </div>
      ))}
      <p className="text-xs text-muted">
        Website listings with 3 open reports are hidden automatically until
        someone on the team checks them.
      </p>
    </div>
  );
}

/** Who did what, newest first. */
export function ActivityTab() {
  type A = { id: string; at: string; who: string; what: string; level: string };
  const [list, setList] = useState<A[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    fetch("/api/admin/activity")
      .then((r) => r.json())
      .then((d) => setList(d.activity ?? []));
  }, []);
  if (!list) return <div className="h-24 animate-pulse rounded-xl bg-cream" />;
  const shown = list.filter(
    (a) => !q || `${a.who} ${a.what}`.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="space-y-3">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter by name or action…"
        className="field max-w-sm"
        aria-label="Filter activity"
      />
      <ul className="card divide-y divide-line text-sm">
        {shown.length === 0 && (
          <li className="p-6 text-center text-muted">Nothing yet.</li>
        )}
        {shown.map((a) => (
          <li key={a.id} className="flex items-start gap-3 px-4 py-2.5">
            {a.level === "warn" ? (
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            )}
            <span className="flex-1">
              <b>{a.who}</b> {a.what}
            </span>
            <span className="shrink-0 text-xs text-muted">{when(a.at)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Settings = {
  flags: { key: string; name: string; on: boolean }[];
  jobs: { key: string; name: string; about: string }[];
  runs: { job: string; at: string; ms: number; result: string; by: string }[];
  system: {
    checks: [string, boolean, string][];
    node: string;
    uptimeMin: number;
    memoryMb: number;
    mode: string;
    files: { name: string; kb: number }[];
  };
};

/** System status, feature switches and scheduled jobs. */
export function SystemTab() {
  const [s, setS] = useState<Settings | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const load = useCallback(
    () =>
      fetch("/api/admin/settings")
        .then((r) => r.json())
        .then((d) => d.ok && setS(d)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);
  if (!s) return <div className="h-40 animate-pulse rounded-xl bg-cream" />;

  async function flip(key: string, on: boolean) {
    await post("flag", { key, on });
    load();
  }
  async function run(job: string) {
    setBusy(job);
    const d = await post("job", { job });
    setBusy("");
    setNote(
      d.ok
        ? `${s!.jobs.find((j) => j.key === job)?.name}: ${d.result} (${d.ms} ms)`
        : d.error,
    );
    load();
  }
  const lastRun = (job: string) => s.runs.find((r) => r.job === job);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-5">
        <h3 className="font-serif text-xl">System status</h3>
        <ul className="mt-3 space-y-2 text-sm">
          {s.system.checks.map(([name, ok, how]) => (
            <li key={name} className="flex items-start gap-2">
              {ok ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
              )}
              <span>
                {name}
                {!ok && (
                  <span className="block text-xs text-muted">Set {how}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 text-sm">
          <dt className="text-muted">Node.js</dt>
          <dd>{s.system.node}</dd>
          <dt className="text-muted">Mode</dt>
          <dd>{s.system.mode}</dd>
          <dt className="text-muted">Running for</dt>
          <dd>
            {s.system.uptimeMin < 120
              ? `${s.system.uptimeMin} min`
              : `${Math.round(s.system.uptimeMin / 60)} h`}
          </dd>
          <dt className="text-muted">Memory</dt>
          <dd>{s.system.memoryMb} MB</dd>
        </dl>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-semibold">Data files</summary>
          <ul className="mt-2 space-y-1 text-xs">
            {s.system.files.map((f) => (
              <li key={f.name} className="flex justify-between">
                <span>{f.name}</span>
                <span>{f.kb} KB</span>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="card p-5">
        <h3 className="font-serif text-xl">Switches</h3>
        <p className="text-sm text-muted">
          Turn a feature off for everyone straight away, for example while you
          deal with spam.
        </p>
        <ul className="mt-3 divide-y divide-line">
          {s.flags.map((f) => (
            <li
              key={f.key}
              className="flex items-center justify-between py-2.5 text-sm"
            >
              <span>{f.name}</span>
              <button
                type="button"
                role="switch"
                aria-checked={f.on}
                aria-label={f.name}
                onClick={() => flip(f.key, !f.on)}
                className={`relative h-6 w-11 rounded-full transition-colors ${f.on ? "bg-emerald-600" : "bg-line"}`}
              >
                <span
                  className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${f.on ? "left-[22px]" : "left-0.5"}`}
                />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-5 lg:col-span-2">
        <h3 className="font-serif text-xl">Scheduled jobs</h3>
        <p className="text-sm text-muted">
          These run every day once a scheduler calls <code>/api/cron</code> with
          your CRON_SECRET. You can also run them now.
        </p>
        {note && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-cream px-3 py-2 text-sm"
          >
            {note}
          </p>
        )}
        <ul className="mt-3 divide-y divide-line">
          {s.jobs.map((j) => {
            const r = lastRun(j.key);
            return (
              <li
                key={j.key}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <span>
                  <b>{j.name}</b>
                  <span className="block text-muted">{j.about}</span>
                  <span className="block text-xs text-muted">
                    {r
                      ? `Last run ${when(r.at)} by ${r.by}: ${r.result}`
                      : "Not run yet"}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={busy === j.key}
                  onClick={() => run(j.key)}
                  className="btn btn-outline btn-sm"
                >
                  <Play className="size-3.5" />
                  {busy === j.key ? "Running…" : "Run now"}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
