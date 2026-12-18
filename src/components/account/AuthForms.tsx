"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { accountApi, useAccount } from "@/lib/account-client";

type Mode = "login" | "signup" | "forgot" | "code" | "reset";

const googleErrors: Record<string, string> = {
  "google-off": "Google sign-in is not set up on this site yet.",
  "google-failed": "Google sign-in did not finish. Please try again.",
};

/** Log in, sign up, the emailed code step and password reset, on one page. */
export function AuthForms({
  error,
  next,
  onDone,
}: {
  error?: string;
  /** Where to go after Google sign-in (the popup passes the page the visitor wanted). */
  next?: string;
  /** Called once logged in; without it the page moves on to the account page. */
  onDone?: () => void;
}) {
  const router = useRouter();
  const { user, google } = useAccount();
  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; field?: string } | null>(
    error ? { text: googleErrors[error] ?? "Something went wrong." } : null,
  );
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (!user) return;
    if (onDone) onDone();
    else router.replace("/account");
  }, [user, router, onDone]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    setBusy(true);
    setMsg(null);
    const action = mode === "code" ? "code" : mode;
    const d = await accountApi<{ step?: string; token?: string }>(action, {
      ...f,
      email: f.email ?? email,
      token,
    });
    setBusy(false);
    if (!d.ok)
      return setMsg({
        text: d.error ?? "Something went wrong.",
        field: d.field,
      });
    if (d.step === "code" || d.step === "reset") {
      setEmail(f.email ?? email);
      setToken(d.token ?? "");
      setMode(d.step === "code" ? "code" : "reset");
      setMsg({ text: `We emailed a 6-digit code to ${f.email ?? email}.` });
    }
  }

  const err = (field: string) =>
    msg?.field === field ? (
      <p className="mt-1 text-xs text-red-600">{msg.text}</p>
    ) : null;
  const tabs = mode === "login" || mode === "signup";

  return (
    <div className="card mx-auto max-w-md p-6 sm:p-8">
      {tabs && (
        <div className="mb-6 grid grid-cols-2 rounded-full bg-cream p-1 text-sm font-semibold">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setMsg(null);
              }}
              className={`rounded-full py-2 ${mode === m ? "bg-white shadow-card" : "text-muted"}`}
            >
              {m === "login" ? "Log in" : "Create account"}
            </button>
          ))}
        </div>
      )}
      {mode === "code" && (
        <h2 className="mb-4 font-serif text-2xl">Check your email</h2>
      )}
      {mode === "forgot" && (
        <h2 className="mb-4 font-serif text-2xl">Forgot your password?</h2>
      )}
      {mode === "reset" && (
        <h2 className="mb-4 font-serif text-2xl">Set a new password</h2>
      )}

      <form onSubmit={submit} className="space-y-4" key={mode}>
        {mode === "signup" && (
          <label className="block">
            <span className="label">Full name</span>
            <input name="name" required autoComplete="name" className="field" />
            {err("name")}
          </label>
        )}
        {(mode === "login" || mode === "signup" || mode === "forgot") && (
          <label className="block">
            <span className="label">Email</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={email}
              className="field"
            />
            {err("email")}
          </label>
        )}
        {mode === "signup" && (
          <label className="block">
            <span className="label">Mobile number (optional)</span>
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              className="field"
              placeholder="+91 98200 12345"
            />
            {err("phone")}
          </label>
        )}
        {mode === "signup" && (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="whatsapp" defaultChecked className="mt-0.5 accent-gold" />
            <span>
              Send me updates on WhatsApp: site visits, offers and new homes. Reply STOP any time.
            </span>
          </label>
        )}
        {(mode === "login" || mode === "signup") && (
          <label className="block">
            <span className="label">Password</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              className="field"
            />
            {mode === "signup" && (
              <span className="mt-1 block text-xs text-muted">
                At least 8 characters.
              </span>
            )}
            {err("password")}
          </label>
        )}
        {(mode === "code" || mode === "reset") && (
          <label className="block">
            <span className="label">6-digit code</span>
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,7}"
              required
              className="field tracking-[0.4em]"
            />
            {err("code")}
          </label>
        )}
        {mode === "reset" && (
          <label className="block">
            <span className="label">New password</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="field"
            />
            {err("password")}
          </label>
        )}

        {msg && !msg.field && (
          <p
            className={`text-sm ${msg.text.startsWith("We emailed") ? "text-success" : "text-red-600"}`}
            role="status"
          >
            {msg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn btn-primary w-full"
        >
          {busy
            ? "Please wait…"
            : {
                login: "Log in",
                signup: "Create account",
                forgot: "Email me a code",
                code: "Confirm",
                reset: "Save new password",
              }[mode]}
        </button>
      </form>

      {tabs && google && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          {/* A plain link on purpose: the Google route needs a full browser request. */}
          <a
            href={
              next
                ? `/api/account/google?next=${encodeURIComponent(next)}`
                : "/api/account/google"
            }
            className="btn btn-outline w-full"
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z"
              />
            </svg>
            Continue with Google
          </a>
        </>
      )}

      <div className="mt-5 text-center text-sm text-muted">
        {mode === "login" && (
          <button
            type="button"
            className="hover:text-ink"
            onClick={() => {
              setMode("forgot");
              setMsg(null);
            }}
          >
            Forgot your password?
          </button>
        )}
        {(mode === "code" || mode === "forgot" || mode === "reset") && (
          <button
            type="button"
            className="hover:text-ink"
            onClick={() => {
              setMode("login");
              setMsg(null);
            }}
          >
            Back to log in
          </button>
        )}
      </div>
      {mode === "signup" && (
        <p className="mt-4 text-center text-xs text-muted">
          By creating an account you agree to be contacted about your enquiries.
          See our{" "}
          <Link href="/contact" className="underline">
            contact page
          </Link>{" "}
          for how to reach us.
        </p>
      )}
    </div>
  );
}
