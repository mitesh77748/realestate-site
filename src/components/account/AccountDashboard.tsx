"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  CalendarCheck,
  FileText,
  Handshake,
  Building2,
  Download,
  Heart,
  LayoutDashboard,
  LineChart,
  LogOut,
  MessageSquare,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { accountApi, setUser, useAccount } from "@/lib/account-client";
import { setSaved } from "@/lib/favorites";
import { setSearches } from "@/lib/saved-searches";
import { setTracked } from "@/lib/tracked";
import { formatDate } from "@/lib/format";
import {
  Devices,
  MyDeals,
  MyDocuments,
  ProfilePhoto,
} from "@/components/account/AccountExtras";

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Heart;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-6">
      <h2 className="flex items-center gap-2 font-serif text-xl">
        <Icon className="size-5 text-gold" />
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Notice line under a form: green when it worked, red when it didn't. */
function Note({ n }: { n: { ok: boolean; text: string } | null }) {
  return n ? (
    <p
      role="status"
      className={`mt-2 text-sm ${n.ok ? "text-success" : "text-red-600"}`}
    >
      {n.text}
    </p>
  ) : null;
}

export function AccountDashboard() {
  const router = useRouter();
  const { user, loading } = useAccount();
  const [profileNote, setProfileNote] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [pwNote, setPwNote] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [secNote, setSecNote] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [delNote, setDelNote] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/account/login");
  }, [loading, user, router]);

  if (!user) return <div className="card h-96 animate-pulse bg-cream" />;

  const form = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
  };

  async function logout() {
    await accountApi("logout");
    setUser(null);
    // Signed out: this device keeps nothing from the account.
    setSaved([]);
    setSearches([]);
    setTracked([]);
    router.push("/");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div className="space-y-6">
        <section className="card flex items-center justify-between gap-4 p-6">
          <div>
            <p className="font-serif text-2xl">
              Hello, {user.name.split(" ")[0]}
            </p>
            <p className="text-sm text-muted">
              {user.email} · member since{" "}
              {formatDate(user.createdAt.slice(0, 10))}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/account/notifications" className="btn btn-outline">
              <Bell className="size-4" />
              Notifications
            </Link>
            <button type="button" onClick={logout} className="btn btn-outline">
              <LogOut className="size-4" />
              Log out
            </button>
          </div>
        </section>

        <Section title="Your activity" icon={Heart}>
          <ul className="grid grid-cols-3 gap-3 text-center">
            {[
              [user.saved.length, "Saved homes", "/saved", Heart],
              [
                user.searches.length,
                "Saved searches",
                "/saved#searches",
                Search,
              ],
              [
                user.tracked.length,
                "Tracked values",
                "/saved#tracked",
                LineChart,
              ],
            ].map(([n, label, href, Icon]) => {
              const I = Icon as typeof Heart;
              return (
                <li key={label as string}>
                  <Link
                    href={href as string}
                    className="block rounded-xl bg-cream p-4 hover:bg-sand"
                  >
                    <I className="mx-auto size-5 text-gold" />
                    <p className="mt-1 text-2xl font-bold">{n as number}</p>
                    <p className="text-xs text-muted">{label as string}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-muted">
            Saved on any device where you&apos;re logged in.
          </p>
        </Section>

        <Section title="My visits and bookings" icon={CalendarCheck}>
          <p className="text-sm text-muted">
            See your site visits, change their time, and follow every step of a
            home you&apos;re booking: token, agreement, loan, registration and
            keys.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/account/homes" className="btn btn-primary">
              Open my visits and bookings
            </Link>
            {(user.role === "staff" || user.role === "admin") && (
              <Link href="/staff" className="btn btn-outline">
                <LayoutDashboard className="size-4" />
                Team workspace
              </Link>
            )}
          </div>
        </Section>

        <Section title="Sell or rent out" icon={Building2}>
          <p className="text-sm text-muted">
            Post your flat, house, plot or shop for free. Our team checks it and
            brings you buyers or tenants.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/account/listings" className="btn btn-primary">
              My listings
            </Link>
            <Link href="/valuation" className="btn btn-outline">
              What is my home worth?
            </Link>
            {user.role === "admin" && (
              <Link href="/admin" className="btn btn-outline">
                <LayoutDashboard className="size-4" />
                Team dashboard
              </Link>
            )}
          </div>
        </Section>

        <div id="deals" className="scroll-mt-28">
          <Section title="Offers and applications" icon={Handshake}>
            <MyDeals />
          </Section>
        </div>

        <Section title="Documents" icon={FileText}>
          <MyDocuments />
        </Section>

        <Section title="Your enquiries" icon={MessageSquare}>
          {user.enquiries.length === 0 ? (
            <p className="text-sm text-muted">
              No enquiries yet. When you book a site visit or ask about a home
              with this email, it shows up here.
            </p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {user.enquiries.map((q) => (
                <li key={q.ref} className="flex justify-between gap-3 py-2.5">
                  <span>
                    <span className="font-semibold">{q.ref}</span> · {q.topic} ·{" "}
                    {q.about}
                  </span>
                  <span className="shrink-0 text-muted">
                    {formatDate(q.at.slice(0, 10))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="space-y-6">
        <Section title="Profile" icon={MessageSquare}>
          <div className="mb-5">
            <ProfilePhoto user={user} />
          </div>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              const f = form(e);
              const d = await accountApi("profile", {
                name: f.name,
                phone: f.phone,
                alerts: f.alerts === "on",
                whatsapp: f.whatsapp === "on",
              });
              setProfileNote(
                d.ok
                  ? { ok: true, text: "Saved." }
                  : { ok: false, text: d.error ?? "Could not save." },
              );
            }}
          >
            <label className="block">
              <span className="label">Full name</span>
              <input name="name" defaultValue={user.name} className="field" />
            </label>
            <label className="block">
              <span className="label">Mobile number</span>
              <input
                name="phone"
                type="tel"
                defaultValue={user.phone}
                className="field"
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="alerts"
                defaultChecked={user.alerts}
                className="accent-gold"
              />{" "}
              Email me about new homes for my searches and reminders about my saved homes
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="whatsapp"
                defaultChecked={user.whatsapp}
                className="accent-gold"
              />{" "}
              Send me updates on WhatsApp too: site visits, offers and new homes (needs a mobile number)
            </label>
            <button className="btn btn-primary">Save profile</button>
            <Note n={profileNote} />
          </form>
        </Section>

        <Section title="Security" icon={ShieldCheck}>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              const f = form(e);
              const d = await accountApi("password", f);
              setPwNote(
                d.ok
                  ? {
                      ok: true,
                      text: "Password changed. Other devices were signed out.",
                    }
                  : { ok: false, text: d.error ?? "Could not change it." },
              );
              if (d.ok) (e.target as HTMLFormElement).reset();
            }}
          >
            {user.hasPassword && (
              <label className="block">
                <span className="label">Current password</span>
                <input
                  name="current"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="field"
                />
              </label>
            )}
            <label className="block">
              <span className="label">
                {user.hasPassword ? "New password" : "Set a password"}
              </span>
              <input
                name="next"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                className="field"
              />
            </label>
            <button className="btn btn-outline">
              {user.hasPassword ? "Change password" : "Set password"}
            </button>
            <Note n={pwNote} />
          </form>
          <div className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 accent-gold"
                checked={user.twoStep}
                onChange={async (e) => {
                  const d = await accountApi("two-step", {
                    on: e.target.checked,
                  });
                  setSecNote(
                    d.ok
                      ? {
                          ok: true,
                          text: e.target.checked
                            ? "Two-step login is on: we'll email a code each time you log in with your password."
                            : "Two-step login is off.",
                        }
                      : { ok: false, text: d.error ?? "" },
                  );
                }}
              />
              <span>
                <span className="font-semibold">Two-step login.</span> After
                your password, enter a code we email you.
              </span>
            </label>
            <button
              type="button"
              className="font-semibold text-ink underline"
              onClick={async () => {
                const d = await accountApi("logout-all");
                setSecNote(
                  d.ok
                    ? { ok: true, text: "Signed out on every other device." }
                    : { ok: false, text: d.error ?? "" },
                );
              }}
            >
              Sign out on all other devices
            </button>
            <Note n={secNote} />
            <div className="border-t border-line pt-4">
              <p className="mb-1 font-semibold">Where you&apos;re signed in</p>
              <Devices />
            </div>
          </div>
        </Section>

        <Section title="Your data" icon={Download}>
          <div className="flex flex-wrap gap-2">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- API route, needs a full browser request */}
            <a href="/api/account/export" className="btn btn-outline">
              <Download className="size-4" />
              Download my data
            </a>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="btn btn-outline text-red-600"
              >
                <Trash2 className="size-4" />
                Delete my account
              </button>
            ) : null}
          </div>
          {confirmDelete && (
            <form
              className="mt-4 space-y-3 rounded-xl border border-red-200 bg-red-50 p-4"
              onSubmit={async (e) => {
                const f = form(e);
                const d = await accountApi("delete", f);
                if (!d.ok)
                  return setDelNote({
                    ok: false,
                    text: d.error ?? "Could not delete.",
                  });
                setUser(null);
                router.push("/");
              }}
            >
              <p className="text-sm">
                This deletes your account, saved homes, searches and enquiry
                history for good. It cannot be undone.
              </p>
              {user.hasPassword && (
                <label className="block">
                  <span className="label">Your password</span>
                  <input
                    name="password"
                    type="password"
                    required
                    className="field"
                  />
                </label>
              )}
              <div className="flex gap-2">
                <button className="btn bg-red-600 text-white hover:bg-red-700">
                  Delete for good
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </button>
              </div>
              <Note n={delNote} />
            </form>
          )}
        </Section>
      </div>
    </div>
  );
}
