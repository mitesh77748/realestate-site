/*
 * All emails and WhatsApp messages are sent by the Autoappy workflow at LEAD_WEBHOOK_URL. The
 * website only posts JSON to it; "kind" tells the workflow what to send:
 *   lead  – email to the team, confirmation email and WhatsApp template to the visitor
 *   code  – the 6-digit email code
 *   stop  – one WhatsApp text after someone replied STOP or START
 *   notice – an email to a member (offer answers, new-home alerts…)
 *   saved – a saved-home reminder email to a member
 *   wa    – ONE WhatsApp message (every WhatsApp the site sends goes through this one kind, so the
 *           workflow needs only one WhatsApp step): waTo, waText, waFooter, waButton, waLink
 */

import { waText } from "@/lib/whatsapp";

export const autoappyReady = () => Boolean(process.env.LEAD_WEBHOOK_URL);

export async function postToAutoappy(payload: Record<string, unknown>) {
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return "skipped" as const;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.LEAD_WEBHOOK_SECRET
        ? { "X-Lead-Secret": process.env.LEAD_WEBHOOK_SECRET }
        : {}),
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok)
    throw new Error(
      `Autoappy answered ${res.status}: ${(await res.text()).slice(0, 200)}`,
    );
  return "sent" as const;
}

const STOP_LINE = "Reply STOP to stop WhatsApp updates.";

/**
 * Sends one interactive WhatsApp message (text plus one button that opens a page) through the
 * single "wa" step in Autoappy. Every message ends with the STOP line, except the replies to
 * STOP and START themselves.
 */
export async function sendWhatsApp(m: {
  to: string;
  text: string;
  button: string;
  link: string;
  stopLine?: boolean;
}) {
  return postToAutoappy({
    kind: "wa",
    waTo: m.to,
    waText: waText(m.text).slice(0, 900),
    waFooter: m.stopLine === false ? "" : STOP_LINE,
    waButton: m.button.slice(0, 20),
    waLink: m.link,
  });
}
