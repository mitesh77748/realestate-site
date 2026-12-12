import { createTransport } from "nodemailer";
import { getAgent } from "@/data/agents";
import { getProperty } from "@/data/properties";
import { getArea, cityOf } from "@/data/areas";
import { formatPrice } from "@/lib/format";
import { site } from "@/lib/site";
import { renderEmail } from "@/lib/email";
import { sendWhatsApp, whatsAppReady } from "@/lib/whatsapp";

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

/** The placeholder address ends in .example; a link that cannot open makes mail look like spam. */
const liveSite = !new URL(site.url).hostname.endsWith(".example");

const topicLabel: Record<string, string> = {
  viewing: "Site visit request",
  valuation: "Free valuation request",
  contact: "Call-back request",
  enquiry: "Enquiry",
};

const digits = (phone: string) => phone.replace(/[^\d+]/g, "");

/** wa.me wants the country code and no "+"; a bare 10-digit number is Indian. */
const whatsapp = (phone: string) =>
  `https://wa.me/${digits(phone)
    .replace(/^\+/, "")
    .replace(/^0?(?=[6-9]\d{9}$)/, "91")}`;

/** The picture and headline facts of a listing, for the email card. */
function homeCardFor(p: NonNullable<ReturnType<typeof getProperty>>) {
  const facts = [
    p.beds ? `${p.beds} BHK` : "",
    p.baths ? `${p.baths} baths` : "",
    p.sqft ? `${p.sqft.toLocaleString("en-IN")} sq ft` : "",
  ]
    .filter(Boolean)
    .join("  ·  ");
  return {
    photo: `${p.images[0]}?auto=format&fit=crop&w=1100&h=600&q=70`,
    title: p.title,
    price: formatPrice(p),
    address: p.address,
    facts,
  };
}

/**
 * A short reference for each enquiry, from the time it arrived (AE-7K2M9). It makes every subject
 * different, so Gmail does not stack separate enquiries into one conversation.
 */
export const leadRef = (lead: Lead) =>
  "AE-" +
  new Date(lead.receivedAt).getTime().toString(36).slice(-5).toUpperCase();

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
          ...(liveSite ? [["Link", `${site.url}/properties/${p.slug}`]] : []),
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
    ["Reference", leadRef(lead)],
    [
      "Received",
      new Date(lead.receivedAt).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
      }) + " IST",
    ],
  ];
  const subject = `${label} ${leadRef(lead)}: ${lead.name} – ${about}`.slice(
    0,
    180,
  );
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
  const html = renderEmail({
    brand: site.name,
    eyebrow: label,
    heading: `${lead.name} wants to hear from you`,
    home: p ? homeCardFor(p) : undefined,
    rows: rows.filter(([k]) => !["Property", "Advisor"].includes(k)),
    person: advisor
      ? { label: "Assigned advisor", name: advisor.name, detail: advisor.phone }
      : undefined,
    buttons: [
      { label: "Call", href: `tel:${digits(lead.phone)}`, solid: true },
      { label: "WhatsApp", href: whatsapp(lead.phone) },
      ...(lead.email
        ? [{ label: "Reply by email", href: `mailto:${lead.email}` }]
        : []),
    ],
    footer: `Sent by the ${site.name} website. Reply to this email to answer the buyer directly.`,
  });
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

type Mail = {
  fromName: string;
  to: string[];
  cc?: string[];
  replyTo?: { name: string; address: string };
  subject: string;
  text: string;
  html: string;
};

/**
 * Sends from your own Gmail or Google Workspace account with nodemailer. Needs GMAIL_USER and
 * GMAIL_APP_PASSWORD (a Google "app password", not the normal one). The sender is always that
 * account, so Google signs the mail, which keeps it out of spam.
 */
async function sendWithGmail(user: string, pass: string, mail: Mail) {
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
  const { fromName, ...rest } = mail;
  const info = await transport.sendMail({
    from: { name: fromName, address: user },
    ...rest,
  });
  console.info("[lead] email accepted by the mail server:", info.response);
}

