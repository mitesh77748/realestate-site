"use server";

type Field = "name" | "email" | "phone" | "address" | "message" | "viewing";

export type LeadState = {
  ok: boolean;
  message: string;
  errors?: Partial<Record<"name" | "email" | "phone", string>>;
  /** What the visitor typed, so the form can be refilled after an error (React resets forms after an action). */
  values?: Partial<Record<Field, string>>;
} | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Indian mobile (+91 / 0 optional, starts 6–9) or any international number with a + prefix. */
const INDIAN_MOBILE = /^(?:(?:\+91|91|0)?[6-9]\d{9}|\+(?!91)\d{7,15})$/;

/**
 * Receives every enquiry, viewing request and valuation request.
 * Next step for go-live: send to the client's CRM or email (e.g. Resend, HubSpot, Salesforce).
 */
export async function sendLead(_prev: LeadState, form: FormData): Promise<LeadState> {
  const get = (k: string) => String(form.get(k) ?? "").trim().slice(0, 2000);
  const lead = {
    topic: get("topic") || "enquiry",
    property: get("property"),
    name: get("name"),
    email: get("email"),
    phone: get("phone"),
    viewing: get("viewing"),
    message: get("message"),
    address: get("address"),
    receivedAt: new Date().toISOString(),
  };

  const errors: NonNullable<LeadState>["errors"] = {};
  if (lead.name.length < 2) errors.name = "Please enter your name.";
  if (lead.email && !EMAIL.test(lead.email)) errors.email = "Please enter a valid email.";
  if (!INDIAN_MOBILE.test(lead.phone.replace(/[\s-]/g, ""))) errors.phone = "Please enter a 10-digit mobile number (NRIs: include your country code).";
  if (Object.keys(errors).length) {
    const { name, email, phone, address, message, viewing } = lead;
    return { ok: false, message: "Please fix the highlighted fields.", errors, values: { name, email, phone, address, message, viewing } };
  }

  // Placeholder delivery: logged on the server until a CRM / email service is connected.
  console.info("[lead]", lead.topic, lead.property || lead.address || "-", lead.phone);

  return {
    ok: true,
    message:
      lead.topic === "valuation"
        ? "Thank you! A local expert will call you within 24 hours with your valuation."
        : "Thank you! An advisor will call you back within one working hour.",
  };
}
