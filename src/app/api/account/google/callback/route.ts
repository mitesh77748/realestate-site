import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { startSession } from "@/lib/account-server";
import { change, newUser } from "@/lib/users";

/** Google sends the visitor back here with a one-time code, which we swap for their identity. */
export async function GET(request: Request) {
  const back = (q: string) =>
    NextResponse.redirect(new URL(`/account/login?error=${q}`, request.url));
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const state = jar.get("aurelia_google_state")?.value;
  jar.delete("aurelia_google_state");
  const nextPath = jar.get("aurelia_google_next")?.value ?? "";
  jar.delete("aurelia_google_next");
  if (!state || params.get("state") !== state || !params.get("code"))
    return back("google-failed");

  const id = process.env.GOOGLE_CLIENT_ID!;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.get("code")!,
      client_id: id,
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: new URL(
        "/api/account/google/callback",
        request.url,
      ).toString(),
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);
  const data = (await res?.json().catch(() => ({}))) as { id_token?: string };
  if (!res?.ok || !data.id_token) return back("google-failed");

  // The token came straight from Google over HTTPS, so its contents can be read without re-checking the signature.
  const claims = JSON.parse(
    Buffer.from(data.id_token.split(".")[1], "base64url").toString(),
  ) as {
    aud?: string;
    iss?: string;
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    exp?: number;
  };
  if (
    claims.aud !== id ||
    !["accounts.google.com", "https://accounts.google.com"].includes(
      claims.iss ?? "",
    ) ||
    !claims.sub ||
    !claims.email ||
    !claims.email_verified ||
    (claims.exp ?? 0) * 1000 < Date.now()
  )
    return back("google-failed");

  const email = claims.email.toLowerCase();
  const user = await change((db) => {
    let u =
      db.users.find((x) => x.google === claims.sub) ??
      db.users.find((x) => x.email === email);
    if (!u) {
      u = newUser({
        name: claims.name || email.split("@")[0],
        email,
        phone: "",
        password: "",
      });
      db.users.push(u);
    }
    u.google = claims.sub;
    u.verified = true;
    return u;
  });
  await startSession(user);
  const target =
    nextPath.startsWith("/") &&
    !nextPath.startsWith("//") &&
    !nextPath.includes("\\")
      ? nextPath
      : "/account";
  return NextResponse.redirect(new URL(target, request.url));
}
