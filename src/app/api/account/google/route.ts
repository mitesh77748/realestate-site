import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

/*
 * "Continue with Google": sends the visitor to Google's sign-in page. Needs GOOGLE_CLIENT_ID and
 * GOOGLE_CLIENT_SECRET from Google Cloud Console (OAuth client, type "Web application"), with
 * https://YOUR-SITE/api/account/google/callback as an authorised redirect URI.
 */
export async function GET(request: Request) {
  const id = process.env.GOOGLE_CLIENT_ID;
  if (!id)
    return NextResponse.redirect(
      new URL("/account/login?error=google-off", request.url),
    );
  const state = randomBytes(16).toString("base64url");
  (await cookies()).set("aurelia_google_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  // Only paths on this site, never another address.
  const next = new URL(request.url).searchParams.get("next") ?? "";
  if (next.startsWith("/") && !next.startsWith("//") && !next.includes("\\"))
    (await cookies()).set("aurelia_google_next", next.slice(0, 300), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: id,
    redirect_uri: new URL(
      "/api/account/google/callback",
      request.url,
    ).toString(),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  return NextResponse.redirect(url);
}
