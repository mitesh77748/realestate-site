"use client";

import { useActionState } from "react";
import { CircleCheck, Send } from "lucide-react";
import { sendLead, type LeadState } from "@/app/actions";

export function LeadForm({
  topic = "enquiry",
  property,
  advisor,
  defaultMessage = "",
  showViewing = false,
  showAddress = false,
  submitLabel = "Send enquiry",
}: {
  topic?: "enquiry" | "viewing" | "valuation" | "contact";
  property?: string;
  /** Advisor slug, so the lead email names the advisor (used on advisor profiles). */
  advisor?: string;
  defaultMessage?: string;
  showViewing?: boolean;
  showAddress?: boolean;
  submitLabel?: string;
}) {
  const [state, action, pending] = useActionState<LeadState, FormData>(
    sendLead,
    null,
  );

  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-cream p-6 text-center">
        <CircleCheck className="size-10 text-success" />
        <p className="font-semibold">Message sent</p>
        <p className="text-sm text-muted">{state.message}</p>
      </div>
    );
  }

  const err = state?.errors ?? {};
  const v = state?.values ?? {};
  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="topic" value={topic} />
      {property && <input type="hidden" name="property" value={property} />}
      {advisor && <input type="hidden" name="advisor" value={advisor} />}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label htmlFor={`${topic}-company`}>Company</label>
        <input
          id={`${topic}-company`}
          name="company"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <div>
        <label className="label" htmlFor={`${topic}-name`}>
          Full name
        </label>
        <input
          id={`${topic}-name`}
          name="name"
          defaultValue={v.name}
          autoComplete="name"
          className="field"
          aria-invalid={Boolean(err.name)}
          required
        />
        {err.name && <p className="mt-1 text-xs text-red-600">{err.name}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`${topic}-email`}>
            Email
          </label>
          <input
            id={`${topic}-email`}
            name="email"
            defaultValue={v.email}
            type="email"
            autoComplete="email"
            className="field"
            aria-invalid={Boolean(err.email)}
            required
          />
          {err.email && (
            <p className="mt-1 text-xs text-red-600">{err.email}</p>
          )}
        </div>
        <div>
          <label className="label" htmlFor={`${topic}-phone`}>
            WhatsApp / mobile number
          </label>
          <input
            id={`${topic}-phone`}
            name="phone"
            defaultValue={v.phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91 98XXX XXXXX"
            className="field"
            aria-invalid={Boolean(err.phone)}
            required
          />
          {err.phone && (
            <p className="mt-1 text-xs text-red-600">{err.phone}</p>
          )}
        </div>
      </div>
      {showAddress && (
        <div>
          <label className="label" htmlFor={`${topic}-address`}>
            Property location
          </label>
          <input
            id={`${topic}-address`}
            name="address"
            defaultValue={v.address}
            autoComplete="street-address"
            placeholder="Project / society, locality, city"
            className="field"
          />
        </div>
      )}
      {showViewing && (
        <fieldset>
          <legend className="label">I&apos;d like</legend>
          <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
            {["Site visit", "Video call", "Call me back"].map((opt, i) => (
              <label key={opt} className="cursor-pointer">
                <input
                  type="radio"
                  name="viewing"
                  value={opt}
                  defaultChecked={v.viewing ? v.viewing === opt : i === 0}
                  className="peer sr-only"
                />
                <span className="block rounded-xl border border-line px-2 py-2.5 text-center transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white">
                  {opt}
                </span>
              </label>
            ))}
          </div>
          <label className="label mt-3 block" htmlFor={`${topic}-visitAt`}>
            Preferred date and time (optional)
          </label>
          <input
            id={`${topic}-visitAt`}
            name="visitAt"
            type="datetime-local"
            defaultValue={v.visitAt}
            className="field"
            aria-invalid={Boolean(err.visitAt)}
          />
          {err.visitAt ? (
            <p className="mt-1 text-xs text-red-600">{err.visitAt}</p>
          ) : (
            <p className="mt-1 text-[11px] text-muted">
              India time, 10 am – 7 pm. With an account, you can change it later.
            </p>
          )}
        </fieldset>
      )}
      <div>
        <label className="label" htmlFor={`${topic}-message`}>
          Message
        </label>
        <textarea
          id={`${topic}-message`}
          name="message"
          rows={3}
          defaultValue={v.message ?? defaultMessage}
          className="field resize-none"
        />
      </div>
      {state?.step === "code" ? (
        <div className="space-y-2 rounded-2xl border border-gold/40 bg-cream p-4">
          <input type="hidden" name="token" value={state.token} />
          {state.message && <p className="text-sm">{state.message}</p>}
          <label className="label" htmlFor={`${topic}-code`}>
            6-digit code from your email
          </label>
          <input
            id={`${topic}-code`}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            placeholder="123456"
            className="field text-center text-lg tracking-[0.4em]"
            aria-invalid={Boolean(err.code)}
            autoFocus
            onKeyDown={(e) => {
              // Enter would press the first button in the form ("send a new code") and make this
              // code invalid, so press "Verify and send" instead.
              if (e.key !== "Enter") return;
              e.preventDefault();
              const verify = e.currentTarget.form?.querySelector<HTMLButtonElement>("button[data-verify]");
              if (verify && !verify.disabled) e.currentTarget.form?.requestSubmit(verify);
            }}
          />
          {err.code && <p className="text-xs text-red-600">{err.code}</p>}
          <p className="text-xs text-muted">
            No email? Check spam, fix the address above, or{" "}
            <button
              type="submit"
              name="resend"
              value="1"
              className="font-semibold text-ink underline"
            >
              send a new code
            </button>
            .
          </p>
        </div>
      ) : (
        state &&
        !state.ok && <p className="text-sm text-red-600">{state.message}</p>
      )}
      <button
        type="submit"
        data-verify
        disabled={pending}
        className="btn btn-gold w-full py-3"
      >
        <Send className="size-4" />{" "}
        {pending
          ? "Please wait…"
          : state?.step === "code"
            ? "Verify and send"
            : submitLabel}
      </button>
      <p className="text-center text-[11px] text-muted">
        We reply within one business hour. Your details are never shared.
      </p>
    </form>
  );
}
