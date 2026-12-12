import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

/*
 * One-time codes that prove a visitor owns the email they typed. Nothing is stored: the form carries
 * a signed token holding the email, a hash of the code and an expiry time. Set OTP_SECRET in
 * production so tokens survive restarts and work on every server.
 */

const SECRET = process.env.OTP_SECRET || randomBytes(32).toString("hex");
const TTL = 10 * 60_000;
const MAX_TRIES = 5;
const tries = new Map<string, number>();

const sign = (s: string) =>
  createHmac("sha256", SECRET).update(s).digest("base64url");

export function newCode(email: string) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const body = Buffer.from(
    JSON.stringify({
      e: email.toLowerCase(),
      h: sign(`${email.toLowerCase()}:${code}`),
      x: Date.now() + TTL,
    }),
  ).toString("base64url");
  return { code, token: `${body}.${sign(body)}` };
}

export type CodeResult = "ok" | "wrong" | "expired" | "other-email" | "invalid";

export function checkCode(
  token: string,
  email: string,
  code: string,
): CodeResult {
  const [body, mac] = token.split(".");
  if (!body || !mac || !same(mac, sign(body))) return "invalid";
  let t: { e: string; h: string; x: number };
  try {
    t = JSON.parse(Buffer.from(body, "base64url").toString());
  } catch {
    return "invalid";
  }
  if (t.e !== email.toLowerCase()) return "other-email";
  if (Date.now() > t.x) return "expired";
  const n = (tries.get(body) ?? 0) + 1;
  tries.set(body, n);
  // Forget old entries so the map cannot grow without end.
  if (tries.size > 5000) tries.clear();
  if (n > MAX_TRIES) return "expired";
  return same(t.h, sign(`${t.e}:${code}`)) ? "ok" : "wrong";
}

const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
