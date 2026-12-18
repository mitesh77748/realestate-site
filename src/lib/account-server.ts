import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { sendCode } from "@/lib/leads";
import { newCode } from "@/lib/otp";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  change,
  sessionFromToken,
  sessionToken,
  type User,
} from "@/lib/users";

/** The signed-in user and their device for this request, if any. */
export async function currentSession() {
  const found = await sessionFromToken(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (found && Date.now() - Date.parse(found.session.seen) > 5 * 60_000) {
    // Remember when each device was last used (at most every 5 minutes).
    await change((db) => {
      const d = db.users
        .find((y) => y.id === found.user.id)
        ?.sessions?.find((z) => z.id === found.session.id);
      if (d) d.seen = new Date().toISOString();
    });
  }
  return found;
}

export async function currentUser() {
  return (await currentSession())?.user;
}

/** "Chrome on Windows" from the browser's user-agent text. */
export function deviceName(ua: string) {
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Firefox\//.test(ua)
            ? "Firefox"
            : /Safari\//.test(ua)
              ? "Safari"
              : "A browser";
  const os = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iPhone / iPad"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X/.test(ua)
          ? "Mac"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}

/**
 * Signs in on this device. keepOnly: also signs out every other device (after a password change
 * or "sign out everywhere else").
 */
export async function startSession(
  u: User,
  opts: { keepOnly?: boolean; replace?: string } = {},
) {
  const h = await headers();
  const now = new Date().toISOString();
  const sid = randomUUID().slice(0, 16);
  const session = {
    id: sid,
    device: deviceName(h.get("user-agent") ?? ""),
    ip: (
      h.get("x-forwarded-for")?.split(",")[0].trim() || "this network"
    ).slice(0, 45),
    at: now,
    seen: now,
  };
  const fresh = await change((db) => {
    const x = db.users.find((y) => y.id === u.id);
    if (!x) return u;
    x.lastLogin = now;
    const kept = opts.keepOnly
      ? []
      : (x.sessions ?? []).filter((d) => d.id !== opts.replace);
    x.sessions = [session, ...kept].slice(0, 10);
    return x;
  });
  (await cookies()).set(SESSION_COOKIE, sessionToken(fresh, sid), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

/** Signs out this device (and forgets it in the account's device list). */
export async function endSession() {
  const found = await sessionFromToken(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (found)
    await change((db) => {
      const x = db.users.find((y) => y.id === found.user.id);
      if (x)
        x.sessions = (x.sessions ?? []).filter(
          (d) => d.id !== found.session.id,
        );
    });
  (await cookies()).delete(SESSION_COOKIE);
}

const intros = {
  signup:
    "Enter this code on the website to confirm your email and finish creating your account. It works for 10 minutes.",
  login:
    "Enter this code on the website to finish logging in. It works for 10 minutes. If this wasn't you, change your password.",
  reset:
    "Enter this code on the website to set a new password. It works for 10 minutes. If you didn't ask for this, ignore this email.",
} as const;

/** Emails a 6-digit code and returns the signed token the browser sends back with it. */
export async function emailCode(
  email: string,
  why: keyof typeof intros,
  phone?: string,
) {
  const { code, token } = newCode(email);
  const sent = await sendCode(email, code, intros[why], phone).catch((e) => {
    console.error(
      "[account] code email failed:",
      e instanceof Error ? e.message : e,
    );
    return "failed" as const;
  });
  if (sent === "off") {
    // No email service yet (local development): show the code in the server log instead.
    console.info(`[account] ${why} code for ${email}: ${code}`);
    return { token };
  }
  return sent === "sent"
    ? { token }
    : {
        error:
          sent === "limit"
            ? "Too many codes were sent to this email today. Try again tomorrow."
            : "We couldn't email a code just now. Please try again.",
      };
}

/* Simple in-memory limits against password guessing. */
const attempts = new Map<string, number[]>();
export function tooMany(key: string, max = 8, windowMs = 15 * 60_000) {
  const now = Date.now();
  const list = (attempts.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  attempts.set(key, list);
  return list.length > max;
}
