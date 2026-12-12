"use client";

import { useEffect, useRef } from "react";
import { loadAccount, accountApi, useAccount } from "@/lib/account-client";
import { readSaved, setSaved, useSaved } from "@/lib/favorites";
import {
  readSearches,
  setSearches,
  useSavedSearches,
} from "@/lib/saved-searches";
import { readTracked, setTracked, useTracked } from "@/lib/tracked";

/**
 * Keeps saved homes, saved searches and tracked homes in the account when someone is logged in:
 * the first time on a device the lists are merged, after that every change is copied up.
 */
export function AccountSync() {
  const { user } = useAccount();
  const saved = useSaved();
  const searches = useSavedSearches();
  const tracked = useTracked();
  const merged = useRef<string | null>(null);

  useEffect(() => {
    loadAccount();
  }, []);

  useEffect(() => {
    if (!user) {
      merged.current = null;
      return;
    }
    if (merged.current === user.email) return;
    merged.current = user.email;
    accountApi<{
      user?: { saved: string[]; searches: never[]; tracked: never[] };
    }>("sync", {
      mode: "merge",
      saved: readSaved(),
      searches: readSearches(),
      tracked: readTracked(),
    }).then((d) => {
      if (!d.ok || !d.user) return;
      setSaved(d.user.saved);
      setSearches(d.user.searches);
      setTracked(d.user.tracked);
    });
  }, [user]);

  useEffect(() => {
    if (!user || merged.current !== user.email) return;
    const t = setTimeout(() => {
      const same =
        JSON.stringify([user.saved, user.searches, user.tracked]) ===
        JSON.stringify([saved, searches, tracked]);
      if (!same)
        accountApi("sync", { mode: "replace", saved, searches, tracked });
    }, 800);
    return () => clearTimeout(t);
  }, [user, saved, searches, tracked]);

  return null;
}
