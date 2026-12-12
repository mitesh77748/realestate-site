"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { useAccount } from "@/lib/account-client";

export function AccountLink() {
  const { user, loading } = useAccount();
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
    <Link
      href="/account"
      className="grid size-10 place-items-center rounded-full bg-ink text-xs font-bold text-white"
      aria-label={`Your account (${user.name})`}
      title={user.name}
    >
      {initials}
    </Link>
  );
}
