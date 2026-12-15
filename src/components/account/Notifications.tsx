"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { setUnread, useAccount } from "@/lib/account-client";

type Notice = {
  id: string;
  text: string;
  href?: string;
  at: string;
  read: boolean;
};

const ago = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

export function Notifications() {
  const router = useRouter();
  const { user, loading } = useAccount();
  const [list, setList] = useState<Notice[] | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/account/login");
    if (user)
      fetch("/api/account/notifications")
        .then((r) => r.json())
        .then((d) => setList(d.notices ?? []));
  }, [loading, user, router]);

  async function read(id?: string) {
    await fetch("/api/account/notifications-read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setList(
      (l) =>
        l?.map((n) => (!id || n.id === id ? { ...n, read: true } : n)) ?? null,
    );
    setUnread(
      id ? Math.max(0, (list?.filter((n) => !n.read).length ?? 1) - 1) : 0,
    );
  }

  if (!list) return <div className="card h-64 animate-pulse bg-cream" />;
  const unread = list.filter((n) => !n.read).length;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted">
          {unread ? `${unread} unread` : "You're all caught up."}
        </p>
        {unread > 0 && (
          <button
            type="button"
            onClick={() => read()}
            className="btn btn-outline btn-sm"
          >
            <CheckCheck className="size-3.5" />
            Mark all as read
          </button>
        )}
      </div>
      {list.length === 0 ? (
        <div className="card p-10 text-center">
          <Bell className="mx-auto size-8 text-gold" />
          <p className="mt-3 font-serif text-2xl">No notifications yet</p>
          <p className="mt-1 text-sm text-muted">
            Offer answers, application updates and new homes matching your
            searches appear here.
          </p>
        </div>
      ) : (
        <ul className="card divide-y divide-line">
          {list.map((n) => (
            <li
              key={n.id}
              className={`flex items-start gap-3 p-4 ${n.read ? "" : "bg-cream/60"}`}
            >
              <span
                className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-gold"}`}
              />
              <div className="min-w-0 flex-1">
                {n.href ? (
                  <Link
                    href={n.href}
                    onClick={() => !n.read && read(n.id)}
                    className="font-medium hover:underline"
                  >
                    {n.text}
                  </Link>
                ) : (
                  <p className="font-medium">{n.text}</p>
                )}
                <p className="text-xs text-muted">{ago(n.at)}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => read(n.id)}
                  className="text-xs font-semibold text-muted hover:text-ink"
                >
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
