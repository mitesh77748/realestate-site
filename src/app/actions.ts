"use server";

export type LeadState = { ok: boolean; message: string; errors?: Partial<Record<"name" | "email" | "phone", string>> } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  if (!EMAIL.test(lead.email)) errors.email = "Please enter a valid email.";
  if (lead.phone && lead.phone.replace(/\D/g, "").length < 7) errors.phone = "Please check the phone number.";
  if (Object.keys(errors).length) return { ok: false, message: "Please fix the highlighted fields.", errors };

  // Placeholder delivery: logged on the server until a CRM / email service is connected.
  console.info("[lead]", lead.topic, lead.property || lead.address || "-", lead.email);

  return {
    ok: true,
    message:
      lead.topic === "valuation"
        ? "Thank you! A local expert will call you within 24 hours with your valuation."
        : "Thank you! An agent will get back to you within one business hour.",
  };
}
