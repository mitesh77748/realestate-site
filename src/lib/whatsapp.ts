import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { isOptedOut } from "@/lib/optout";

/*
 * WhatsApp messages through Meta's official WhatsApp Cloud API, the only way that does not risk a
 * ban. Needs WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID from the app's WhatsApp > API Setup page
 * on developers.facebook.com. Works the same with Meta's free test number (+1 555…) and your own
 * number later: only those two settings change.
 *
 * Meta's rules: a business may send free text only within 24 hours of the person's last message to
 * it. Outside that window it must use a message template approved in WhatsApp Manager. With a test
 * number, messages only reach the (up to 5) numbers added as recipients on the API Setup page.
 */

export type WhatsAppMessage =
  | { text: string }
  | { template: string; language?: string; image?: string; params: string[] };

export const whatsAppReady = () =>
  Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

/** "+91 98200 12345" or "9820012345" → "919820012345", the form Meta wants. */
export function waNumber(phone: string) {
  const n = parsePhoneNumberFromString(phone.replace(/[\s-]/g, ""), "IN");
  return n?.isValid() ? n.number.slice(1) : undefined;
}

/** Meta refuses template values with line breaks, tabs or long runs of spaces. */
const clean = (s: string) =>
  (s || "-")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/ {2,}/g, " ")
    .slice(0, 900);

export async function sendWhatsApp(phone: string, msg: WhatsAppMessage) {
  const token = process.env.WHATSAPP_TOKEN;
  const id = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const to = waNumber(phone);
  if (!token || !id) return "skipped" as const;
  if (!to) throw new Error(`not a valid WhatsApp number: ${phone}`);
  // Never start a conversation with someone who replied STOP.
  if ("template" in msg && (await isOptedOut(to))) return "opted-out" as const;
  const base = process.env.WHATSAPP_API_URL || "https://graph.facebook.com";
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  const body =
    "text" in msg
      ? {
          type: "text",
          text: { body: msg.text.slice(0, 4000), preview_url: false },
        }
      : {
          type: "template",
          template: {
            name: msg.template,
            language: {
              code: msg.language || process.env.WHATSAPP_TEMPLATE_LANG || "en",
            },
            components: [
              ...(msg.image
                ? [
                    {
                      type: "header",
                      parameters: [
                        { type: "image", image: { link: msg.image } },
                      ],
                    },
                  ]
                : []),
              ...(msg.params.length
                ? [
                    {
                      type: "body",
                      parameters: msg.params.map((p) => ({
                        type: "text",
                        text: clean(p),
                      })),
                    },
                  ]
                : []),
            ],
          },
        };
  const res = await fetch(`${base}/${version}/${id}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      ...body,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: {
      code?: number;
      message?: string;
      error_data?: { details?: string };
    };
  };
  if (!res.ok || data.error) {
    const e = data.error;
    throw new Error(
      `WhatsApp ${res.status} (code ${e?.code ?? "?"}): ${e?.error_data?.details ?? e?.message ?? "no details"}${hint(e?.code)}`,
    );
  }
  return "sent" as const;
}

/** Plain-language hints for Meta's most common error codes. */
function hint(code?: number) {
  switch (code) {
    case 131030:
      return " – with a test number, add this phone as a recipient on the API Setup page.";
    case 131047:
      return " – more than 24 hours since this person messaged you, so only a template can be sent.";
    case 131026:
      return " – this number is not on WhatsApp or cannot receive messages.";
    case 132000:
    case 132012:
      return " – the values do not match the template: it needs an image header and 6 body values (or set WHATSAPP_VISITOR_HEADER=none for a template without an image).";
    case 132001:
      return " – the template name or language does not exist or is not approved yet.";
    case 190:
      return " – the access token expired. Test tokens last 24 hours; create a permanent system-user token.";
    default:
      return "";
  }
}
