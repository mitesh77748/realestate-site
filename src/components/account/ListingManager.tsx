"use client";

/* eslint-disable @next/next/no-img-element -- owner photos come from our own upload route */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Eye,
  ImagePlus,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { areas, cities } from "@/data/areas";
import { useAccount } from "@/lib/account-client";
import { RoomPanos } from "./RoomPanos";
import { writeListing } from "@/lib/describe";
import { formatCompactMoney, typeLabels } from "@/lib/format";
import {
  FACING,
  FURNISHING,
  MAX_PHOTOS,
  POSSESSION,
  photoUrl,
  statusText,
  type OwnerListing,
} from "@/lib/listing-types";

type Answer = {
  ok: boolean;
  error?: string;
  field?: string;
  listing?: OwnerListing;
  listings?: OwnerListing[];
};
const post = (action: string, body: object) =>
  fetch(`/api/listings/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => r.json() as Promise<Answer>);

const pill: Record<OwnerListing["status"], string> = {
  draft: "bg-sand text-ink",
  pending: "bg-amber-100 text-amber-900",
  live: "bg-emerald-100 text-emerald-900",
  rejected: "bg-red-100 text-red-800",
  closed: "bg-line text-muted",
};

const blank = {
  purpose: "sale",
  type: "apartment",
  area: "",
  address: "",
  price: "",
  beds: "2",
  baths: "2",
  sqft: "",
  floor: "",
  facing: "",
  furnishing: "Semi-furnished",
  possession: "Ready to move",
  title: "",
  description: "",
  builder: "",
  rera: "",
  launch: "",
};
type Draft = typeof blank;
const toDraft = (l: OwnerListing): Draft =>
  ({
    ...blank,
    ...Object.fromEntries(
      Object.entries(l).map(([k, v]) => [
        k,
        typeof v === "number"
          ? String(v)
          : typeof v === "boolean"
            ? v
              ? "true"
              : ""
            : v,
      ]),
    ),
  }) as Draft;

export function ListingManager() {
  const router = useRouter();
  const { user, loading } = useAccount();
  const [list, setList] = useState<OwnerListing[] | null>(null);
  // "Add new project" on the team dashboard links here with ?new=1 to open the editor straight away.
  const [editing, setEditing] = useState<OwnerListing | "new" | null>(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("new") === "1"
      ? "new"
      : null,
  );
  const [note, setNote] = useState("");

  const refresh = useCallback(
    () =>
      fetch("/api/listings/mine")
        .then((r) => r.json())
        .then((d: Answer) => setList(d.listings ?? [])),
    [],
  );
  useEffect(() => {
    if (!loading && !user) router.replace("/account/login");
    if (user) refresh();
  }, [loading, user, router, refresh]);

  if (!user || !list)
    return <div className="card h-80 animate-pulse bg-cream" />;

  const team = user.role === "admin" || user.role === "staff";

  async function act(action: string, l: OwnerListing) {
    if (
      action === "delete" &&
      !window.confirm(
        `Delete “${l.title}” and its photos? This cannot be undone.`,
      )
    )
      return;
    const d = await post(action, { id: l.id });
    setNote(
      d.ok
        ? ({
            submit: team
              ? "Published. It's on the website now, and members who searched for homes like it are being told."
              : "Sent for review. We usually check listings within one working day.",
            close: "Listing closed.",
            reopen: "Sent for review again.",
            delete: "Listing deleted.",
          }[action] ?? "")
        : (d.error ?? ""),
    );
    refresh();
  }

  if (editing)
    return (
      <ListingEditor
        team={team}
        start={editing === "new" ? null : editing}
        onDone={(msg) => {
          setEditing(null);
          setNote(msg);
          refresh();
        }}
      />
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          {list.length
            ? `${list.length} listing${list.length > 1 ? "s" : ""}`
            : "You haven't posted a property yet."}
        </p>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="btn btn-primary"
        >
          <Plus className="size-4" />
          Post a property
        </button>
      </div>
      {note && (
        <p role="status" className="rounded-xl bg-cream px-4 py-3 text-sm">
          {note}
        </p>
      )}
      <ul className="grid gap-4">
        {list.map((l) => (
          <li key={l.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
            <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-sand sm:w-48">
              {l.photos[0] ? (
                <img
                  src={photoUrl(l.photos[0])}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <div className="grid size-full place-items-center text-xs text-muted">
                  No photo yet
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pill[l.status]}`}
                >
                  {statusText[l.status]}
                </span>
                <span className="text-xs text-muted">
                  Updated{" "}
                  {new Date(l.updatedAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
              <p className="mt-1 font-serif text-xl">{l.title}</p>
              <p className="text-sm text-muted">
                {typeLabels[l.type]} ·{" "}
                {areas.find((a) => a.slug === l.area)?.name} ·{" "}
                {formatCompactMoney(l.price)}
                {l.purpose === "rent" ? " /month" : ""} · {l.photos.length}{" "}
                photo{l.photos.length === 1 ? "" : "s"}
              </p>
              {l.status === "rejected" && l.note && (
                <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
                  Our team: {l.note}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(l)}
                  className="btn btn-outline btn-sm"
                >
                  <Pencil className="size-3.5" />
                  Edit
                </button>
                {(l.status === "draft" || l.status === "rejected") && (
                  <button
                    type="button"
                    onClick={() => act("submit", l)}
                    className="btn btn-primary btn-sm"
                  >
                    <Send className="size-3.5" />
                    {team ? "Publish" : "Send for review"}
                  </button>
                )}
                {l.status === "live" && (
                  <Link
                    href={`/owners/${l.id}`}
                    className="btn btn-outline btn-sm"
                  >
                    <Eye className="size-3.5" />
                    View
                  </Link>
                )}
                {l.status === "live" && (
                  <button
                    type="button"
                    onClick={() => act("close", l)}
                    className="btn btn-outline btn-sm"
                  >
                    Mark sold / let
                  </button>
                )}
                {l.status === "closed" && (
                  <button
                    type="button"
                    onClick={() => act("reopen", l)}
                    className="btn btn-outline btn-sm"
                  >
                    Reopen
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => act("delete", l)}
                  className="btn btn-outline btn-sm text-red-600"
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function L({
  t,
  children,
  className = "",
}: {
  t: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{t}</span>
      {children}
    </label>
  );
}

function ListingEditor({
  start,
  onDone,
  team,
}: {
  team: boolean;
  start: OwnerListing | null;
  onDone: (msg: string) => void;
}) {
  const [d, setD] = useState<Draft>(start ? toDraft(start) : blank);
  const [saved, setSaved] = useState<OwnerListing | null>(start);
  const [err, setErr] = useState<{ text: string; field?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set =
    (k: keyof Draft) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) =>
      setD({ ...d, [k]: e.target.value });
  const commercial = ["office", "retail", "warehouse", "land"].includes(d.type);

  function writeForMe() {
    if (!d.area)
      return setErr({ text: "Choose the locality first.", field: "area" });
    const w = writeListing({
      ...d,
      purpose: d.purpose as "sale",
      type: d.type as "apartment",
      price: Number(d.price) || 0,
      beds: commercial ? 0 : Number(d.beds),
      baths: Number(d.baths),
      sqft: Number(d.sqft) || 0,
    });
    setD({ ...d, title: d.title || w.title, description: w.description });
    setErr(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await post("save", {
      ...d,
      id: saved?.id,
      beds: commercial ? 0 : d.beds,
    });
    setBusy(false);
    if (!r.ok)
      return setErr({ text: r.error ?? "Could not save.", field: r.field });
    setErr(null);
    setSaved(r.listing!);
    if (r.listing!.photos.length)
      onDone(
        r.listing!.status === "pending"
          ? "Saved. Your changes go to our team for a quick check before they show."
          : "Saved.",
      );
  }

  async function upload(files: FileList | null) {
    if (!files || !saved) return;
    setBusy(true);
    let last = saved;
    for (const file of [...files].slice(0, MAX_PHOTOS - saved.photos.length)) {
      const fd = new FormData();
      fd.set("id", saved.id);
      fd.set("file", file);
      const r = (await fetch("/api/listings/photo", {
        method: "POST",
        body: fd,
      }).then((x) => x.json())) as Answer;
      if (!r.ok) setErr({ text: `${file.name}: ${r.error}` });
      else last = r.listing!;
    }
    setSaved(last);
    setBusy(false);
  }

  async function removePhoto(photo: string) {
    const r = await post("remove-photo", { id: saved!.id, photo });
    if (r.ok) setSaved(r.listing!);
  }

  const err1 = (f: string) =>
    err?.field === f ? (
      <p className="mt-1 text-xs text-red-600">{err.text}</p>
    ) : null;
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl">
          {start ? "Edit listing" : "Post a property"}
        </h2>
        <button
          type="button"
          onClick={() => onDone("")}
          className="grid size-9 place-items-center rounded-full hover:bg-cream"
          aria-label="Close"
        >
          <X className="size-5" />
        </button>
      </div>
      <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
        <L t="I want to">
          <select value={d.purpose} onChange={set("purpose")} className="field">
            <option value="sale">Sell</option>
            <option value="rent">Rent it out</option>
          </select>
        </L>
        <L t="Property type">
          <select value={d.type} onChange={set("type")} className="field">
            {Object.entries(typeLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </L>
        <L t="Locality">
          <select
            value={d.area}
            onChange={set("area")}
            className="field"
            required
          >
            <option value="">Choose…</option>
            {cities.map((c) => (
              <optgroup key={c.slug} label={c.name}>
                {areas
                  .filter((a) => a.city === c.slug)
                  .map((a) => (
                    <option key={a.slug} value={a.slug}>
                      {a.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          {err1("area")}
        </L>
        <L t="Building / street (optional)">
          <input
            value={d.address}
            onChange={set("address")}
            className="field"
            placeholder="e.g. Hiranandani Gardens, Powai"
          />
        </L>
        <L t={d.purpose === "rent" ? "Monthly rent (₹)" : "Price (₹)"}>
          <input
            value={d.price}
            onChange={set("price")}
            inputMode="numeric"
            className="field"
            placeholder={d.purpose === "rent" ? "45000" : "12500000"}
            required
          />
          {d.price && Number(d.price.replace(/\D/g, "")) > 0 && (
            <span className="mt-1 block text-xs text-muted">
              {formatCompactMoney(Number(d.price.replace(/\D/g, "")))}
            </span>
          )}
          {err1("price")}
        </L>
        <L t="Carpet area (sq ft)">
          <input
            value={d.sqft}
            onChange={set("sqft")}
            inputMode="numeric"
            className="field"
            required
          />
          {err1("sqft")}
        </L>
        {!commercial && (
          <L t="Bedrooms (BHK)">
            <select value={d.beds} onChange={set("beds")} className="field">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </L>
        )}
        <L t="Bathrooms">
          <select value={d.baths} onChange={set("baths")} className="field">
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </L>
        <L t="Floor (optional)">
          <input
            value={d.floor}
            onChange={set("floor")}
            className="field"
            placeholder="e.g. 12 of 20"
          />
        </L>
        <L t="Facing">
          <select value={d.facing} onChange={set("facing")} className="field">
            <option value="">Not sure</option>
            {FACING.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </L>
        <L t="Furnishing">
          <select
            value={d.furnishing}
            onChange={set("furnishing")}
            className="field"
          >
            {FURNISHING.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </L>
        <L t="Possession">
          <select
            value={d.possession}
            onChange={set("possession")}
            className="field"
          >
            {POSSESSION.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </L>
        {team && (
          <>
            <L t="Builder / developer (new projects)">
              <input
                value={d.builder}
                onChange={set("builder")}
                className="field"
                placeholder="e.g. Godrej Properties"
              />
            </L>
            <L t="RERA registration number">
              <input
                value={d.rera}
                onChange={set("rera")}
                className="field"
                placeholder="e.g. P52100012345"
              />
            </L>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                className="accent-gold"
                checked={d.launch === "true"}
                onChange={(e) =>
                  setD({ ...d, launch: e.target.checked ? "true" : "" })
                }
              />
              This is a new project launch (shows under New Projects and tells
              matching buyers)
            </label>
          </>
        )}
        <L t="Listing title" className="sm:col-span-2">
          <input
            value={d.title}
            onChange={set("title")}
            className="field"
            maxLength={90}
            placeholder="e.g. Sunny 2 BHK near Powai Lake"
          />
          {err1("title")}
        </L>
        <div className="sm:col-span-2">
          <div className="flex items-end justify-between gap-2">
            <span className="label">Description</span>
            <button
              type="button"
              onClick={writeForMe}
              className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-gold hover:underline"
            >
              <Sparkles className="size-4" />
              Write it for me
            </button>
          </div>
          <textarea
            value={d.description}
            onChange={set("description")}
            rows={5}
            maxLength={3000}
            className="field"
            placeholder="What makes the home good to live in: light, views, society amenities, nearby schools and metro…"
          />
          {err1("description")}
        </div>
        {err && !err.field && (
          <p className="text-sm text-red-600 sm:col-span-2">{err.text}</p>
        )}
        <div className="flex gap-2 sm:col-span-2">
          <button disabled={busy} className="btn btn-primary">
            {busy ? "Saving…" : saved ? "Save changes" : "Save and add photos"}
          </button>
          <button
            type="button"
            onClick={() => onDone(saved ? "Saved as a draft." : "")}
            className="btn btn-outline"
          >
            {saved ? "Done" : "Cancel"}
          </button>
        </div>
      </form>

      {saved && (
        <div className="mt-8 border-t border-line pt-6">
          <h3 className="font-semibold">
            Photos{" "}
            <span className="font-normal text-muted">
              ({saved.photos.length} of {MAX_PHOTOS}, JPG / PNG / WebP up to 6
              MB)
            </span>
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {saved.photos.map((p, i) => (
              <div
                key={p}
                className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sand"
              >
                <img
                  src={photoUrl(p)}
                  alt={`Photo ${i + 1}`}
                  className="size-full object-cover"
                />
                {i === 0 && (
                  <span className="absolute bottom-2 left-2 rounded bg-ink/80 px-2 py-0.5 text-[11px] text-white">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(p)}
                  className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-white/90 shadow"
                  aria-label={`Remove photo ${i + 1}`}
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
            {saved.photos.length < MAX_PHOTOS && (
              <label className="grid aspect-[4/3] cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-sm text-muted hover:border-gold">
                <span className="flex flex-col items-center gap-1">
                  <ImagePlus className="size-6" />
                  {busy ? "Uploading…" : "Add photos"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(e) => upload(e.target.files)}
                />
              </label>
            )}
          </div>
          <p className="mt-3 text-xs text-muted">
            Use your own photos. Daylight shots of the living room, kitchen,
            bedrooms and the view work best.
          </p>
        </div>
      )}
      {saved && <RoomPanos listing={saved} onChange={setSaved} />}
    </div>
  );
}
