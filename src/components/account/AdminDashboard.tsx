"use client";

/* eslint-disable @next/next/no-img-element -- owner photos come from our own upload route */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, Download, FileUp, Plus, X } from "lucide-react";
import { areas } from "@/data/areas";
import { useAccount } from "@/lib/account-client";
import { IncomingDeals } from "@/components/account/IncomingDeals";
import {
  ActivityTab,
  ReportsTab,
  SystemTab,
} from "@/components/account/AdminTools";
import { formatCompactMoney, typeLabels } from "@/lib/format";
import { photoUrl, statusText, type OwnerListing } from "@/lib/listing-types";

type Overview = {
  stats: Record<
    | "accounts"
    | "verified"
    | "newToday"
    | "owners"
    | "live"
    | "pending"
    | "rejected"
    | "enquiries"
    | "savedHomes"
    | "twoStep",
    number
  >;
  queue: OwnerListing[];
  listings: OwnerListing[];
  users: {
    name: string;
    email: string;
    phone: string;
    verified: boolean;
    role: string;
    createdAt: string;
    lastLogin?: string;
    enquiries: number;
  }[];
  enquiries: {
    ref: string;
    topic: string;
    about: string;
    at: string;
    name: string;
    email: string;
  }[];
};

const day = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
const areaName = (slug: string) =>
  areas.find((a) => a.slug === slug)?.name ?? slug;

