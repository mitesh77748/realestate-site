/*
 * All emails and WhatsApp messages are sent by the Autoappy workflow at LEAD_WEBHOOK_URL. The
 * website only posts JSON to it; "kind" tells the workflow what to send:
 *   lead  – email to the team, confirmation email and WhatsApp template to the visitor
 *   code  – the 6-digit email code
 *   stop  – one WhatsApp text after someone replied STOP or START
 *   notice – an email to a member (offer answers, new-home alerts…)
 *   saved – a saved-home reminder email to a member
 */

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
