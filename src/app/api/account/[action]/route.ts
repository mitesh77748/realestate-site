import { noteSaved } from "@/lib/saved-reminders";
import { heartReminders } from "@/lib/wa-automations";
import { NextResponse } from "next/server";
import { checkCode } from "@/lib/otp";
import { checkEmail, checkPhone, formatPhone } from "@/lib/verify";
import { dropNotices, log, markRead, noticesFor } from "@/lib/events";
import { flagOn, getFlags } from "@/lib/flags";
import { deletePhoto, savePhoto } from "@/lib/listings";
import {
  currentSession,
  currentUser,
  emailCode,
  endSession,
  startSession,
  tooMany,
} from "@/lib/account-server";
import {
  change,
  checkPassword,
  findByEmail,
  hashPassword,
  newUser,
  publicUser,
  weakPassword,
  type SavedSearch,
  type Tracked,
} from "@/lib/users";

/*
 * Account API used by the /account pages. Every change is a JSON POST from this site (checked with
 * the Origin header); the session lives in an http-only cookie.
 */

type Body = Record<string, unknown>;
const ok = (data: object = {}) => NextResponse.json({ ok: true, ...data });
const fail = (error: string, status = 400, field?: string) =>
  NextResponse.json({ ok: false, error, field }, { status });
