import { getArea } from "@/data/areas";
import { searches as searchLog } from "@/lib/deals";
import { log, notify } from "@/lib/events";
import { formatCompactMoney, typeLabels } from "@/lib/format";
import { allListings } from "@/lib/listings";
import { photoUrl, placeLine, type OwnerListing } from "@/lib/listing-types";
import { emailMember } from "@/lib/member-mail";
import { parseFilters, searchProperties } from "@/lib/search";
import { site } from "@/lib/site";
import { jsonList } from "@/lib/store";
import type { Property } from "@/lib/types";
import { allUsers } from "@/lib/users";

/*
 * New-home alerts: when a listing goes live, every member who searched for something like it in
 * the last 30 days (or has a matching saved search) gets an in-site notice and an email. Each
 * person hears about each home once, and only if they left "Email me when new homes match" on.
 */

const sent = jsonList<{ key: string; at: string }>("alerts-sent", 50000);

/** A website listing shaped like the site's own listings, so the normal search filters apply. */
export function asProperty(l: OwnerListing): Property {
  return {
    slug: `o-${l.id}`,
    title: l.title,
    purpose: l.purpose,
    type: l.type,
    status: l.possession === "Ready to move" ? "ready" : "off-plan",
    price: l.price,
    area: l.area,
    address: l.address,
    lat: 0,
    lng: 0,
    beds: l.beds,
    baths: l.baths,
    sqft: l.sqft,
    images: l.photos.map(photoUrl),
    summary: l.description.slice(0, 160),
    description: [l.description],
    features: [],
    amenities: [],
    agent: "",
    listedOn: l.updatedAt.slice(0, 10),
    builder: l.builder,
    rera: l.rera,
    possession: l.possession,
  };
}

/** True when a search has at least one real filter (an empty search would match every home). */
const narrow = (f: ReturnType<typeof parseFilters>) =>
  Boolean(
    f.purpose ||
    f.city ||
    f.type ||
    f.category ||
    f.q ||
    f.minPrice ||
    f.maxPrice ||
    f.beds ||
    f.status,
  );

export async function alertForListing(l: OwnerListing) {
  if (l.status !== "live") return 0;
  const p = asProperty(l);
  const since = Date.now() - 30 * 86_400_000;
  const [users, history, done] = await Promise.all([
    allUsers(),
    searchLog.read(),
    sent.read(),
  ]);
  const already = new Set(done.map((d) => d.key));
  const area = getArea(l.area);
  let count = 0;

  for (const u of users) {
    if (u.id === l.owner || !u.verified || already.has(`${l.id}:${u.id}`))
      continue;
    const queries = [
      ...u.searches.map((s) => s.query),
      ...history
        .filter((h) => h.uid === u.id && Date.parse(h.at) > since)
        .map((h) => h.query),
    ];
    const hit = queries.find((q) => {
      const f = parseFilters(Object.fromEntries(new URLSearchParams(q)));
      return narrow(f) && searchProperties(f, [p]).length > 0;
    });
    if (!hit) continue;
    count++;
    await sent.change(
      (x) =>
        void x.unshift({
          key: `${l.id}:${u.id}`,
          at: new Date().toISOString(),
        }),
    );
    await notify(
      u.id,
      `New home for your search: ${l.title}, ${formatCompactMoney(l.price)}${l.purpose === "rent" ? "/month" : ""}.`,
      `/owners/${l.id}`,
    );
    if (u.alerts || u.whatsapp)
      await emailMember({ ...u, email: u.alerts ? u.email : "" }, {
        subject: `New ${l.launch ? "project" : "home"} for your search: ${l.title}`,
        eyebrow: l.launch ? "New project launch" : "New home for you",
        heading: l.title,
        intro: `a new ${l.launch ? "project" : "home"} just went live that matches what you searched for on ${site.name}.`,
        home: {
          photo: l.photos[0]
            ? new URL(photoUrl(l.photos[0]), site.url).toString()
            : "",
          title: l.title,
          price: `${formatCompactMoney(l.price)}${l.purpose === "rent" ? " /month" : ""}`,
          address: placeLine(l.address, area?.name),
          facts: [
            l.beds ? `${l.beds} BHK` : "",
            `${l.sqft.toLocaleString("en-IN")} sq ft`,
            typeLabels[l.type],
            l.possession,
          ]
            .filter(Boolean)
            .join(" · "),
        },
        rows: l.builder
          ? [
              ["Builder", l.builder],
              ...(l.rera ? ([["RERA", l.rera]] as [string, string][]) : []),
            ]
          : [],
        button: { label: "See the home", path: `/owners/${l.id}` },
      }).catch((e) =>
        console.error(
          "[alerts] email failed:",
          e instanceof Error ? e.message : e,
        ),
      );
  }
  if (count)
    await log(
      "Automation",
      `told ${count} member${count === 1 ? "" : "s"} about “${l.title}”`,
    );
  return count;
}

/** Daily sweep: alerts for every live listing from the last 30 days that people haven't heard about yet. */
export async function alertSweep() {
  const cut = Date.now() - 30 * 86_400_000;
  let total = 0;
  for (const l of await allListings())
    if (l.status === "live" && Date.parse(l.updatedAt) > cut)
      total += await alertForListing(l);
  return total;
}
