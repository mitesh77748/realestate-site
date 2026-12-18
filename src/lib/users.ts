import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/*
 * Website accounts, kept in a JSON file (USERS_FILE, default .data/users.json). Fine for one
 * server; for several servers or serverless hosting move this to a database. Passwords are stored
 * only as scrypt hashes.
 */

const FILE = path.resolve(
  /*turbopackIgnore: true*/ process.env.USERS_FILE || ".data/users.json",
);

export type Enquiry = { ref: string; topic: string; about: string; at: string };
export type SavedSearch = {
  id: string;
  query: string;
  label: string;
  savedAt: string;
  seen: string[];
};
export type Tracked = {
  id: string;
  label: string;
  input: unknown;
  value: number;
  at: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** "scrypt:salt:hash", or "" for Google-only accounts. */
  password: string;
  google?: string;
  verified: boolean;
  twoStep: boolean;
  role: "member" | "owner" | "staff" | "admin";
  /** Raised to sign out every device. */
  sessionVersion: number;
  alerts: boolean;
  /** Said yes to updates on WhatsApp (bookings, offers, new homes). Never assumed. */
  whatsapp?: boolean;
  createdAt: string;
  lastLogin?: string;
  saved: string[];
  searches: SavedSearch[];
  tracked: Tracked[];
  enquiries: Enquiry[];
  /** Profile photo file name (served from /api/uploads/). */
  photo?: string;
  /** Signed-in devices. A session cookie only works while its id is listed here. */
  sessions?: Session[];
};

export type Session = {
  id: string;
  device: string;
  ip: string;
  at: string;
  seen: string;
};

type Db = { users: User[] };
let queue = Promise.resolve();

const load = () =>
  readFile(FILE, "utf8").then(
    (s) => JSON.parse(s) as Db,
    () => ({ users: [] }) as Db,
  );

/** Runs one change at a time and saves it, so two requests cannot overwrite each other. */
export function change<T>(fn: (db: Db) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const out = fn(db);
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, JSON.stringify(db, null, 2));
    return out;
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export const allUsers = async () => (await load()).users;
export const findByEmail = async (email: string) =>
  (await load()).users.find((u) => u.email === email.toLowerCase());
export const findById = async (id: string) =>
  (await load()).users.find((u) => u.id === id);

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("base64url");
  return `scrypt:${salt}:${scryptSync(pw, salt, 32).toString("base64url")}`;
}

export function checkPassword(pw: string, stored: string) {
  const [kind, salt, hash] = stored.split(":");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const a = scryptSync(pw, salt, 32);
  const b = Buffer.from(hash, "base64url");
  return a.length === b.length && timingSafeEqual(a, b);
}

const COMMON = new Set([
  "password",
  "password1",
  "12345678",
  "123456789",
  "1234567890",
  "qwerty123",
  "iloveyou",
  "11111111",
  "abcd1234",
  "admin123",
  "welcome1",
  "india123",
]);

/** A message when the password is too weak, otherwise undefined. */
export function weakPassword(pw: string, email = "") {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (pw.length > 200) return "That password is too long.";
  if (COMMON.has(pw.toLowerCase()))
    return "That password is too common. Pick something harder to guess.";
  if (email && pw.toLowerCase().includes(email.split("@")[0].toLowerCase()))
    return "Don't use your email name in the password.";
  if (/^(.)\1+$/.test(pw)) return "Don't repeat one character.";
}

export function newUser(
  fields: Pick<User, "name" | "email" | "phone" | "password"> & Partial<User>,
): User {
  return {
    id: randomUUID(),
    verified: false,
    twoStep: false,
    role: "member",
    sessionVersion: 1,
    alerts: true,
    createdAt: new Date().toISOString(),
    saved: [],
    searches: [],
    tracked: [],
    enquiries: [],
    ...fields,
    email: fields.email.toLowerCase(),
  };
}

/**
 * Team members: role "admin", or a confirmed account whose email is in ADMIN_EMAILS
 * (comma-separated). When ADMIN_EMAILS is empty, the team inbox addresses in LEAD_EMAIL_TO count.
 */
export function isAdmin(u: Pick<User, "email" | "role" | "verified">) {
  if (!u.verified) return false;
  const list = (process.env.ADMIN_EMAILS || process.env.LEAD_EMAIL_TO || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return u.role === "admin" || list.includes(u.email);
}

/** What the browser may see about a user. */
/** Admins and employees ("staff"): they manage site visits, bookings and new projects. */
export function isTeam(u: Pick<User, "email" | "role" | "verified">) {
  return isAdmin(u) || (u.verified && u.role === "staff");
}

export function publicUser(u: User) {
  return {
    name: u.name,
    email: u.email,
    phone: u.phone,
    verified: u.verified,
    twoStep: u.twoStep,
    role: isAdmin(u) ? ("admin" as const) : u.role,
    alerts: u.alerts,
    whatsapp: Boolean(u.whatsapp),
    hasPassword: Boolean(u.password),
    google: Boolean(u.google),
    createdAt: u.createdAt,
    saved: u.saved,
    searches: u.searches,
    tracked: u.tracked,
    enquiries: u.enquiries,
    photo: u.photo ? `/api/uploads/${u.photo}` : "",
  };
}

/* ---- Session cookie: base64url({u, v, x}).signature ---- */

export const SESSION_COOKIE = "aurelia_session";
export const SESSION_DAYS = 30;
/** SESSION_SECRET, or a key made once and kept next to the accounts so logins survive restarts. */
function sessionSecret() {
  const set = process.env.SESSION_SECRET || process.env.OTP_SECRET;
  if (set) return set;
  const file = path.join(path.dirname(FILE), "session-secret");
  try {
    return readFileSync(file, "utf8").trim();
  } catch {
    const key = randomBytes(32).toString("hex");
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, key, { mode: 0o600 });
    return key;
  }
}
const SECRET = sessionSecret();
const sign = (s: string) =>
  createHmac("sha256", SECRET).update(s).digest("base64url");

export function sessionToken(u: User, sid: string) {
  const body = Buffer.from(
    JSON.stringify({
      u: u.id,
      v: u.sessionVersion,
      s: sid,
      x: Date.now() + SESSION_DAYS * 86_400_000,
    }),
  ).toString("base64url");
  return `${body}.${sign(body)}`;
}

/** The account and device a session cookie belongs to, if the cookie is still valid. */
export async function sessionFromToken(token: string | undefined) {
  if (!token) return undefined;
  const [body, sig] = token.split(".");
  if (!body || !sig) return undefined;
  const good = sign(body);
  if (
    sig.length !== good.length ||
    !timingSafeEqual(Buffer.from(sig), Buffer.from(good))
  )
    return undefined;
  try {
    const { u, v, s, x } = JSON.parse(
      Buffer.from(body, "base64url").toString(),
    ) as { u: string; v: number; s: string; x: number };
    if (Date.now() > x) return undefined;
    const user = await findById(u);
    if (!user || user.sessionVersion !== v) return undefined;
    const session = user.sessions?.find((d) => d.id === s);
    return session ? { user, session } : undefined;
  } catch {
    return undefined;
  }
}

export const userFromToken = async (token: string | undefined) =>
  (await sessionFromToken(token))?.user;

/** Adds an enquiry to the history of the account with this email, if there is one. */
export async function recordEnquiry(email: string, e: Enquiry) {
  if (!(await findByEmail(email))) return;
  await change((db) => {
    const u = db.users.find((x) => x.email === email.toLowerCase());
    if (u && !u.enquiries.some((q) => q.ref === e.ref))
      u.enquiries = [e, ...u.enquiries].slice(0, 50);
  });
}
