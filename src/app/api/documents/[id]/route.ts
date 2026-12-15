import { currentUser } from "@/lib/account-server";
import { mayOpenDoc, readDoc } from "@/lib/deals";

/** Opens a private document: only its owner, our team, or the landlord it was sent to. */
export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/documents/[id]">,
) {
  const { id } = await ctx.params;
  const me = await currentUser();
  if (!me) return new Response("Please log in.", { status: 401 });
  const d = await mayOpenDoc(me, id);
  if (!d) return new Response("Not found", { status: 404 });
  const data = await readDoc(d.file).catch(() => undefined);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": d.type,
      "Content-Disposition": `inline; filename="${d.name.replace(/[^\w.\- ]/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