const str = (b: Body, k: string, max = 200) =>
  typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) : "";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/account/[action]">,
) {
  const { action } = await ctx.params;
  const u = await currentUser();
  if (action === "me") {
    const flags = await getFlags();
    return ok({
      user: u ? publicUser(u) : null,
      unread: u ? (await noticesFor(u.id)).filter((n) => !n.read).length : 0,
      google: Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      ),
      flags,
    });
  }
  if (action === "notifications") {
    if (!u) return fail("Please log in.", 401);
    return ok({ notices: await noticesFor(u.id) });
  }
  if (action === "sessions") {
    const cur = await currentSession();
    if (!cur) return fail("Please log in.", 401);
    return ok({
      sessions: (cur.user.sessions ?? []).map((d) => ({
        id: d.id,
        device: d.device,
        at: d.at,
        seen: d.seen,
        current: d.id === cur.session.id,
      })),
    });
  }
  if (action === "export") {
    if (!u) return fail("Please log in.", 401);
    const { password: _pw, sessionVersion: _v, sessions, ...data } = u;
    void sessions;
    void _pw;
    void _v;
    return new NextResponse(
      JSON.stringify(
        { exportedAt: new Date().toISOString(), account: data },
        null,
        2,
      ),
      {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="aurelia-my-data.json"`,
        },
      },
    );
  }
  return fail("Not found", 404);
}

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/account/[action]">,
) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host)
    return fail("Bad origin", 403);
  const { action } = await ctx.params;
  if (action === "avatar") {
    const me = await currentUser();
    if (!me) return fail("Please log in.", 401);
    if (tooMany(`avatar:${me.id}`, 20, 60 * 60_000))
      return fail("Too many uploads. Try again later.", 429);
    const file = (await request.formData().catch(() => undefined))?.get("file");
    if (!(file instanceof File)) return fail("Choose a photo.");
    if (file.size > 3 * 1024 * 1024) return fail("Use a photo under 3 MB.");
    const saved = await savePhoto(file);
    if ("error" in saved) return fail(saved.error!);
    const old = me.photo;
    const u = await change((db) => {
      const x = db.users.find((y) => y.id === me.id)!;
      x.photo = saved.name;
      return x;
    });
    if (old) await deletePhoto(old);
    return ok({ user: publicUser(u) });
  }
  const b = ((await request.json().catch(() => ({}))) ?? {}) as Body;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const email = str(b, "email").toLowerCase();

  switch (action) {
    case "signup": {
      if (!(await flagOn("signups")))
        return fail(
          "New accounts are paused for now. Please call us instead.",
          403,
        );
      if (tooMany(`signup:${ip}`, 10, 60 * 60_000))
        return fail("Too many sign-ups from here. Try again later.", 429);
      const name = str(b, "name", 80);
      const password = typeof b.password === "string" ? b.password : "";
      if (name.length < 2) return fail("Please enter your name.", 400, "name");
      const e = await checkEmail(email);
      if (e) return fail(e, 400, "email");
      const phone = str(b, "phone", 30);
      if (phone) {
        const p = checkPhone(phone);
        if (p) return fail(p, 400, "phone");
      }
      const weak = weakPassword(password, email);
      if (weak) return fail(weak, 400, "password");
      const existing = await findByEmail(email);
      if (existing?.verified)
        return fail(
          "There is already an account with this email. Log in instead.",
          409,
          "email",
        );
      await change((db) => {
        db.users = db.users.filter((x) => x.email !== email);
        db.users.push(
          newUser({
            name,
            email,
            phone: phone ? formatPhone(phone) : "",
            password: hashPassword(password),
            whatsapp: Boolean(phone) && (b.whatsapp === "on" || b.whatsapp === true),
          }),
        );
      });
      const sent = await emailCode(
        email,
        "signup",
        b.whatsapp === "on" || b.whatsapp === true ? phone : undefined,
      );
      return "error" in sent
        ? fail(sent.error!, 502)
        : ok({ step: "code", token: sent.token });
    }

    case "login": {
      if (tooMany(`login:${email}`) || tooMany(`login-ip:${ip}`, 30))
        return fail("Too many tries. Wait 15 minutes and try again.", 429);
      const u = await findByEmail(email);
      const password = typeof b.password === "string" ? b.password : "";
      if (!u || !u.password || !checkPassword(password, u.password))
        return fail("Email or password is not right.", 401);
      if (!u.verified || u.twoStep) {
        const sent = await emailCode(
          email,
          u.verified ? "login" : "signup",
          u.whatsapp ? u.phone : undefined,
        );
        return "error" in sent
          ? fail(sent.error!, 502)
          : ok({ step: "code", token: sent.token });
      }
      await startSession(u);
      await log(u.name, "logged in");
      return ok({ user: publicUser(u) });
    }

    case "code": {
      if (tooMany(`code:${email}`, 10))
        return fail("Too many tries. Ask for a new code later.", 429);
      const r = checkCode(
        str(b, "token", 2000),
        email,
        str(b, "code", 10).replace(/\D/g, ""),
      );
      if (r !== "ok")
        return fail(
          r === "expired"
            ? "That code expired. Log in again for a new one."
            : "That code is not right.",
          400,
          "code",
        );
      const wasNew = !(await findByEmail(email))?.verified;
      const u = await change((db) => {
        const x = db.users.find((y) => y.email === email);
        if (x) x.verified = true;
        return x;
      });
      if (!u) return fail("Account not found.", 404);
      await startSession(u);
      await log(
        u.name,
        wasNew ? `created an account (${u.email})` : "logged in with a code",
      );
      return ok({ user: publicUser(u) });
    }

    case "forgot": {
      if (tooMany(`forgot:${email}`, 5, 60 * 60_000))
        return fail("Too many requests. Try again later.", 429);
      const u = await findByEmail(email);
      // Same answer whether or not the account exists, so nobody can test which emails have one.
      if (!u) return ok({ step: "reset", token: "" });
      const sent = await emailCode(email, "reset");
      return "error" in sent
        ? fail(sent.error!, 502)
        : ok({ step: "reset", token: sent.token });
    }

    case "reset": {
      if (tooMany(`code:${email}`, 10))
        return fail("Too many tries. Ask for a new code later.", 429);
      const password = typeof b.password === "string" ? b.password : "";
      const weak = weakPassword(password, email);
      if (weak) return fail(weak, 400, "password");
      const r = checkCode(
        str(b, "token", 2000),
        email,
        str(b, "code", 10).replace(/\D/g, ""),
      );
      if (r !== "ok")
        return fail(
          r === "expired"
            ? "That code expired. Ask for a new one."
            : "That code is not right.",
          400,
          "code",
        );
      const u = await change((db) => {
        const x = db.users.find((y) => y.email === email);
        if (x) {
          x.password = hashPassword(password);
          x.verified = true;
          x.sessionVersion++;
        }
        return x;
      });
      if (!u) return fail("Account not found.", 404);
      await startSession(u, { keepOnly: true });
      await log(u.name, "reset their password", "warn");
      return ok({ user: publicUser(u) });
    }

    case "logout":
      await endSession();
      return ok();
  }

  // Everything below needs a signed-in user.
  const cur = await currentSession();
  const me = cur?.user;
  if (!cur || !me) return fail("Please log in.", 401);

  switch (action) {
    case "revoke": {
      const id = str(b, "id", 40);
      if (id === cur.session.id) {
        await endSession();
        return ok({ signedOut: true });
      }
      await change((db) => {
        const x = db.users.find((y) => y.id === me.id)!;
        x.sessions = (x.sessions ?? []).filter((d) => d.id !== id);
      });
      return ok();
    }

    case "notifications-read":
      await markRead(me.id, str(b, "id", 40) || undefined);
      return ok();

    case "profile": {
      const name = str(b, "name", 80);
      const phone = str(b, "phone", 30);
      if (name.length < 2) return fail("Please enter your name.", 400, "name");
      if (phone) {
        const p = checkPhone(phone);
        if (p) return fail(p, 400, "phone");
      }
      const u = await change((db) => {
        const x = db.users.find((y) => y.id === me.id)!;
        x.name = name;
        x.phone = phone ? formatPhone(phone) : "";
        x.alerts = b.alerts !== false;
        x.whatsapp = Boolean(x.phone) && b.whatsapp === true;
        return x;
      });
      return ok({ user: publicUser(u) });
    }

    case "password": {
      const next = typeof b.next === "string" ? b.next : "";
      if (
        me.password &&
        !checkPassword(
          typeof b.current === "string" ? b.current : "",
          me.password,
        )
      )
        return fail("Your current password is not right.", 400, "current");
      const weak = weakPassword(next, me.email);
      if (weak) return fail(weak, 400, "next");
      const u = await change((db) => {
        const x = db.users.find((y) => y.id === me.id)!;
        x.password = hashPassword(next);
        x.sessionVersion++;
        return x;
      });
      await startSession(u, { keepOnly: true });
      await log(u.name, "changed their password");
      return ok({ user: publicUser(u) });
    }

    case "two-step": {
      const u = await change((db) => {
        const x = db.users.find((y) => y.id === me.id)!;
        x.twoStep = b.on === true;
        return x;
      });
      return ok({ user: publicUser(u) });
    }

    case "logout-all": {
      const u = await change((db) => {
        const x = db.users.find((y) => y.id === me.id)!;
        x.sessionVersion++;
        return x;
      });
      await startSession(u, { keepOnly: true });
      return ok();
    }

    case "sync": {
      // "merge" (first time on a device) joins this browser's lists with the account's;
      // "replace" (after each change) makes the account match this browser.
      const saved = Array.isArray(b.saved)
        ? b.saved
            .filter((s): s is string => typeof s === "string")
            .slice(0, 200)
        : [];
      const searches = Array.isArray(b.searches)
        ? (b.searches as SavedSearch[])
            .filter(
              (s) => s && typeof s.query === "string" && Array.isArray(s.seen),
            )
            .slice(0, 10)
        : [];
      const tracked = Array.isArray(b.tracked)
        ? (b.tracked as Tracked[])
            .filter(
              (t) =>
                t && typeof t.value === "number" && typeof t.label === "string",
            )
            .slice(0, 10)
        : [];
      const replace = b.mode === "replace";
      const u = await change((db) => {
        const x = db.users.find((y) => y.id === me.id)!;
        x.saved = replace ? saved : [...new Set([...x.saved, ...saved])];
        x.searches = replace
          ? searches
          : [
              ...new Map(
                [...x.searches, ...searches].map((s) => [s.query, s]),
              ).values(),
            ].slice(0, 10);
        x.tracked = replace
          ? tracked
          : [
              ...new Map(
                [...x.tracked, ...tracked].map((t) => [t.id, t]),
              ).values(),
            ].slice(0, 10);
        return x;
      });
      const hearted = await noteSaved(u.id, u.saved).catch((e) => {
        console.error("[saved] could not note saved homes:", e);
        return [];
      });
      // Only for homes hearted now, not for the first sync of an old list from another device.
      if (replace) await heartReminders(u, hearted);
      return ok({ user: publicUser(u) });
    }

    case "delete": {
      if (
        me.password &&
        !checkPassword(
          typeof b.password === "string" ? b.password : "",
          me.password,
        )
      )
        return fail("Your password is not right.", 400, "password");
      await endSession();
      await change((db) => {
        db.users = db.users.filter((y) => y.id !== me.id);
      });
      await dropNotices(me.id);
      if (me.photo) await deletePhoto(me.photo);
      await log(me.name, "deleted their account", "warn");
      return ok();
    }
  }
  return fail("Not found", 404);
}
