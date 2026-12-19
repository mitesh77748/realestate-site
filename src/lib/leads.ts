import { getAgent } from "@/data/agents";
import { getProperty } from "@/data/properties";
import { getArea, cityOf } from "@/data/areas";
import { formatPrice } from "@/lib/format";
import { site } from "@/lib/site";
import { img } from "@/lib/images";
import { renderEmail } from "@/lib/email";
import { waNumber, waText } from "@/lib/whatsapp";
import { autoappyReady, postToAutoappy, sendWhatsApp } from "@/lib/autoappy";
import { isOptedOut } from "@/lib/optout";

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

export const topicLabel: Record<string, string> = {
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

/** True when Autoappy is set up, so the form knows whether a code check is possible. */
export const canEmail = autoappyReady;

/**
 * Asks Autoappy to email a visitor their 6-digit code. "limit" when this address (5 a day) or the
 * site (300 a day) has had too many, which protects the sending account from being used to flood people.
 */
export async function sendCode(
  email: string,
  code: string,
  intro = "Enter this code on the website to confirm your email and send your enquiry. It works for 10 minutes.",
  phone?: string,
) {
  if (!autoappyReady()) return "off" as const;
  if (!underLimit(codesSent, email, 5, 300)) return "limit" as const;
  // The same code also goes on WhatsApp when the person gave a valid number and has not replied
  // STOP (at most 3 a day to one number).
  const wa = phone ? waNumber(phone) : undefined;
  const whatsapp = Boolean(
    process.env.AUTOAPPY_WHATSAPP === "on" &&
    wa &&
    !(await isOptedOut(wa)) &&
    underLimit(codeWhatsAppSent, wa, 3, 200),
  );
  await postToAutoappy({
    kind: "code",
    email,
    code,
    codeSubject: `${code} is your ${site.name} code`,
    codeHtml: renderEmail({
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
  if (whatsapp && wa)
    await sendWhatsApp({
      to: wa,
      text: `Your ${site.name} code is ${code}. It works for 10 minutes. Never share it with anyone.`,
      button: "Open website",
      link: site.url,
    }).catch((e) => logFailure("code WhatsApp", e));
  return "sent" as const;
}

const whatsAppSent: Sent = [];
const codeWhatsAppSent: Sent = [];

/**
 * The 6 values of the approved WhatsApp template (docs/whatsapp-template.md) and its header photo:
 * first name, reference, home, price, what they asked for, advisor. Never repeats their free text.
 */
function teamWhatsApp(lead: Lead) {
  const team = waNumber(process.env.LEAD_WHATSAPP_TO ?? "");
  if (process.env.AUTOAPPY_WHATSAPP !== "on" || !team) return { teamWhatsApp: "no", teamWaTo: "" };
  const p = lead.property ? getProperty(lead.property) : undefined;
  return {
    teamWhatsApp: "yes",
    teamWaTo: team,
    teamWaMessage: waText(
      `new ${(topicLabel[lead.topic] ?? "enquiry").toLowerCase()} from ${lead.name} (${lead.phone || lead.email})${p ? ` about ${p.title}` : ""}. ${lead.viewing ? `Asked for: ${lead.viewing}. ` : ""}${lead.message ? `Message: ${lead.message}` : ""}`,
    ).slice(0, 600),
    teamWaLink: new URL("/admin", site.url).toString(),
  };
}

function whatsAppValues(lead: Lead) {
  const p = lead.property ? getProperty(lead.property) : undefined;
  const advisor = getAgent(p?.agent ?? lead.advisor);
  const first =
    lead.name.match(/^\p{L}[\p{L}\p{M}'-]{0,29}(?=\s|$)/u)?.[0] ?? "there";
  const asked = ["Site visit", "Video call", "Call me back"].includes(
    lead.viewing,
  )
    ? lead.viewing
    : lead.topic === "valuation"
      ? "Free valuation"
      : "A call back";
  const photo = p?.images[0] ?? img.mumbaiSkyline;
  return {
    waImage: `${photo}?auto=format&fm=jpg&fit=crop&w=1000&h=520&q=70`,
    waName: waText(first),
    waLink: p ? `${site.url}/properties/${p.slug}` : site.url,
    waRef: leadRef(lead),
    waHome: waText(
      p?.title ??
        (lead.topic === "valuation" ? "Your property" : "Your home search"),
    ),
    waPrice: p ? formatPrice(p) : "To be discussed",
    waAsked: asked,
    waAdvisor: waText(
      advisor ? `${advisor.name} (${advisor.phone})` : `the ${site.name} team`,
    ),
  };
}

/**
 * Sends one enquiry to Autoappy, which emails the team and, when allowed below, emails and
 * WhatsApps the visitor. If Autoappy is not set up yet the lead is only logged, so the site still
 * works before launch.
 */
export async function deliverLead(
  lead: Lead,
): Promise<{ ok: boolean; confirmed: boolean; whatsapp: boolean }> {
  if (!autoappyReady()) {
    console.warn(
      "[lead] LEAD_WEBHOOK_URL not set – lead only logged:",
      lead.topic,
      lead.property || lead.address || "-",
    );
    return { ok: true, confirmed: false, whatsapp: false };
  }
  const team = describeLead(lead);
  const confirmation = describeConfirmation(lead);
  const confirmed = Boolean(
    lead.email && underLimit(confirmationsSent, lead.email, 3, 200),
  );
  // Nobody who replied STOP gets another WhatsApp; they are skipped before the daily count.
  const to = waNumber(lead.phone);
  // AUTOAPPY_WHATSAPP=on once the WhatsApp step in Autoappy has its account and is Live.
  const whatsapp = Boolean(
    process.env.AUTOAPPY_WHATSAPP === "on" &&
    to &&
    !(await isOptedOut(to)) &&
    underLimit(whatsAppSent, to, 3, 200),
  );
  try {
    await postToAutoappy({
      kind: "lead",
      ...leadPayload(lead),
      teamTo: process.env.LEAD_EMAIL_TO ?? "",
      teamSubject: team.subject,
      teamHtml: team.html,
      visitorEmail: confirmed ? "yes" : "no",
      visitorSubject: confirmation.subject,
      visitorHtml: confirmation.html,
    });
  } catch (e) {
    logFailure("delivery", e);
    return { ok: false, confirmed: false, whatsapp: false };
  }
  // WhatsApp goes as separate messages so the one WhatsApp step in Autoappy can send each of them.
  if (whatsapp && to) {
    const v = whatsAppValues(lead);
    await sendWhatsApp({
      to,
      text: `Hi ${v.waName}, thanks for your enquiry (ref ${v.waRef}). Home: ${v.waHome}. Price: ${v.waPrice}. You asked for: ${v.waAsked}. Your advisor: ${v.waAdvisor}.`,
      button: "View the home",
      link: v.waLink,
    }).catch((e) => logFailure("enquiry WhatsApp", e));
  }
  // The team hears about every new enquiry on WhatsApp too (LEAD_WHATSAPP_TO, one number).
  const t = teamWhatsApp(lead);
  if (t.teamWhatsApp === "yes" && t.teamWaTo)
    await sendWhatsApp({
      to: t.teamWaTo,
      text: `New ${t.teamWaMessage}`,
      button: "Open admin",
      link: t.teamWaLink ?? site.url,
    }).catch((e) => logFailure("team WhatsApp", e));
  return { ok: true, confirmed, whatsapp };
}

function logFailure(what: string, reason: unknown) {
  console.error(
    `[lead] ${what} failed:`,
    reason instanceof Error ? reason.message : reason,
  );
}
