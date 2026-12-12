import { createTransport } from "nodemailer";
import { getAgent } from "@/data/agents";
import { getProperty } from "@/data/properties";
import { getArea, cityOf } from "@/data/areas";
import { formatPrice } from "@/lib/format";
import { site } from "@/lib/site";

export type Lead = {
  topic: string;
  property: string;
  advisor: string;
  name: string;
  email: string;
  phone: string;
  viewing: string;
  message: string;
  address: string;
  receivedAt: string;
};

const topicLabel: Record<string, string> = {
  viewing: "Site visit request",
  valuation: "Free valuation request",
  contact: "Call-back request",
  enquiry: "Enquiry",
};

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

/** Turns a lead into an email subject, plain text and HTML, with the listing and advisor filled in. */
/**
 * What the webhook (Autoappy) receives: the enquiry plus the home it is about, so the flow can say
 * which home the lead wants. Also the advisor and the sales address set in LEAD_EMAIL_TO.
 */
export function leadPayload(lead: Lead) {
  const p = lead.property ? getProperty(lead.property) : undefined;
  const advisor = getAgent(p?.agent ?? lead.advisor);
  const area = p ? getArea(p.area) : undefined;
  return {
    ...lead,
    homeTitle: p?.title ?? "",
    homePrice: p ? formatPrice(p) : "",
    homeAddress: p?.address ?? lead.address,
    homeCity: p ? (cityOf(p.area)?.name ?? "") : "",
    homeArea: area?.name ?? "",
    homeUrl: p ? `${site.url}/properties/${p.slug}` : "",
    advisorName: advisor?.name ?? "",
    advisorPhone: advisor?.phone ?? "",
    advisorEmail: advisor?.email ?? "",
    salesEmail: process.env.LEAD_EMAIL_TO ?? "",
    subject: describeLead(lead).subject,
    source: site.url,
  };
}

export function describeLead(lead: Lead) {
  const p = lead.property ? getProperty(lead.property) : undefined;
  const advisor = getAgent(p?.agent ?? lead.advisor);
  const label = topicLabel[lead.topic] ?? topicLabel.enquiry;
  const about = p
    ? `${p.title} (${formatPrice(p)})`
    : lead.address || "General";
  const rows: [string, string][] = [
    ["Name", lead.name],
    ["Mobile", lead.phone],
    ["Email", lead.email || "Not given"],
    ...(p
      ? ([
          ["Property", about],
          ["Link", `${site.url}/properties/${p.slug}`],
        ] as [string, string][])
      : []),
    ...(lead.address
      ? ([["Property location", lead.address]] as [string, string][])
      : []),
    ...(lead.viewing
      ? ([["Visit type", lead.viewing]] as [string, string][])
      : []),
    ...(advisor
      ? ([["Advisor", `${advisor.name} (${advisor.phone})`]] as [
          string,
          string,
        ][])
      : []),
    ["Message", lead.message || "-"],
    [
      "Received",
      new Date(lead.receivedAt).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
      }) + " IST",
    ],
  ];
  const subject = `${label}: ${lead.name} – ${about}`.slice(0, 180);
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
  const phoneDigits = lead.phone.replace(/[^\d+]/g, "");
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1c2333">
<h2 style="margin:0 0 12px">${esc(label)}</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#6b7280;vertical-align:top">${esc(k)}</td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("")}</table>
<p style="margin-top:16px"><a href="tel:${esc(phoneDigits)}">Call ${esc(lead.name)}</a> · <a href="https://wa.me/${esc(phoneDigits.replace(/^\+/, "").replace(/^(?=[6-9]\d{9}$)/, "91"))}">WhatsApp</a></p>
</div>`;
  return { subject, text, html, advisorEmail: advisor?.email };
}

const recipients = (value: string | undefined) =>
  value
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean) ?? [];

const advisorCc = (advisorEmail: string | undefined, to: string[]) =>
  process.env.LEAD_CC_ADVISOR === "true" &&
  advisorEmail &&
  !to.includes(advisorEmail)
    ? [advisorEmail]
    : undefined;

/**
 * Email from your own Gmail or Google Workspace account with nodemailer. Needs GMAIL_USER and
 * GMAIL_APP_PASSWORD (a Google "app password", not the normal one). The sender is always that
 * account, so Google signs the mail for your domain, which keeps it out of spam.
 */
async function sendGmail(lead: Lead) {
  const user = process.env.GMAIL_USER;
  // Google shows app passwords in groups of four with spaces.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) return "skipped" as const;
  const list = recipients(process.env.LEAD_EMAIL_TO);
  const to = list.length ? list : [user];
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT) || 465;
  const local = host === "127.0.0.1" || host === "localhost";
  const transport = createTransport({
    host,
    port,
    secure: port === 465,
    // Never send the password over an unencrypted connection (except to this computer, for tests).
    requireTLS: !local,
    auth: { user, pass },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 10_000,
  });
  const { subject, text, html, advisorEmail } = describeLead(lead);
  await transport.sendMail({
    from: { name: `${site.name} Leads`, address: user },
    to,
    cc: advisorCc(advisorEmail, to),
    replyTo: lead.email ? { name: lead.name, address: lead.email } : undefined,
    subject,
    text,
    html,
  });
  return "sent" as const;
}

/** Email through Resend's HTTP API (https://resend.com). Needs RESEND_API_KEY, LEAD_EMAIL_TO and LEAD_EMAIL_FROM. */
async function sendEmail(lead: Lead) {
  const key = process.env.RESEND_API_KEY;
  const to = recipients(process.env.LEAD_EMAIL_TO);
  if (!key || !to.length) return "skipped" as const;
  const { subject, text, html, advisorEmail } = describeLead(lead);
  const cc = advisorCc(advisorEmail, to);
  const res = await fetch(
    process.env.EMAIL_API_URL || "https://api.resend.com/emails",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from:
          process.env.LEAD_EMAIL_FROM || `${site.name} <onboarding@resend.dev>`,
        to,
        cc,
        reply_to: lead.email || undefined,
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!res.ok)
    throw new Error(
      `email service answered ${res.status}: ${(await res.text()).slice(0, 200)}`,
    );
  return "sent" as const;
}

/** Posts the lead as JSON to any CRM, Zapier/Make hook or Google Apps Script. Needs LEAD_WEBHOOK_URL. */
async function sendWebhook(lead: Lead) {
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
    body: JSON.stringify(leadPayload(lead)),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`webhook answered ${res.status}`);
  return "sent" as const;
}

/**
 * Delivers a lead to every channel that is set up. Succeeds when at least one channel took it,
 * or when none is set up yet (then it is only logged, so the site still works before launch).
 */
export async function deliverLead(lead: Lead): Promise<boolean> {
  const results = await Promise.allSettled([
    // One email per enquiry: Gmail when it is set up, otherwise Resend.
    process.env.GMAIL_APP_PASSWORD ? sendGmail(lead) : sendEmail(lead),
    sendWebhook(lead),
  ]);
  const sent = results.filter(
    (r) => r.status === "fulfilled" && r.value === "sent",
  ).length;
  const failed = results.filter(
    (r): r is PromiseRejectedResult => r.status === "rejected",
  );
  for (const f of failed)
    console.error(
      "[lead] delivery failed:",
      f.reason instanceof Error ? f.reason.message : f.reason,
    );
  if (!sent && !failed.length) {
    console.warn(
      "[lead] no email or webhook set up – lead only logged:",
      lead.topic,
      lead.property || lead.address || "-",
    );
    return true;
  }
  return sent > 0;
}
