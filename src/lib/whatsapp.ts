import { parsePhoneNumberFromString } from "libphonenumber-js/max";

/** "+91 98200 12345" or "9820012345" → "919820012345", the form WhatsApp wants. */
export function waNumber(phone: string) {
  const n = parsePhoneNumberFromString(phone.replace(/[\s-]/g, ""), "IN");
  return n?.isValid() ? n.number.slice(1) : undefined;
}

/**
 * Meta refuses template values with line breaks, tabs or long runs of spaces. The Auto Appy
 * Custom API steps put these values inside a JSON body, so quotes and backslashes are swapped
 * for safe look-alikes (a name like O"Brien would otherwise break the request).
 */
export const waText = (s: string) =>
  (s || "-")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/"/g, "”")
    .replace(/\\/g, "/")
    .replace(/ {2,}/g, " ")
    .slice(0, 900);