/** Sends through Resend's HTTP API (https://resend.com). Needs RESEND_API_KEY and LEAD_EMAIL_FROM. */
async function sendWithResend(key: string, mail: Mail) {
  const { fromName, replyTo, ...rest } = mail;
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
          process.env.LEAD_EMAIL_FROM || `${fromName} <onboarding@resend.dev>`,
        reply_to: replyTo?.address,
        ...rest,
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!res.ok)
    throw new Error(
      `email service answered ${res.status}: ${(await res.text()).slice(0, 200)}`,
    );
}

/** The mail service that is set up: Gmail first, otherwise Resend. */
function mailer() {
  const user = process.env.GMAIL_USER;
  // Google shows app passwords in groups of four with spaces.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (user && pass)
    return { user, send: (m: Mail) => sendWithGmail(user, pass, m) };
  const key = process.env.RESEND_API_KEY;
  if (key) return { user: "", send: (m: Mail) => sendWithResend(key, m) };
  return undefined;
}

/** Who on your team receives enquiries: LEAD_EMAIL_TO, or the Gmail account itself. */
function teamAddresses() {
  const list = recipients(process.env.LEAD_EMAIL_TO);
  const user = mailer()?.user;
  return list.length || !user ? list : [user];
}

/** Email to your team about a new enquiry. */
async function sendTeamEmail(lead: Lead) {
  const mail = mailer();
  const to = teamAddresses();
  if (!mail || !to.length) return "skipped" as const;
  const { subject, text, html, advisorEmail } = describeLead(lead);
  await mail.send({
    fromName: `${site.name} Leads`,
    to,
    cc: advisorCc(advisorEmail, to),
    replyTo: lead.email ? { name: lead.name, address: lead.email } : undefined,
    subject,
    text,
    html,
  });
  return "sent" as const;
}

/**
 * The "we got your enquiry" email to the person who filled in the form. Anyone can type any address
 * into a public form, so it never repeats their free text (message or location): only their first
 * name (letters only) and details from your own listings.
 */
