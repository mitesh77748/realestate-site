import { NextResponse } from "next/server";
import { currentUser, tooMany } from "@/lib/account-server";
import {
  changeListings,
  cleanListing,
  deletePhoto,
  MAX_PHOTOS,
  newListing,
  savePhoto,
} from "@/lib/listings";
import { change, isTeam } from "@/lib/users";
import { alertForListing } from "@/lib/alerts";
import { log } from "@/lib/events";
import { flagOn } from "@/lib/flags";

/* "My listings": owners create, edit, send for review, close and delete their own listings. */

const ok = (data: object = {}) => NextResponse.json({ ok: true, ...data });
const fail = (error: string, status = 400, field?: string) =>
  NextResponse.json({ ok: false, error, field }, { status });

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/listings/[action]">,
) {
  const { action } = await ctx.params;
  const me = await currentUser();
  if (!me) return fail("Please log in.", 401);
  if (action !== "mine") return fail("Not found", 404);
  const list = await changeListings((all) =>
    all.filter((l) => l.owner === me.id),
  );
  return ok({
    listings: list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  });
}

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/listings/[action]">,
) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host)
    return fail("Bad origin", 403);
  const { action } = await ctx.params;
  const me = await currentUser();
  if (!me) return fail("Please log in.", 401);
  if (!me.verified) return fail("Confirm your email first.", 403);
  const team = isTeam(me);
  if (!team && !(await flagOn("ownerListings")))
    return fail(
      "Posting listings is paused for now. Please call us instead.",
      403,
    );

  if (action === "photo") {
    if (tooMany(`photo:${me.id}`, 60, 60 * 60_000))
      return fail("Too many uploads. Try again later.", 429);
    const form = await request.formData().catch(() => undefined);
    const id = String(form?.get("id") ?? "");
    const file = form?.get("file");
    if (!(file instanceof File)) return fail("Choose a photo.");
    const mine = await changeListings((all) =>
      all.find((l) => l.id === id && l.owner === me.id),
    );
    if (!mine) return fail("Listing not found.", 404);
    if (mine.photos.length >= MAX_PHOTOS)
      return fail(`Up to ${MAX_PHOTOS} photos per listing.`);
    const saved = await savePhoto(file);
    if ("error" in saved) return fail(saved.error!);
    const listing = await changeListings((all) => {
      const l = all.find((x) => x.id === id && x.owner === me.id)!;
      l.photos.push(saved.name);
      l.updatedAt = new Date().toISOString();
      return l;
    });
    return ok({ listing });
  }

  // A room's real 360° photo: the browser sends it already resized (4096×2048) with a small preview.
  if (action === "pano") {
    if (tooMany(`photo:${me.id}`, 60, 60 * 60_000))
      return fail("Too many uploads. Try again later.", 429);
    const form = await request.formData().catch(() => undefined);
    const id = String(form?.get("id") ?? "");
    const room = String(form?.get("room") ?? "").slice(0, 40);
    const file = form?.get("file");
    const preview = form?.get("preview");
    if (!(file instanceof File) || !(preview instanceof File)) return fail("Choose a 360° photo.");
    if (!/^[a-z0-9-]+$/i.test(room)) return fail("Choose the room.");
    const mine = await changeListings((all) => all.find((l) => l.id === id && l.owner === me.id));
    if (!mine) return fail("Listing not found.", 404);
    const [big, small] = [await savePhoto(file), await savePhoto(preview)];
    if ("error" in big || "error" in small) {
      if ("name" in big) await deletePhoto(big.name!);
      if ("name" in small) await deletePhoto(small.name!);
      return fail(("error" in big ? big.error : small.error) ?? "Upload failed.");
    }
    let old: string[] = [];
    const listing = await changeListings((all) => {
      const l = all.find((x) => x.id === id && x.owner === me.id)!;
      const panos = l.panos ?? [];
      const prev = panos.find((p) => p.room === room);
      if (prev) old = [prev.photo, prev.preview];
      l.panos = [
        ...panos.filter((p) => p.room !== room),
        { room, photo: big.name!, preview: small.name!, start: prev?.start ?? 0.5, doors: prev?.doors ?? [] },
      ];
      l.updatedAt = new Date().toISOString();
      return l;
    });
    await Promise.all(old.map(deletePhoto));
    return ok({ listing });
  }

  const b = ((await request.json().catch(() => ({}))) ?? {}) as Record<
    string,
    unknown
  >;
  const id = typeof b.id === "string" ? b.id : "";

  switch (action) {
    case "save": {
      if (tooMany(`save:${me.id}`, 60, 60 * 60_000))
        return fail("Too many changes. Try again later.", 429);
      const c = cleanListing(b);
      if (!c.ok) return fail(c.error, 400, c.field);
      const count = await changeListings(
        (all) =>
          all.filter((l) => l.owner === me.id && l.status !== "closed").length,
      );
      if (!id && count >= (team ? 500 : 10))
        return fail(
          "You can have up to 10 open listings. Close one to add another.",
        );
      // Team members add new projects and the company's own listings, with builder and RERA details.
      const project = team
        ? {
            source: "team" as const,
            builder:
              String(b.builder ?? "")
                .trim()
                .slice(0, 80) || undefined,
            rera:
              String(b.rera ?? "")
                .trim()
                .slice(0, 40) || undefined,
            launch: b.launch === true || b.launch === "true",
          }
        : { source: "owner" as const };
      const listing = await changeListings((all) => {
        if (!id) {
          const l = newListing(
            { id: me.id, name: team ? "Aurelia Estates" : me.name },
            c,
          );
          Object.assign(l, project);
          all.push(l);
          return l;
        }
        const l = all.find((x) => x.id === id && x.owner === me.id);
        if (!l) return undefined;
        Object.assign(l, c.fields, project, {
          updatedAt: new Date().toISOString(),
        });
        // Owners' edits to a live listing go back to the team before they show.
        if (!team && (l.status === "live" || l.status === "rejected"))
          l.status = "pending";
        return l;
      });
      if (!listing) return fail("Listing not found.", 404);
      if (me.role === "member")
        await change(
          (db) => void (db.users.find((u) => u.id === me.id)!.role = "owner"),
        );
      return ok({ listing });
    }

    case "submit":
    case "close":
    case "reopen": {
      const r = await changeListings((all) => {
        const l = all.find((x) => x.id === id && x.owner === me.id);
        if (!l) return "missing";
        if (action === "submit" && l.photos.length === 0) return "photos";
        // Team listings go live straight away; owners' listings wait for review.
        l.status = action === "close" ? "closed" : team ? "live" : "pending";
        l.updatedAt = new Date().toISOString();
        return l;
      });
      if (r === "missing") return fail("Listing not found.", 404);
      if (r === "photos")
        return fail("Add at least one photo before sending it for review.");
      let alerted = 0;
      if (r.status === "live") {
        await log(me.name, `published “${r.title}”`);
        alerted = await alertForListing(r).catch(() => 0);
      } else if (action === "submit")
        await log(me.name, `sent “${r.title}” for review`);
      return ok({ listing: r, alerted });
    }

    case "remove-photo": {
      const name = typeof b.photo === "string" ? b.photo : "";
      const listing = await changeListings((all) => {
        const l = all.find((x) => x.id === id && x.owner === me.id);
        if (l) l.photos = l.photos.filter((p) => p !== name);
        return l;
      });
      if (!listing) return fail("Listing not found.", 404);
      await deletePhoto(name);
      return ok({ listing });
    }

    case "pano-doors": {
      const room = typeof b.room === "string" ? b.room : "";
      const frac = (v: unknown) => (typeof v === "number" && v >= 0 && v <= 1 ? v : undefined);
      const doors = (Array.isArray(b.doors) ? b.doors : [])
        .slice(0, 12)
        .map((d: { to?: unknown; u?: unknown; v?: unknown }) => ({
          to: typeof d?.to === "string" ? d.to.slice(0, 40) : "",
          u: frac(d?.u),
          v: frac(d?.v),
        }))
        .filter((d): d is { to: string; u: number; v: number } => Boolean(d.to) && d.u !== undefined && d.v !== undefined);
      const start = frac(b.start);
      const listing = await changeListings((all) => {
        const l = all.find((x) => x.id === id && x.owner === me.id);
        const p = l?.panos?.find((x) => x.room === room);
        if (!l || !p) return undefined;
        p.doors = doors;
        if (start !== undefined) p.start = start;
        l.updatedAt = new Date().toISOString();
        return l;
      });
      if (!listing) return fail("Photo not found.", 404);
      return ok({ listing });
    }

    case "remove-pano": {
      const room = typeof b.room === "string" ? b.room : "";
      let gone: string[] = [];
      const listing = await changeListings((all) => {
        const l = all.find((x) => x.id === id && x.owner === me.id);
        const p = l?.panos?.find((x) => x.room === room);
        if (l && p) {
          gone = [p.photo, p.preview];
          l.panos = l.panos!.filter((x) => x !== p);
        }
        return l;
      });
      if (!listing) return fail("Listing not found.", 404);
      await Promise.all(gone.map(deletePhoto));
      return ok({ listing });
    }

    case "delete": {
      const gone = await changeListings((all) => {
        const i = all.findIndex((x) => x.id === id && x.owner === me.id);
        return i < 0 ? undefined : all.splice(i, 1)[0];
      });
      if (!gone) return fail("Listing not found.", 404);
      await Promise.all(
        [...gone.photos, ...(gone.panos ?? []).flatMap((p) => [p.photo, p.preview])].map(deletePhoto),
      );
      return ok();
    }
  }
  return fail("Not found", 404);
}
