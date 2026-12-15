"use client";

import { useEffect } from "react";
import { useAccount } from "@/lib/account-client";

/** Remembers a logged-in member's search (kept 60 days) so we can tell them about new matching homes. */
export function SearchRecorder({ query }: { query: string }) {
  const { user } = useAccount();
  useEffect(() => {
    if (!user || !query) return;
    const t = setTimeout(() => {
      fetch("/api/deals/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      }).catch(() => undefined);
    }, 1500);
    return () => clearTimeout(t);
  }, [user, query]);
  return null;
}
