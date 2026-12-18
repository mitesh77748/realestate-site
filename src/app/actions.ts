"use server";

import {
  canEmail,
  deliverLead,
  leadRef,
  sendCode,
  topicLabel,
  type Lead,
} from "@/lib/leads";
import { getProperty } from "@/data/properties";
import { findByEmail, recordEnquiry } from "@/lib/users";
import { istIso, newVisit, visitTimeError, whenText } from "@/lib/visits";
import { checkCode, newCode } from "@/lib/otp";
import { checkEmail, checkPhone, formatPhone } from "@/lib/verify";

type Field =
  | "name"
  | "email"
  | "phone"
  | "address"
  | "message"
  | "viewing"
  | "visitAt";

export type LeadState = {
  ok: boolean;
  message: string;
  errors?: Partial<
    Record<"name" | "email" | "phone" | "code" | "visitAt", string>
  >;
  /** Set while the visitor still has to type the code we emailed them. */
  step?: "code";
  token?: string;
  /** What the visitor typed, so the form can be refilled after an error (React resets forms after an action). */
  values?: Partial<Record<Field, string>>;
} | null;

/** Receives every enquiry, visit request and valuation request and sends it on (see src/lib/leads.ts). */
export async function sendLead(
  _prev: LeadState,
  form: FormData,
): Promise<LeadState> {
  const get = (k: string) =>
    String(form.get(k) ?? "")
      .trim()
      .slice(0, 2000);
  // Spam trap: a hidden field people never see. Bots that fill it get a normal "thank you".
  if (get("company"))
    return {
      ok: true,
      message:
        "Thank you! An advisor will call you back within one working hour.",
    };
  const lead: Lead = {
    topic: get("topic") || "enquiry",
    property: get("property"),
    advisor: get("advisor"),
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
  const emailError = await checkEmail(lead.email);
  if (emailError) errors.email = emailError;
  const phoneError = checkPhone(lead.phone);
  if (phoneError) errors.phone = phoneError;
  const wantVisit =
    lead.topic === "viewing" && lead.viewing !== "Call me back" && get("visitAt");
  const visitIso = wantVisit ? istIso(get("visitAt")) : "";
  if (wantVisit) {
    const bad = visitTimeError(visitIso);
    if (bad) errors.visitAt = bad;
  }
  if (Object.keys(errors).length) {
    const { name, email, phone, address, message, viewing } = lead;
  const visitAt = get("visitAt");
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      errors,
      values: { name, email, phone, address, message, viewing, visitAt },
    };
  }

  lead.phone = formatPhone(lead.phone);
  const { name, email, phone, address, message, viewing } = lead;
  const visitAt = get("visitAt");
  const values = { name, email, phone, address, message, viewing, visitAt };

  // Prove the email is theirs: we email a 6-digit code and they type it in.
  if (canEmail()) {
    const token = get("token");
    const code = get("code").replace(/\D/g, "");
    const result =
      token && !get("resend") ? checkCode(token, lead.email, code) : "invalid";
    if (result === "wrong")
      return {
        ok: false,
        step: "code",
        token,
        message: "",
        errors: {
          code: "That code is not right. Please check the email and try again.",
        },
        values,
      };
    if (result !== "ok") {
      const fresh = newCode(lead.email);
      const sent = await sendCode(lead.email, fresh.code, undefined, lead.phone).catch((e) => {
        console.error(
          "[lead] code email failed:",
          e instanceof Error ? e.message : e,
        );
        return "failed" as const;
      });
      if (sent === "sent")
        return {
          ok: false,
          step: "code",
          token: fresh.token,
          message:
            result === "expired"
              ? "That code expired, so we sent a new one."
              : `We sent a 6-digit code to ${lead.email}. Enter it below to send your enquiry.`,
          values,
        };
      return {
        ok: false,
        message:
          sent === "limit"
            ? "Too many codes were sent to this email today. Please call or WhatsApp us instead."
            : "We couldn't email a code just now. Please try again, or call or WhatsApp us.",
        values,
      };
    }
  }

  const note = lead.message;
  if (visitIso)
    lead.message = `Preferred time: ${whenText(visitIso)}${note ? `\n${note}` : ""}`;
  const { ok, confirmed, whatsapp } = await deliverLead(lead);
  if (ok && lead.email)
    await recordEnquiry(lead.email, {
      ref: leadRef(lead),
      topic: topicLabel[lead.topic] ?? topicLabel.enquiry,
      about:
        (lead.property && getProperty(lead.property)?.title) ||
        "General enquiry",
      at: lead.receivedAt,
    }).catch((e) => console.error("[account] could not save enquiry:", e));
  if (!ok) {
    const { name, email, phone, address, message, viewing } = lead;
  const visitAt = get("visitAt");
    return {
      ok: false,
      message:
        "Sorry, we couldn't send that just now. Please try again, or call or WhatsApp us.",
      values: { name, email, phone, address, message, viewing, visitAt },
    };
  }

  // A visit with a date: keep it in the customer's account (if they have one) and in the CRM.
  let booked = false;
  if (ok && visitIso && lead.property) {
    const u = await findByEmail(lead.email);
    if (u?.verified) {
      await newVisit({
        uid: u.id,
        name: lead.name,
        email: u.email,
        phone: lead.phone,
        home: lead.property,
        mode: lead.viewing || "Site visit",
        at: visitIso,
        note,
        by: lead.name,
      }).catch((e) => console.error("[visits] could not save visit:", e));
      booked = true;
    }
  }

  const thanks =
    lead.topic === "valuation"
      ? "Thank you! A local expert will call you within 24 hours with your valuation."
      : "Thank you! An advisor will call you back within one working hour.";
  return {
    ok: true,
    message:
      confirmed && whatsapp
        ? `${thanks} We've sent you a confirmation by email and WhatsApp.`
        : confirmed
          ? `${thanks} We've emailed you a confirmation.`
          : whatsapp
            ? `${thanks} We've sent you a confirmation on WhatsApp.`
            : thanks,
    ...(booked && {
      message: `${thanks} Your visit request is in your account under “My visits and bookings”, where you can change its time.`,
    }),
  };
}
