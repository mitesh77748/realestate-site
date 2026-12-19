import { createHmac, timingSafeEqual } from "node:crypto";
import { optIn, optOut, readKeyword } from "@/lib/optout";
import { sendWhatsApp } from "@/lib/autoappy";
import { site } from "@/lib/site";

/*
 * Meta calls this address when someone messages your WhatsApp number (set it in the app's
 * WhatsApp > Configuration > Webhook, and subscribe to "messages"). A reply of STOP adds the number
 * to the opt-out list, START removes it.
 */

/** Meta's one-time check that this address is yours: it must echo the challenge. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (
    token &&
    q.get("hub.mode") === "subscribe" &&
    q.get("hub.verify_token") === token
  )
    return new Response(q.get("hub.challenge") ?? "", { status: 200 });
  return new Response("Forbidden", { status: 403 });
}

type Incoming = {
  from?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string; payload?: string };
  interactive?: { button_reply?: { title?: string } };
};

export async function POST(request: Request) {
  // Only Meta knows the app secret, so a valid signature proves the message came from Meta.
  const secret = process.env.WHATSAPP_APP_SECRET;
  const raw = await request.text();
  const sig = request.headers.get("x-hub-signature-256") ?? "";
  const expected =
    "sha256=" +
    createHmac("sha256", secret ?? "")
      .update(raw)
      .digest("hex");
  if (
    !secret ||
    sig.length !== expected.length ||
    !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  )
    return new Response("Bad signature", { status: 401 });

  let body: { entry?: { changes?: { value?: { messages?: Incoming[] } }[] }[] };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("ok");
  }
  const messages =
    body.entry?.flatMap(
      (e) => e.changes?.flatMap((c) => c.value?.messages ?? []) ?? [],
    ) ?? [];
  for (const m of messages) {
    const said =
      m.text?.body ??
      m.button?.text ??
      m.interactive?.button_reply?.title ??
      "";
    const keyword = readKeyword(said);
    if (!m.from || !keyword) continue;
    try {
      if (keyword === "stop") {
        await optOut(m.from, said);
        // They just wrote to us, so one plain reply is allowed; it is the last message they get.
        await sendWhatsApp({
          to: m.from,
          text: `You won't get any more WhatsApp messages from ${site.name}. Reply START if you change your mind.`,
          button: "Open website",
          link: site.url,
          stopLine: false,
        });
      } else {
        await optIn(m.from);
        await sendWhatsApp({
          to: m.from,
          text: `Welcome back. You'll get updates from ${site.name} on WhatsApp again. Reply STOP at any time.`,
          button: "Open website",
          link: site.url,
          stopLine: false,
        });
      }
      console.info(`[whatsapp] ${m.from} replied ${keyword.toUpperCase()}`);
    } catch (e) {
      console.error(
        "[whatsapp] opt-out handling failed:",
        e instanceof Error ? e.message : e,
      );
    }
  }
  // Always answer 200 quickly, or Meta keeps resending the same event.
  return new Response("ok");
}
