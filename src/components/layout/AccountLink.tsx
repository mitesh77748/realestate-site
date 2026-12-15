"use client";

/* eslint-disable @next/next/no-img-element -- profile photos come from our own upload route */
import Link from "next/link";
import { useEffect } from "react";
import { Bell, UserRound } from "lucide-react";
import { loadAccount, useAccount } from "@/lib/account-client";

/** Bell with unread notifications, then the account button (photo or initials). */
export function AccountLink() {
  const { user, loading, unread } = useAccount();

  useEffect(() => {
    if (!user) return;
    // Check for new notifications every minute while the page is open.
    const t = setInterval(
      () => document.visibilityState === "visible" && loadAccount(true),
      60_000,
    );
    return () => clearInterval(t);
  }, [user]);

  if (loading) return <span className="size-10" aria-hidden />;
  if (!user)
    return (
      <Link
        href="/account/login"
        className="grid size-10 place-items-center rounded-full border border-line hover:border-ink/30"
        aria-label="Log in or sign up"
      >
        <UserRound className="size-[18px]" />
      </Link>
    );
  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <>
      <Link
        href="/account/notifications"
        className="relative grid size-10 place-items-center rounded-full border border-line hover:border-ink/30"
        aria-label={`Notifications (${unread} unread)`}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span
            key={unread}
            className="absolute -top-1 -right-1 grid h-5 min-w-5 animate-[pop_.3s_ease-out] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
      <Link
        href="/account"
        className="grid size-10 place-items-center overflow-hidden rounded-full bg-ink text-xs font-bold text-white"
        aria-label={`Your account (${user.name})`}
        title={user.name}
      >
        {user.photo ? (
          <img src={user.photo} alt="" className="size-full object-cover" />
        ) : (
          initials
        )}
      </Link>
    </>
  );
}
