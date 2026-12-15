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
import { change } from "@/lib/users";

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
      if (!id && count >= 10)
        return fail(
          "You can have up to 10 open listings. Close one to add another.",
        );
      const listing = await changeListings((all) => {
        if (!id) {
          const l = newListing({ id: me.id, name: me.name }, c);
          all.push(l);
          return l;
        }
        const l = all.find((x) => x.id === id && x.owner === me.id);
        if (!l) return undefined;
        Object.assign(l, c.fields, { updatedAt: new Date().toISOString() });
        // Edits to a live listing go back to the team before they show.
        if (l.status === "live" || l.status === "rejected")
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
        l.status = action === "close" ? "closed" : "pending";
        l.updatedAt = new Date().toISOString();
        return l;
      });
      if (r === "missing") return fail("Listing not found.", 404);
      if (r === "photos")
        return fail("Add at least one photo before sending it for review.");
      return ok({ listing: r });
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

    case "delete": {
      const gone = await changeListings((all) => {
        const i = all.findIndex((x) => x.id === id && x.owner === me.id);
        return i < 0 ? undefined : all.splice(i, 1)[0];
      });
      if (!gone) return fail("Listing not found.", 404);
      await Promise.all(gone.photos.map(deletePhoto));
      return ok();
    }
  }
  return fail("Not found", 404);
}