export function AdminDashboard() {
  const { user, loading } = useAccount();
  const [data, setData] = useState<Overview | null>(null);
  const [denied, setDenied] = useState(false);
  const [tab, setTab] = useState<
    | "queue"
    | "listings"
    | "accounts"
    | "enquiries"
    | "deals"
    | "reports"
    | "activity"
    | "system"
  >("queue");
  const [note, setNote] = useState("");

  const refresh = useCallback(
    () =>
      fetch("/api/admin/overview")
        .then((r) => r.json())
        .then((d) => (d.ok ? setData(d) : setDenied(true))),
    [],
  );
  useEffect(() => {
    if (user) refresh();
  }, [user, refresh]);

  if (loading) return <div className="card h-96 animate-pulse bg-cream" />;
  if (!user || denied || (user && user.role !== "admin"))
    return (
      <div className="card p-10 text-center">
        <p className="font-serif text-2xl">Team members only</p>
        <p className="mt-2 text-muted">
          {user
            ? "This account is not on the team list."
            : "Log in with your team account to open the dashboard."}
        </p>
        {!user && (
          <Link href="/account/login" className="btn btn-primary mt-6">
            Log in
          </Link>
        )}
      </div>
    );
  if (!data) return <div className="card h-96 animate-pulse bg-cream" />;

  async function setRole(email: string, role: string) {
    const r = await fetch("/api/admin/set-role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    }).then((x) => x.json());
    setNote(
      r.ok
        ? `${email} is now ${role === "staff" ? "an employee" : `a ${role}`}.`
        : r.error,
    );
    refresh();
  }

  async function review(
    l: OwnerListing,
    decision: "approve" | "reject" | "close",
  ) {
    let reason = "";
    if (decision === "reject") {
      reason =
        window.prompt(
          "What should the owner change? (shown to them)",
          "Please add clearer daylight photos of the living room and kitchen.",
        ) ?? "";
      if (!reason) return;
    }
    const r = await fetch("/api/admin/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: l.id, decision, note: reason }),
    }).then((x) => x.json());
    setNote(
      r.ok
        ? `“${l.title}”: ${decision === "approve" ? "now live" : decision === "close" ? "closed" : "sent back to the owner"}.`
        : r.error,
    );
    refresh();
  }

  async function importCsv(file: File | undefined) {
    if (!file) return;
    const r = await fetch("/api/admin/import", {
      method: "POST",
      headers: { "Content-Type": "text/csv" },
      body: await file.text(),
    }).then((x) => x.json());
    setNote(
      r.ok
        ? `Imported ${r.added} listing${r.added === 1 ? "" : "s"}.${r.errors.length ? ` Skipped: ${r.errors.join(" · ")}` : ""}`
        : r.error,
    );
    refresh();
  }

  const s = data.stats;
  const tiles: [string, number, string?][] = [
    [
      "Accounts",
      s.accounts,
      `${s.verified} confirmed · ${s.newToday} new today`,
    ],
    [
      "Waiting for review",
      s.pending,
      s.pending ? "Check the queue below" : "All clear",
    ],
    [
      "Live owner listings",
      s.live,
      `${s.owners} owner${s.owners === 1 ? "" : "s"}`,
    ],
    ["Enquiries from accounts", s.enquiries, `${s.savedHomes} homes saved`],
  ];

  return (
    <div className="space-y-8">
      <div className="card flex flex-wrap items-center justify-between gap-4 bg-ink p-6 text-white">
        <div>
          <p className="font-serif text-2xl">New project or listing?</p>
          <p className="text-sm text-white/70">
            Add it with photos, builder and RERA details. It goes live when you
            press Publish, and members whose searches from the last 30 days
            match get an email and a notification.
          </p>
        </div>
        <Link
          href="/account/listings?new=1"
          className="btn bg-gold text-ink hover:bg-gold/90"
        >
          <Plus className="size-4" />
          Add new project
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([k, v, sub]) => (
          <div key={k} className="card p-5">
            <p className="text-sm text-muted">{k}</p>
            <p className="mt-1 text-3xl font-bold">{v}</p>
            {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
          </div>
        ))}
      </div>

      <div className="card flex flex-wrap items-center gap-2 p-4">
        <span className="mr-2 text-sm font-semibold">Export</span>
        <a href="/api/admin/listings.csv" className="btn btn-outline btn-sm">
          <Download className="size-3.5" />
          Owner listings
        </a>
        <a href="/api/admin/accounts.csv" className="btn btn-outline btn-sm">
          <Download className="size-3.5" />
          Accounts
        </a>
        <a href="/api/admin/enquiries.csv" className="btn btn-outline btn-sm">
          <Download className="size-3.5" />
          Enquiries
        </a>
        <span className="mx-2 hidden h-6 w-px bg-line sm:block" />
        <label className="btn btn-primary btn-sm cursor-pointer">
          <FileUp className="size-3.5" />
          Import listings (CSV)
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => importCsv(e.target.files?.[0])}
          />
        </label>
        <span className="text-xs text-muted">
          Same columns as the export. Imported rows go live; add photos
          afterwards.
        </span>
      </div>

      {note && (
        <p role="status" className="rounded-xl bg-cream px-4 py-3 text-sm">
          {note}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["queue", `Review queue (${data.queue.length})`],
            ["listings", "Owner listings"],
            ["accounts", "Accounts"],
            ["enquiries", "Enquiries"],
            ["deals", "Offers & applications"],
            ["reports", "Reports"],
            ["activity", "Activity log"],
            ["system", "System & jobs"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? "bg-ink text-white" : "bg-cream text-ink hover:bg-sand"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "queue" &&
        (data.queue.length === 0 ? (
          <p className="card p-8 text-center text-muted">
            Nothing waiting. New and edited owner listings appear here.
          </p>
        ) : (
          <ul className="space-y-4">
            {data.queue.map((l) => (
              <li key={l.id} className="card p-5">
                <div className="flex flex-col gap-5 lg:flex-row">
                  <div className="grid shrink-0 grid-cols-3 gap-2 lg:w-80">
                    {l.photos.slice(0, 6).map((p) => (
                      <img
                        key={p}
                        src={photoUrl(p)}
                        alt=""
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-xl">{l.title}</p>
                    <p className="text-sm text-muted">
                      {typeLabels[l.type]} · {areaName(l.area)} ·{" "}
                      {formatCompactMoney(l.price)}
                      {l.purpose === "rent" ? " /month" : ""} · {l.sqft} sq ft ·
                      by {l.ownerName}
                    </p>
                    <p className="mt-3 line-clamp-4 text-sm whitespace-pre-line">
                      {l.description}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => review(l, "approve")}
                        className="btn btn-primary btn-sm"
                      >
                        <Check className="size-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => review(l, "reject")}
                        className="btn btn-outline btn-sm text-red-600"
                      >
                        <X className="size-3.5" />
                        Send back
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ))}

      {tab === "listings" && (
        <Table
          head={[
            "Listing",
            "Locality",
            "Price",
            "Owner",
            "Status",
            "Updated",
            "",
          ]}
        >
          {data.listings.map((l) => (
            <tr key={l.id} className="border-t border-line">
              <td className="py-2.5 pr-3 font-medium">
                {l.status === "live" ? (
                  <Link href={`/owners/${l.id}`} className="hover:underline">
                    {l.title}
                  </Link>
                ) : (
                  l.title
                )}
              </td>
              <td className="pr-3">{areaName(l.area)}</td>
              <td className="pr-3">{formatCompactMoney(l.price)}</td>
              <td className="pr-3">{l.ownerName}</td>
              <td className="pr-3">{statusText[l.status]}</td>
              <td className="pr-3 text-muted">{day(l.updatedAt)}</td>
              <td>
                {l.status === "live" && (
                  <button
                    type="button"
                    onClick={() => review(l, "close")}
                    className="text-xs font-semibold underline"
                  >
                    Take down
                  </button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}

      {tab === "accounts" && (
        <Table
          head={[
            "Name",
            "Email",
            "Mobile",
            "Role",
            "Joined",
            "Last login",
            "Enquiries",
          ]}
        >
          {data.users.map((u) => (
            <tr key={u.email} className="border-t border-line">
              <td className="py-2.5 pr-3 font-medium">{u.name}</td>
              <td className="pr-3">
                {u.email}
                {!u.verified && (
                  <span className="ml-1 text-xs text-amber-700">
                    (not confirmed)
                  </span>
                )}
              </td>
              <td className="pr-3">{u.phone || "—"}</td>
              <td className="pr-3">
                {u.role === "admin" ? (
                  "Admin"
                ) : (
                  <select
                    aria-label={`Role for ${u.email}`}
                    value={u.role}
                    onChange={(e) => setRole(u.email, e.target.value)}
                    className="rounded-lg border border-line bg-white px-2 py-1 text-sm"
                  >
                    <option value="member">Member</option>
                    <option value="owner">Owner</option>
                    <option value="staff">Employee</option>
                  </select>
                )}
              </td>
              <td className="pr-3 text-muted">{day(u.createdAt)}</td>
              <td className="pr-3 text-muted">{day(u.lastLogin)}</td>
              <td>{u.enquiries}</td>
            </tr>
          ))}
        </Table>
      )}

      {tab === "enquiries" && (
        <Table head={["Ref", "When", "Type", "About", "Name", "Email"]}>
          {data.enquiries.map((q) => (
            <tr key={q.ref + q.email} className="border-t border-line">
              <td className="py-2.5 pr-3 font-semibold">{q.ref}</td>
              <td className="pr-3 text-muted">{day(q.at)}</td>
              <td className="pr-3">{q.topic}</td>
              <td className="pr-3">{q.about}</td>
              <td className="pr-3">{q.name}</td>
              <td>{q.email}</td>
            </tr>
          ))}
        </Table>
      )}
      {tab === "deals" && (
        <IncomingDeals empty="No offers or applications yet." />
      )}
      {tab === "reports" && <ReportsTab />}
      {tab === "activity" && <ActivityTab />}
      {tab === "system" && <SystemTab />}
      <p className="text-xs text-muted">
        Enquiries listed here are the ones sent by people with an account. Every
        enquiry still arrives in the team inbox through Autoappy.
      </p>
    </div>
  );
}

function Table({
  head,
  children,
}: {
  head: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="card overflow-x-auto p-4">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} className="pb-2 pr-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
