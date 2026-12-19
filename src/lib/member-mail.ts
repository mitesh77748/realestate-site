import { autoappyReady, postToAutoappy, sendWhatsApp } from "@/lib/autoappy";
import { renderEmail, type EmailContent } from "@/lib/email";
import { site } from "@/lib/site";
import { isOptedOut } from "@/lib/optout";
import { waNumber } from "@/lib/whatsapp";

/*
 * Emails to members (offer answers, application updates, new-home alerts). Sent through the same
 * Autoappy workflow as enquiries, as kind "notice": one Gmail step sends whatever subject and HTML
 * it is given to {{workflow.email}}. Saved-home reminders go as kind "saved", which has its own
 * Gmail step in the workflow so it can be changed or paused on its own.
 *
 * The same message also goes on WhatsApp (most people in India read WhatsApp, not email) when the
 * member said yes to WhatsApp updates, has a valid mobile number and has not replied STOP. It uses
 * the approved Meta template "aurelia_update" (see README): Hi {{1}}, {{2}} Details: {{3}}
 */
const waSentToday = new Map<string, { day: string; n: number }>();

/** WhatsApp is on once the WhatsApp steps in the Autoappy workflow have their account and are Live. */
export const whatsappOn = () => process.env.AUTOAPPY_WHATSAPP === "on";

async function whatsAppFor(to: { phone?: string; whatsapp?: boolean }, day: string) {
  if (!whatsappOn() || !to.whatsapp || !to.phone) return undefined;
  const n = waNumber(to.phone);
  if (!n || (await isOptedOut(n))) return undefined;
  const c = waSentToday.get(n);
  const count = c?.day === day ? c.n : 0;
  if (count >= 5) return undefined; // never more than 5 WhatsApp messages a day to one person
  waSentToday.set(n, { day, n: count + 1 });
  return n;
}

const sentToday = new Map<string, { day: string; n: number }>();

export async function emailMember(
  to: { email: string; name: string; phone?: string; whatsapp?: boolean },
  m: {
    subject: string;
    eyebrow: string;
    heading: string;
    intro: string;
    rows?: [string, string][];
    home?: EmailContent["home"];
    button?: { label: string; path: string };
  },
  kind: "notice" | "saved" = "notice",
) {
  if (!autoappyReady()) return "off" as const;
  const day = new Date().toISOString().slice(0, 10);
  const c = to.email ? sentToday.get(to.email) : undefined;
  const n = c?.day === day ? c.n : 0;
  if (n >= 20) return "limit" as const; // never more than 20 emails a day to one person
  if (to.email) sentToday.set(to.email, { day, n: n + 1 });
  const first = to.name.split(" ")[0] || "there";
  const wa = await whatsAppFor(to, day);
  if (!to.email && !wa) return "off" as const;
  const link = new URL(m.button?.path ?? "/account", site.url).toString();
  await postToAutoappy({
    kind,
    email: to.email,
    noticeSubject: m.subject,
    noticeHtml: renderEmail({
      brand: site.name,
      eyebrow: m.eyebrow,
      heading: m.heading,
      intro: `Hi ${first}, ${m.intro}`,
      home: m.home,
      rows: m.rows ?? [],
      buttons: m.button
        ? [
            {
              label: m.button.label,
              href: new URL(m.button.path, site.url).toString(),
              solid: true,
            },
          ]
        : [],
      footer: `${site.name}. You get this because you have an account with us. Turn off new-home and saved-home emails any time on your account page (${new URL("/account", site.url)}).`,
    }),
  });
  if (wa)
    await sendWhatsApp({
      to: wa,
      text: `Hi ${first}, ${m.heading.replace(/[.!]?$/, ".")} ${m.intro}`.slice(0, 700),
      button: "Open",
      link,
    }).catch((e) =>
      console.error("[member] WhatsApp failed:", e instanceof Error ? e.message : e),
    );
  return "sent" as const;
}