export function describeConfirmation(lead: Lead) {
  const p = lead.property ? getProperty(lead.property) : undefined;
  const advisor = getAgent(p?.agent ?? lead.advisor);
  const first =
    lead.name.match(/^\p{L}[\p{L}\p{M}'-]{0,29}(?=\s|$)/u)?.[0] ?? "there";
  const visit = ["Site visit", "Video call", "Call me back"].includes(
    lead.viewing,
  )
    ? lead.viewing
    : "";
  const intro =
    lead.topic === "valuation"
      ? "Thank you. We have received your valuation request, and a local expert will call you within 24 hours."
      : "Thank you. We have received your enquiry, and an advisor will call you back within one working hour.";
  const rows: [string, string][] = [
    ...(p
      ? ([
          ["Home", p.title],
          ["Price", formatPrice(p)],
          ["Address", p.address],
          ...(liveSite ? [["Link", `${site.url}/properties/${p.slug}`]] : []),
        ] as [string, string][])
      : []),
    ...(visit ? ([["You asked for", visit]] as [string, string][]) : []),
    ...(advisor
      ? ([["Your advisor", `${advisor.name}, ${advisor.phone}`]] as [
          string,
          string,
        ][])
      : []),
  ];
  const outro = "If you did not send this enquiry, you can ignore this email.";
  const subject = p
    ? `Your enquiry ${leadRef(lead)}: ${p.title}`
    : `Your enquiry ${leadRef(lead)} with ${site.name}`;
  const text = [
    `Hello ${first},`,
    intro,
    rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
    `${site.name}`,
    outro,
  ]
    .filter(Boolean)
    .join("\n\n");
  const steps =
    lead.topic === "valuation"
      ? [
          "A local expert calls you to understand your property.",
          "We visit or study recent sales nearby.",
          "You get a price estimate, with no obligation to sell.",
        ]
      : [
          "Your advisor calls you to understand what you need.",
          "Together you fix a site visit or video call.",
          "You get floor plans, pricing and home loan help.",
        ];
  const html = renderEmail({
    brand: site.name,
    eyebrow: "Enquiry received",
    heading: first === "there" ? "Thank you" : `Thank you, ${first}`,
    intro:
      lead.topic === "valuation"
        ? "A local expert will call you within 24 hours."
        : "An advisor will call you back within one working hour.",
    home: p ? homeCardFor(p) : undefined,
    rows: [
      ["Your reference", leadRef(lead)],
      ...(visit ? ([["You asked for", visit]] as [string, string][]) : []),
    ],
    person: advisor
      ? {
          label: "Your advisor",
          name: advisor.name,
          detail: advisor.phone,
        }
      : undefined,
    buttons: [
      ...(advisor
        ? [
            {
              label: "Call advisor",
              href: `tel:${digits(advisor.phone)}`,
              solid: true,
            },
            { label: "WhatsApp", href: whatsapp(advisor.phone) },
          ]
        : []),
      ...(p && liveSite
        ? [
            {
              label: "View this home",
              href: `${site.url}/properties/${p.slug}`,
            },
          ]
        : []),
    ],
    steps,
    footer: `${site.name}. ${outro}`,
  });
  return { subject, text, html };
}

/*
 * Keeps the public form from being used to flood someone, which would get the sending account
 * blocked. Held in memory, so it starts again when the server restarts.
 */
type Sent = { to: string; at: number }[];
const confirmationsSent: Sent = [];
const codesSent: Sent = [];

function underLimit(
  log: Sent,
  email: string,
  perAddress: number,
  total: number,
) {
  const to = email.toLowerCase();
  const dayAgo = Date.now() - 86_400_000;
  while (log.length && log[0].at < dayAgo) log.shift();
  if (log.length >= total) return false;
  if (log.filter((s) => s.to === to).length >= perAddress) return false;
  log.push({ to, at: Date.now() });
  return true;
}

/** True when email can be sent at all, so the form knows whether a code check is possible. */
export const canEmail = () => Boolean(mailer());

/**
 * Emails a visitor their 6-digit code. "limit" when this address (5 a day) or the site (300 a day)
 * has had too many, which protects the sending account from being used to flood people.
 */
export async function sendCode(email: string, code: string) {
  const mail = mailer();
  if (!mail) return "off" as const;
  if (!underLimit(codesSent, email, 5, 300)) return "limit" as const;
  const intro =
    "Enter this code on the website to confirm your email and send your enquiry. It works for 10 minutes.";
  await mail.send({
    fromName: site.name,
    to: [email],
    subject: `${code} is your ${site.name} code`,
    text: `Your code is ${code}\n\n${intro}\n\nIf you did not ask for this code, you can ignore this email.`,
    html: renderEmail({
      brand: site.name,
      eyebrow: "Confirm your email",
      heading: "Your verification code",
      intro,
      code,
      rows: [],
      buttons: [],
      footer: `${site.name}. If you did not ask for this code, you can ignore this email. Never share it with anyone.`,
    }),
  });
  return "sent" as const;
}

async function sendConfirmation(lead: Lead) {
  const mail = mailer();
  if (
    !mail ||
    !lead.email ||
    !underLimit(confirmationsSent, lead.email, 3, 200)
  )
    return false;
  const team = teamAddresses()[0];
  await mail.send({
    fromName: site.name,
    to: [lead.email],
    replyTo: team ? { name: site.name, address: team } : undefined,
    ...describeConfirmation(lead),
  });
  return true;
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

const whatsAppSent: Sent = [];

/** The home, visit and advisor of a lead, in a few words for WhatsApp. */
function leadFacts(lead: Lead) {
  const p = lead.property ? getProperty(lead.property) : undefined;
  const advisor = getAgent(p?.agent ?? lead.advisor);
  return {
    label: topicLabel[lead.topic] ?? topicLabel.enquiry,
    home: p
      ? `${p.title} (${formatPrice(p)})`
      : lead.address || "General enquiry",
    advisor: advisor ? `${advisor.name}, ${advisor.phone}` : "",
    first:
      lead.name.match(/^\p{L}[\p{L}\p{M}'-]{0,29}(?=\s|$)/u)?.[0] ?? "there",
  };
}

/**
 * WhatsApp alert to your team (LEAD_WHATSAPP_TO, comma-separated). Uses the template in
 * WHATSAPP_TEAM_TEMPLATE when set, with 6 values: reference, type, name, mobile, home, message.
 * Otherwise plain text, which Meta only delivers within 24 hours of that phone messaging you.
 */
async function sendTeamWhatsApp(lead: Lead) {
  const to = recipients(process.env.LEAD_WHATSAPP_TO);
  if (!whatsAppReady() || !to.length) return "skipped" as const;
  const f = leadFacts(lead);
  const template = process.env.WHATSAPP_TEAM_TEMPLATE;
  const values = [
    leadRef(lead),
    f.label,
    lead.name,
    lead.phone,
    f.home,
    lead.message || "-",
  ];
  const msg = template
    ? { template, params: values }
    : {
        text: [
          `*${f.label}* ${leadRef(lead)}`,
          `Name: ${lead.name}`,
          `Mobile: ${lead.phone}`,
          `Email: ${lead.email}`,
          `Home: ${f.home}`,
          ...(lead.viewing ? [`Wants: ${lead.viewing}`] : []),
          ...(f.advisor ? [`Advisor: ${f.advisor}`] : []),
          `Message: ${lead.message || "-"}`,
        ].join("\n"),
      };
  await Promise.all(to.map((n) => sendWhatsApp(n, msg)));
  return "sent" as const;
}

/**
 * "We got your enquiry" on WhatsApp to the visitor, when WHATSAPP_VISITOR_TEMPLATE is set (a new
 * contact has never messaged you, so Meta requires a template). 4 values: first name, reference,
 * home, advisor. Never repeats their free text, and at most 3 a day per number.
 */
async function sendVisitorWhatsApp(lead: Lead) {
  const template = process.env.WHATSAPP_VISITOR_TEMPLATE;
  if (!whatsAppReady() || !template) return false;
  if (!underLimit(whatsAppSent, lead.phone, 3, 200)) return false;
  const f = leadFacts(lead);
  await sendWhatsApp(lead.phone, {
    template,
    params: [f.first, leadRef(lead), f.home, f.advisor || site.name],
  });
  return true;
}

/**
 * Delivers a lead to every channel that is set up. It is accepted when at least one channel took it,
 * or when none is set up yet (then it is only logged, so the site still works before launch). The
 * confirmation to the person goes out after that; if it fails, the enquiry still counts.
 */
export async function deliverLead(
  lead: Lead,
): Promise<{ ok: boolean; confirmed: boolean }> {
  const results = await Promise.allSettled([
    sendTeamEmail(lead),
    sendTeamWhatsApp(lead),
    sendWebhook(lead),
  ]);
  const sent = results.filter(
    (r) => r.status === "fulfilled" && r.value === "sent",
  ).length;
  const failed = results.filter(
    (r): r is PromiseRejectedResult => r.status === "rejected",
  );
  for (const f of failed) logFailure("delivery", f.reason);
  if (!sent && !failed.length) {
    console.warn(
      "[lead] no email, WhatsApp or webhook set up – lead only logged:",
      lead.topic,
      lead.property || lead.address || "-",
    );
    return { ok: true, confirmed: false };
  }
  if (!sent) return { ok: false, confirmed: false };
  const [confirmed] = await Promise.all([
    sendConfirmation(lead).catch((e) => {
      logFailure("confirmation", e);
      return false;
    }),
    sendVisitorWhatsApp(lead).catch((e) => {
      logFailure("visitor WhatsApp", e);
      return false;
    }),
  ]);
  return { ok: true, confirmed };
}

function logFailure(what: string, reason: unknown) {
  console.error(
    `[lead] ${what} failed:`,
    reason instanceof Error ? reason.message : reason,
  );
}
