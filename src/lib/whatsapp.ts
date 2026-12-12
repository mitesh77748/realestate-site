import { parsePhoneNumberFromString } from "libphonenumber-js/max";

/** "+91 98200 12345" or "9820012345" → "919820012345", the form WhatsApp wants. */
export function waNumber(phone: string) {
  const n = parsePhoneNumberFromString(phone.replace(/[\s-]/g, ""), "IN");
  return n?.isValid() ? n.number.slice(1) : undefined;
}

/** Meta refuses template values with line breaks, tabs or long runs of spaces. */
export const waText = (s: string) =>
  (s || "-")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/ {2,}/g, " ")
    .slice(0, 900);
