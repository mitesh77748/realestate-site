/*
 * The shared look of the enquiry emails. Mail apps ignore stylesheets and modern layout, so this is
 * tables with inline styles, one column, at most 600px wide and fluid on phones.
 */

export const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

const INK = "#0f1b2d";
const GOLD = "#b8925a";
const CREAM = "#f7f3ec";
const LINE = "#e8e2d8";
const MUTED = "#667085";
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "-apple-system,'Segoe UI',Roboto,Arial,sans-serif";

export type Button = { label: string; href: string; solid?: boolean };

export type EmailContent = {
  brand: string;
  /** Shown beside the subject in the inbox list. */
  preview: string;
  eyebrow: string;
  heading: string;
  intro?: string;
  /** A one-time code shown large. */
  code?: string;
  home?: {
    photo: string;
    title: string;
    price: string;
    address: string;
    facts: string;
  };
  rows: [string, string][];
  person?: { label: string; name: string; detail: string };
  buttons: Button[];
  steps?: string[];
  footer: string;
};

const block = (inner: string, padding = "0 32px 24px") =>
  `<tr><td style="padding:${padding}">${inner}</td></tr>`;

const button = ({ label, href, solid }: Button) =>
  `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:bold;text-decoration:none;border:1px solid ${solid ? INK : LINE};background:${solid ? INK : "#ffffff"};color:${solid ? "#ffffff" : INK}">${esc(label)}</a>`;

const homeCard = (h: NonNullable<EmailContent["home"]>) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${LINE};border-radius:14px;border-collapse:separate;overflow:hidden">
<tr><td style="line-height:0"><img src="${esc(h.photo)}" alt="${esc(h.title)}" width="534" style="display:block;width:100%;height:auto;border-radius:13px 13px 0 0;background:${CREAM}"></td></tr>
<tr><td style="padding:18px 20px">
<div style="font-family:${SERIF};font-size:19px;line-height:1.35;color:${INK}">${esc(h.title)}</div>
<div style="margin-top:8px;font-size:22px;font-weight:bold;color:${GOLD}">${esc(h.price)}</div>
<div style="margin-top:6px;font-size:13px;color:${INK}">${esc(h.facts)}</div>
<div style="margin-top:4px;font-size:13px;line-height:1.5;color:${MUTED}">${esc(h.address)}</div>
</td></tr></table>`;

const rowTable = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${rows
    .map(
      ([k, v]) =>
        `<tr><td width="120" style="padding:10px 12px 10px 0;border-bottom:1px solid ${LINE};color:${MUTED};vertical-align:top">${esc(k)}</td><td style="padding:10px 0;border-bottom:1px solid ${LINE};color:${INK};line-height:1.5;word-break:break-word">${esc(v).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("")}</table>`;

const personCard = (p: NonNullable<EmailContent["person"]>) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};border-radius:14px;border-collapse:separate"><tr>
<td width="48" style="padding:16px 0 16px 16px"><div style="width:48px;height:48px;line-height:48px;border-radius:24px;background:${INK};color:#ffffff;text-align:center;font-weight:bold;font-size:15px">${esc(
    p.name
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase(),
  )}</div></td>
<td style="padding:16px">
<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED}">${esc(p.label)}</div>
<div style="margin-top:3px;font-size:16px;font-weight:bold;color:${INK}">${esc(p.name)}</div>
<div style="margin-top:2px;font-size:13px;color:${MUTED}">${esc(p.detail)}</div>
</td></tr></table>`;

const stepList = (steps: string[]) =>
  `<div style="font-family:${SERIF};font-size:17px;color:${INK};margin-bottom:6px">What happens next</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px">${steps
    .map(
      (s, i) =>
        `<tr><td width="28" style="padding:7px 12px 0 0;vertical-align:top"><div style="width:24px;height:24px;line-height:24px;border-radius:12px;background:${GOLD};color:#ffffff;text-align:center;font-size:12px;font-weight:bold">${i + 1}</div></td><td style="padding:9px 0 0;color:${INK};line-height:1.5">${esc(s)}</td></tr>`,
    )
    .join("")}</table>`;

export function renderEmail(c: EmailContent) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:${CREAM}">
<div style="display:none;max-height:0;overflow:hidden">${esc(c.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};font-family:${SANS}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;border-collapse:separate;overflow:hidden;text-align:left">
<tr><td style="background:${INK};padding:22px 32px;border-radius:18px 18px 0 0;border-bottom:3px solid ${GOLD}">
<span style="font-family:${SERIF};font-size:20px;letter-spacing:3px;text-transform:uppercase;color:#ffffff">${esc(c.brand)}</span>
</td></tr>
${block(
  `<div style="font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${GOLD}">${esc(c.eyebrow)}</div>
<div style="margin-top:8px;font-family:${SERIF};font-size:27px;line-height:1.25;color:${INK}">${esc(c.heading)}</div>
${c.intro ? `<div style="margin-top:12px;font-size:15px;line-height:1.6;color:${MUTED}">${esc(c.intro)}</div>` : ""}`,
  "30px 32px 24px",
)}
${
  c.code
    ? block(
        `<div style="background:${CREAM};border:1px dashed ${GOLD};border-radius:14px;padding:22px;text-align:center;font-family:'Courier New',monospace;font-size:36px;font-weight:bold;letter-spacing:10px;color:${INK}">${esc(c.code)}</div>`,
      )
    : ""
}
${c.home ? block(homeCard(c.home)) : ""}
${c.rows.length ? block(rowTable(c.rows)) : ""}
${c.person ? block(personCard(c.person), "0 32px 16px") : ""}
${c.buttons.length ? block(c.buttons.map(button).join(""), "0 32px 20px") : ""}
${c.steps?.length ? block(stepList(c.steps), "4px 32px 28px") : ""}
<tr><td style="padding:18px 32px 24px;border-top:1px solid ${LINE};font-size:12px;line-height:1.6;color:${MUTED};text-align:center">${esc(c.footer)}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
