import { cookies } from "next/headers";
import { sendCode } from "@/lib/leads";
import { newCode } from "@/lib/otp";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  change,
  sessionToken,
  userFromToken,
  type User,
} from "@/lib/users";

/** The signed-in user for this request, if any. */
export async function currentUser() {
  return userFromToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function startSession(u: User) {
  const fresh = await change((db) => {
    const x = db.users.find((y) => y.id === u.id);
    if (x) x.lastLogin = new Date().toISOString();
    return x ?? u;
  });
  (await cookies()).set(SESSION_COOKIE, sessionToken(fresh), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function endSession() {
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
export async function emailCode(email: string, why: keyof typeof intros) {
  const { code, token } = newCode(email);
  const sent = await sendCode(email, code, intros[why]).catch((e) => {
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
