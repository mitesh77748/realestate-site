"use client";

/* eslint-disable @next/next/no-img-element -- 360° photos come from our own upload route */
import { useMemo, useState } from "react";
import { Check, DoorOpen, Eye, Rotate3d, Trash2, Upload, X } from "lucide-react";
import { photoUrl, type ListingPano, type OwnerListing } from "@/lib/listing-types";
import { planFor } from "@/lib/plan-generator";

type Answer = { ok: boolean; error?: string; listing?: OwnerListing };

/** Shrinks a 360° photo in the browser to 4096×2048 (and a 480×240 preview) before it is sent. */
async function prepare(file: File) {
  const img = await createImageBitmap(file);
  const ratio = img.width / img.height;
  if (Math.abs(ratio - 2) > 0.04)
    throw new Error(
      `This photo is ${img.width}×${img.height}. A 360° photo is exactly twice as wide as it is tall (e.g. 5760×2880). Export it from your 360° camera app as a "360° photo" or "equirectangular" JPG.`,
    );
  if (img.width < 2000) throw new Error("This 360° photo is too small. Use at least 2000 pixels wide.");
  const draw = (w: number, q: number) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = w / 2;
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Could not read the photo."))), "image/jpeg", q));
  };
  const w = Math.min(4096, img.width);
  let big = await draw(w, 0.86);
  if (big.size > 5.5 * 1024 * 1024) big = await draw(w, 0.72);
  const small = await draw(480, 0.8);
  img.close();
  return { big, small };
}

/**
 * Real 360° photos of the home, one per room of its floor plan. Visitors see them in the 360° view
 * with arrows on the doors the uploader marks; rooms without one show a similar real room instead.
 */
