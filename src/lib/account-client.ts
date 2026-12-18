"use client";

import { useSyncExternalStore } from "react";

export type AccountUser = {
  name: string;
  email: string;
  phone: string;
  verified: boolean;
  twoStep: boolean;
  role: "member" | "owner" | "staff" | "admin";
  alerts: boolean;
  whatsapp: boolean;
  hasPassword: boolean;
  google: boolean;
  createdAt: string;
  saved: string[];
  searches: {
    id: string;
    query: string;
    label: string;
    savedAt: string;
    seen: string[];
  }[];
  tracked: {
    id: string;
    label: string;
    input: never;
    value: number;
    at: string;
  }[];
  enquiries: { ref: string; topic: string; about: string; at: string }[];
  photo: string;
};

export type SiteFlags = Partial<
  Record<
    | "ownerListings"
    | "offers"
    | "applications"
    | "reports"
    | "documents"
    | "signups",
    boolean
  >
>;

type State = {
  loading: boolean;
  user: AccountUser | null;
  google: boolean;
  unread: number;
  flags: SiteFlags;
};
let state: State = {
  loading: true,
  user: null,
  google: false,
  unread: 0,
  flags: {},
};
const listeners = new Set<() => void>();
const SERVER: State = {
  loading: true,
  user: null,
  google: false,
  unread: 0,
  flags: {},
};

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** The signed-in user (null when logged out), shared by every component. */
export function useAccount() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => SERVER,
  );
}

let loaded: Promise<void> | undefined;
export function loadAccount(force = false) {
  if (!loaded || force)
    loaded = fetch("/api/account/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) =>
        set({
          loading: false,
          user: d.user,
          google: d.google,
          unread: d.unread ?? 0,
          flags: d.flags ?? {},
        }),
      )
      .catch(() => set({ loading: false }));
  return loaded;
}

export const setUser = (user: AccountUser | null) =>
  set({ user, loading: false });

/** Calls the account API. Returns the JSON answer; ok is false with an error message on failure. */
export async function accountApi<T = Record<string, unknown>>(
  action: string,
  body: object = {},
) {
  const r = await fetch(`/api/account/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const d = (await r.json().catch(() => ({
    ok: false,
    error: "Something went wrong. Please try again.",
  }))) as {
    ok: boolean;
    error?: string;
    field?: string;
    user?: AccountUser;
  } & T;
  if (d.ok && "user" in d) setUser(d.user ?? null);
  return d;
}

export const setUnread = (unread: number) => set({ unread });

/** Calls the offers / applications / documents API. */
export async function dealsApi<T = Record<string, unknown>>(
  action: string,
  body: object = {},
) {
  const r = await fetch(`/api/deals/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await r
    .json()
    .catch(() => ({
      ok: false,
      error: "Something went wrong. Please try again.",
    }))) as { ok: boolean; error?: string; field?: string } & T;
}
