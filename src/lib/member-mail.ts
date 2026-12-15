import { autoappyReady, postToAutoappy } from "@/lib/autoappy";
import { renderEmail, type EmailContent } from "@/lib/email";
import { site } from "@/lib/site";

/*
 * Emails to members (offer answers, application updates, new-home alerts). Sent through the same
 * Autoappy workflow as enquiries, as kind "notice": one Gmail step sends whatever subject and HTML
 * it is given to {{workflow.email}}. Saved-home reminders go as kind "saved", which has its own
 * Gmail step in the workflow so it can be changed or paused on its own.
 */

const sentToday = new Map<string, { day: string; n: number }>();

export async function emailMember(
  to: { email: string; name: string },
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
  const c = sentToday.get(to.email);
  const n = c?.day === day ? c.n : 0;
  if (n >= 20) return "limit" as const; // never more than 20 emails a day to one person
  sentToday.set(to.email, { day, n: n + 1 });
  const first = to.name.split(" ")[0] || "there";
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
  return "sent" as const;
}