export function RoomPanos({ listing, onChange }: { listing: OwnerListing; onChange: (l: OwnerListing) => void }) {
  const plan = useMemo(
    () =>
      planFor({
        type: listing.type,
        beds: listing.beds,
        baths: listing.baths,
        sqft: listing.sqft,
        text: `${listing.title} · ${listing.description}`,
      }),
    [listing.type, listing.beds, listing.baths, listing.sqft, listing.title, listing.description],
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  if (!plan) return null;
  const rooms = plan.rooms.filter((r) => r.w * r.d >= 1.5);
  const panos = listing.panos ?? [];
  const byRoom = new Map(panos.map((p) => [p.room, p]));

  async function upload(room: string, file?: File) {
    if (!file) return;
    setErr(null);
    setBusy(room);
    try {
      const { big, small } = await prepare(file);
      const fd = new FormData();
      fd.set("id", listing.id);
      fd.set("room", room);
      fd.set("file", new File([big], "pano.jpg", { type: "image/jpeg" }));
      fd.set("preview", new File([small], "preview.jpg", { type: "image/jpeg" }));
      const r = (await fetch("/api/listings/pano", { method: "POST", body: fd }).then((x) => x.json())) as Answer;
      if (!r.ok) throw new Error(r.error ?? "Upload failed.");
      onChange(r.listing!);
      setEditing(room);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(room: string) {
    const r = (await fetch("/api/listings/remove-pano", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: listing.id, room }),
    }).then((x) => x.json())) as Answer;
    if (r.ok) onChange(r.listing!);
    if (editing === room) setEditing(null);
  }

  const edit = editing ? byRoom.get(editing) : undefined;

  return (
    <div className="mt-8 border-t border-line pt-6">
      <h3 className="flex items-center gap-2 font-semibold">
        <Rotate3d className="size-5 text-gold" /> 360° photos of each room{" "}
        <span className="font-normal text-muted">
          ({panos.length} of {rooms.length} rooms)
        </span>
      </h3>
      <p className="mt-1 text-sm text-muted">
        Shoot each room from its middle with a 360° camera (Insta360, Ricoh Theta…) or a phone 360° app, and
        upload the 360° JPG. Buyers then walk through the real home in the 360° view, Street View style. Rooms
        without a photo show a similar real room, labelled as a sample.
      </p>
      {err && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {rooms.map((r) => {
          const p = byRoom.get(r.id);
          return (
            <li key={r.id} className="flex items-center gap-3 rounded-xl border border-line p-2">
              <div className="h-12 w-24 shrink-0 overflow-hidden rounded-lg bg-sand">
                {p && <img src={photoUrl(p.preview)} alt="" className="size-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {r.name}
                  {plan.levels.length > 1 ? <span className="font-normal text-muted"> · {plan.levels[r.level ?? 0]}</span> : null}
                </p>
                <p className="text-xs text-muted">
                  {p ? `${p.doors.length} door${p.doors.length === 1 ? "" : "s"} marked` : "No 360° photo yet"}
                </p>
              </div>
              {p && (
                <>
                  <button type="button" onClick={() => setEditing(r.id)} className="btn btn-outline px-2.5 py-1.5 text-xs">
                    <DoorOpen className="size-3.5" /> Doors
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(r.id)}
                    className="grid size-8 place-items-center rounded-full hover:bg-cream"
                    aria-label={`Remove the 360° photo of ${r.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </>
              )}
              <label className="btn btn-outline cursor-pointer px-2.5 py-1.5 text-xs">
                <Upload className="size-3.5" /> {busy === r.id ? "Uploading…" : p ? "Replace" : "Add 360°"}
                <input
                  type="file"
                  accept="image/jpeg"
                  className="sr-only"
                  disabled={busy !== null}
                  aria-label={`Upload a 360° photo of ${r.name}`}
                  onChange={(e) => {
                    void upload(r.id, e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </li>
          );
        })}
      </ul>

      {edit && (
        <DoorMarker
          key={edit.photo}
          pano={edit}
          roomName={rooms.find((r) => r.id === edit.room)?.name ?? ""}
          others={rooms.filter((r) => r.id !== edit.room).map((r) => ({ id: r.id, name: r.name }))}
          listingId={listing.id}
          onSaved={(l) => {
            onChange(l);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

/** Click on the flat 360° photo to mark each door (and where to face first). */
function DoorMarker({
  pano,
  roomName,
  others,
  listingId,
  onSaved,
  onClose,
}: {
  pano: ListingPano;
  roomName: string;
  others: { id: string; name: string }[];
  listingId: string;
  onSaved: (l: OwnerListing) => void;
  onClose: () => void;
}) {
  const [doors, setDoors] = useState(pano.doors);
  const [start, setStart] = useState(pano.start);
  const [to, setTo] = useState(others[0]?.id ?? "");
  const [mode, setMode] = useState<"door" | "start">("door");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const nameOf = (id: string) => others.find((o) => o.id === id)?.name ?? id;

  function place(e: React.MouseEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const u = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    const v = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
    if (mode === "start") return setStart(Math.round(u * 1000) / 1000);
    if (!to) return;
    const round = (n: number) => Math.round(n * 1000) / 1000;
    setDoors([...doors.filter((d) => d.to !== to), { to, u: round(u), v: round(v) }]);
    const next = others.find((o) => o.id !== to && !doors.some((d) => d.to === o.id));
    if (next) setTo(next.id);
  }

  async function save() {
    setSaving(true);
    setErr(null);
    const r = (await fetch("/api/listings/pano-doors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: listingId, room: pano.room, start, doors }),
    }).then((x) => x.json())) as Answer;
    setSaving(false);
    if (!r.ok) return setErr(r.error ?? "Could not save.");
    onSaved(r.listing!);
  }

  return (
    <div className="mt-5 rounded-2xl border border-gold/40 bg-cream/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">Mark the doors · {roomName}</p>
          <p className="text-xs text-muted">
            The whole 360° photo is shown flat. Pick where a door leads, then click that door on the photo. Visitors
            click the arrow there to walk into that room.
          </p>
        </div>
        <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-full hover:bg-cream" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <div className="inline-flex rounded-full bg-white p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("door")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 ${mode === "door" ? "bg-ink text-white" : "text-ink/70"}`}
          >
            <DoorOpen className="size-3.5" /> Mark a door
          </button>
          <button
            type="button"
            onClick={() => setMode("start")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 ${mode === "start" ? "bg-ink text-white" : "text-ink/70"}`}
          >
            <Eye className="size-3.5" /> Face here first
          </button>
        </div>
        {mode === "door" && (
          <label className="inline-flex items-center gap-2 text-xs">
            This door leads to
            <select value={to} onChange={(e) => setTo(e.target.value)} className="field py-1.5 text-xs">
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div
        className="relative mt-3 aspect-[2/1] w-full cursor-crosshair overflow-hidden rounded-xl bg-sand"
        onClick={place}
        role="presentation"
      >
        <img src={photoUrl(pano.photo)} alt={`360° photo of ${roomName}, shown flat`} className="size-full object-cover" draggable={false} />
        <span
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-gold"
          style={{ left: `${start * 100}%` }}
          title="Visitors face here first"
        >
          <span className="absolute top-1 left-1 rounded bg-gold px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-ink">
            Faces here first
          </span>
        </span>
        {doors.map((d) => (
          <span
            key={d.to}
            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: `${d.u * 100}%`, top: `${d.v * 100}%` }}
          >
            <span className="grid size-6 place-items-center rounded-full border-2 border-white bg-ink/80 text-white">
              <DoorOpen className="size-3" />
            </span>
            <span className="mt-0.5 rounded bg-ink/80 px-1.5 text-[10px] font-semibold whitespace-nowrap text-white">
              {nameOf(d.to)}
            </span>
          </span>
        ))}
      </div>

      {doors.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {doors.map((d) => (
            <li key={d.to} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs">
              Door to {nameOf(d.to)}
              <button
                type="button"
                onClick={() => setDoors(doors.filter((x) => x.to !== d.to))}
                aria-label={`Remove the door to ${nameOf(d.to)}`}
                className="text-muted hover:text-ink"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={save} disabled={saving} className="btn btn-gold">
          <Check className="size-4" /> {saving ? "Saving…" : "Save doors"}
        </button>
        <button type="button" onClick={onClose} className="btn btn-outline">
          Cancel
        </button>
      </div>
    </div>
  );
}
