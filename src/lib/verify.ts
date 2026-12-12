import { resolve4, resolveMx } from "node:dns/promises";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

/*
 * Checks an email and mobile number before an enquiry is accepted. Nothing here contacts the
 * person, Gmail or Meta: probing mailboxes or WhatsApp numbers with unofficial tools is what gets
 * sender accounts blocked. So a wrong name before the @, or a real-looking number that is not in
 * use, cannot be caught.
 */

const EMAIL = /^[^\s@]+@([^\s@.]+(?:\.[^\s@.]+)+)$/;

const TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cim": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "rediffmial.com": "rediffmail.com",
};

/** Throwaway inbox services. */
const DISPOSABLE = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
  "trashmail.com",
  "sharklasers.com",
]);

const missing = (e: unknown) =>
  ["ENOTFOUND", "ENODATA"].includes((e as { code?: string }).code ?? "");

/** True or false when DNS answers; true when it cannot be reached, so no real lead is lost. */
async function receivesMail(domain: string) {
  const lookup = async () => {
    try {
      const mx = await resolveMx(domain);
      // A single empty record means "this domain takes no mail" (RFC 7505).
      return mx.some((r) => r.exchange && r.exchange !== ".");
    } catch (e) {
      if (!missing(e)) return true;
    }
    // No MX record: mail goes to the domain's own address, if it has one.
    return resolve4(domain).then(
      (a) => a.length > 0,
      (e) => !missing(e),
    );
  };
  return Promise.race([
    lookup(),
    new Promise<boolean>((done) => setTimeout(done, 4_000, true).unref()),
  ]);
}

/** What is wrong with the address, or undefined when it looks deliverable. */
export async function checkEmail(email: string): Promise<string | undefined> {
  const domain = EMAIL.exec(email)?.[1].toLowerCase();
  if (!domain) return "Please enter a valid email.";
  const fix = TYPOS[domain];
  if (fix) return `Did you mean ${email.split("@")[0]}@${fix}?`;
  if (DISPOSABLE.has(domain))
    return "Please use your own email, not a temporary one.";
  if (!(await receivesMail(domain)))
    return `${domain} cannot receive email. Please check the spelling.`;
}

/**
 * Checks the number against the official numbering plan of its country (Google's libphonenumber
 * data): it must be a real, in-use mobile range. Numbers without a + are read as Indian.
 */
export function checkPhone(phone: string): string | undefined {
  const n = parsePhoneNumberFromString(phone.replace(/[\s-]/g, ""), "IN");
  if (!n || !n.isValid())
    return "Please enter a valid mobile number (NRIs: include your country code, e.g. +44).";
  const type = n.getType();
  if (type && type !== "MOBILE" && type !== "FIXED_LINE_OR_MOBILE")
    return "Please enter a mobile number that has WhatsApp, not a landline.";
  const digits = n.nationalNumber;
  // Numbers people type to get past a form: one repeated digit, or a straight count.
  if (
    /^(\d)\1+$/.test(digits) ||
    "01234567890123456789".includes(digits) ||
    "98765432109876543210".includes(digits)
  )
    return "Please enter your real WhatsApp / mobile number.";
}

/** The number written the standard way (+91 98200 12345), for emails and the WhatsApp link. */
export function formatPhone(phone: string) {
  const n = parsePhoneNumberFromString(phone.replace(/[\s-]/g, ""), "IN");
  return n?.isValid() ? n.formatInternational() : phone;
}
