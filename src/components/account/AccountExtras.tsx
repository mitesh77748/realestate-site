"use client";

/* eslint-disable @next/next/no-img-element -- profile photos come from our own upload route */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Camera, FileText, Laptop, Trash2, Upload } from "lucide-react";
import {
  dealsApi,
  setUser,
  useAccount,
  type AccountUser,
} from "@/lib/account-client";
import { formatCompactMoney } from "@/lib/format";

type HomeRef = { title: string; href: string; price: number } | undefined;
type Offer = {
  id: string;
  amount: number;
  counter?: number;
  status: string;
  funding: string;
  at: string;
  homeInfo: HomeRef;
};
type App = {
  id: string;
  kind: "rent" | "loan";
  status: string;
  details: Record<string, string | number | boolean>;
  notes: string[];
  at: string;
  homeInfo: HomeRef;
};
type Doc = {
  id: string;
  name: string;
  label: string;
  size: number;
  type: string;
  at: string;
};

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const statusPill: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  countered: "bg-sky-100 text-sky-900",
  "in progress": "bg-sky-100 text-sky-900",
  accepted: "bg-emerald-100 text-emerald-900",
  approved: "bg-emerald-100 text-emerald-900",
  declined: "bg-red-100 text-red-800",
  withdrawn: "bg-line text-muted",
};
export const Pill = ({ s }: { s: string }) => (
  <span
    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusPill[s] ?? "bg-sand"}`}
  >
    {s}
  </span>
);

/** Round photo with a camera button to change it. */
export function ProfilePhoto({ user }: { user: AccountUser }) {
  const [msg, setMsg] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    const fd = new FormData();
    fd.set("file", file);
    const d = await fetch("/api/account/avatar", {
      method: "POST",
      body: fd,
    }).then((r) => r.json());
    if (d.ok) setUser(d.user);
    setMsg(d.ok ? "Photo updated." : d.error);
  }
  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="flex items-center gap-4">
      <label className="group relative grid size-20 cursor-pointer place-items-center overflow-hidden rounded-full bg-ink text-xl font-bold text-white">
        {user.photo ? (
          <img
            src={user.photo}
            alt="Your profile photo"
            className="size-full object-cover"
          />
        ) : (
          initials
        )}
        <span className="absolute inset-0 grid place-items-center bg-ink/50 opacity-0 transition-opacity group-hover:opacity-100">
          <Camera className="size-6" />
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => upload(e.target.files?.[0])}
          aria-label="Change profile photo"
        />
      </label>
      <div className="text-sm">
        <p className="font-semibold">Profile photo</p>
        <p className="text-muted">
          JPG, PNG or WebP, up to 3 MB. Shown to owners when you make an offer.
        </p>
        {msg && <p className="mt-1 text-xs">{msg}</p>}
      </div>
    </div>
  );
}

/** The buyer's own offers and applications, with withdraw / accept-counter buttons. */
export function MyDeals() {
  const [data, setData] = useState<{
    offers: Offer[];
    applications: App[];
  } | null>(null);
  const [note, setNote] = useState("");
  const load = useCallback(
    () =>
      fetch("/api/deals/mine")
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
  if (!data.offers.length && !data.applications.length)
    return (
      <p className="text-sm text-muted">
        No offers or applications yet. Make an offer on a home for sale, apply
        for a rental, or apply for a{" "}
        <Link href="/home-loan#apply" className="underline">
          home loan
        </Link>
        .
      </p>
    );
  return (
    <div className="space-y-3">
      {note && (
        <p role="status" className="rounded-lg bg-cream px-3 py-2 text-sm">
          {note}
        </p>
      )}
      <ul className="divide-y divide-line text-sm">
        {data.offers.map((o) => (
          <li key={o.id} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Offer of <b>{formatCompactMoney(o.amount)}</b> on{" "}
                {o.homeInfo ? (
                  <Link href={o.homeInfo.href} className="underline">
                    {o.homeInfo.title}
                  </Link>
                ) : (
                  "a removed home"
                )}
              </span>
              <Pill s={o.status} />
            </div>
            <p className="text-xs text-muted">
              {day(o.at)} · {o.funding}
              {o.homeInfo
                ? ` · asking ${formatCompactMoney(o.homeInfo.price)}`
                : ""}
            </p>
            {o.status === "countered" && o.counter && (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-sky-50 p-3">
                <span>
                  The seller asks for <b>{formatCompactMoney(o.counter)}</b>.
                </span>
                <button
                  type="button"
                  onClick={() =>
                    act(
                      "offer-act",
                      { id: o.id, act: "take" },
                      "You accepted the counter-offer. Your advisor will call you.",
                    )
                  }
                  className="btn btn-primary btn-sm"
                >
                  Accept {formatCompactMoney(o.counter)}
                </button>
              </div>
            )}
            {["pending", "countered"].includes(o.status) && (
              <button
                type="button"
                onClick={() =>
                  act(
                    "offer-act",
                    { id: o.id, act: "withdraw" },
                    "Offer withdrawn.",
                  )
                }
                className="mt-2 text-xs font-semibold underline"
              >
                Withdraw offer
              </button>
            )}
          </li>
        ))}
        {data.applications.map((a) => (
          <li key={a.id} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {a.kind === "rent" ? (
                  <>
                    Rental application for{" "}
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
                    Home-loan application for{" "}
                    <b>
                      {formatCompactMoney(Number(a.details["Loan amount"]))}
                    </b>
                  </>
                )}
              </span>
              <Pill s={a.status} />
            </div>
            <p className="text-xs text-muted">
              {day(a.at)}
              {a.kind === "loan"
                ? ` · ${a.details["Tenure (years)"]} years · EMI about ${formatCompactMoney(Number(a.details["EMI at 8.5%"]))}`
                : ` · move-in ${a.details["Move-in"]}`}
            </p>
            {["pending", "in progress"].includes(a.status) && (
              <button
                type="button"
                onClick={() =>
                  act(
                    "app-act",
                    { id: a.id, act: "withdraw" },
                    "Application withdrawn.",
                  )
                }
                className="mt-2 text-xs font-semibold underline"
              >
                Withdraw
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Private documents (salary slips, ID, bank statements) to attach to applications. */
export function MyDocuments() {
  const { flags } = useAccount();
  const [list, setList] = useState<Doc[] | null>(null);
  const [label, setLabel] = useState("Salary slip");
  const [msg, setMsg] = useState("");
  const load = useCallback(
    () =>
      fetch("/api/deals/mine")
        .then((r) => r.json())
        .then((d) => d.ok && setList(d.documents)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function upload(file?: File) {
    if (!file) return;
    const fd = new FormData();
    fd.set("file", file);
    fd.set("label", label);
    const d = await fetch("/api/deals/doc-upload", {
      method: "POST",
      body: fd,
    }).then((r) => r.json());
    setMsg(d.ok ? `${file.name} uploaded.` : d.error);
    load();
  }
  async function remove(d: Doc) {
    if (!window.confirm(`Delete ${d.name}? This cannot be undone.`)) return;
    await dealsApi("doc-delete", { id: d.id });
    load();
  }
  if (flags.documents === false)
    return (
      <p className="text-sm text-muted">
        Document uploads are switched off for now.
      </p>
    );
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted">
        Keep salary slips, bank statements or ID here and attach them to rental
        or home-loan applications. Only you, our team, and a landlord you apply
        to can open them.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="field w-auto py-2 text-sm"
          aria-label="Document type"
        >
          {[
            "Salary slip",
            "Bank statement",
            "ID proof",
            "Address proof",
            "Form 16 / ITR",
            "Other",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <label className="btn btn-outline btn-sm cursor-pointer">
          <Upload className="size-3.5" />
          Upload PDF / photo
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="sr-only"
            onChange={(e) => upload(e.target.files?.[0])}
          />
        </label>
      </div>
      {msg && (
        <p role="status" className="text-xs">
          {msg}
        </p>
      )}
      {list && list.length > 0 && (
        <ul className="divide-y divide-line">
          {list.map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between gap-3 py-2"
            >
              <a
                href={`/api/documents/${d.id}`}
                target="_blank"
                rel="noreferrer"
                className="flex min-w-0 items-center gap-2 hover:underline"
              >
                <FileText className="size-4 shrink-0 text-gold" />
                <span className="truncate">
                  {d.label}: {d.name}
                </span>
              </a>
              <span className="flex shrink-0 items-center gap-3 text-xs text-muted">
                {Math.ceil(d.size / 1024)} KB
                <button
                  type="button"
                  onClick={() => remove(d)}
                  aria-label={`Delete ${d.name}`}
                >
                  <Trash2 className="size-4 text-red-600" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Devices where this account is signed in, each with its own sign-out. */
export function Devices() {
  type S = {
    id: string;
    device: string;
    at: string;
    seen: string;
    current: boolean;
  };
  const router = useRouter();
  const [list, setList] = useState<S[] | null>(null);
  const load = useCallback(
    () =>
      fetch("/api/account/sessions")
        .then((r) => r.json())
        .then((d) => d.ok && setList(d.sessions)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);
  async function revoke(s: S) {
    const d = await fetch("/api/account/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: s.id }),
    }).then((r) => r.json());
    if (d.signedOut) {
      setUser(null);
      router.push("/");
    } else load();
  }
  if (!list) return null;
  return (
    <ul className="divide-y divide-line text-sm">
      {list.map((s) => (
        <li
          key={s.id}
          className="flex items-center justify-between gap-3 py-2.5"
        >
          <span className="flex items-center gap-2">
            <Laptop className="size-4 text-gold" />
            <span>
              <span className="font-medium">{s.device}</span>
              {s.current && (
                <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                  This device
                </span>
              )}
              <span className="block text-xs text-muted">
                Signed in {day(s.at)} · last used {day(s.seen)}
              </span>
            </span>
          </span>
          <button
            type="button"
            onClick={() => revoke(s)}
            className="text-xs font-semibold underline"
          >
            Sign out
          </button>
        </li>
      ))}
    </ul>
  );
}
