"use client";

import { useSyncExternalStore } from "react";

/**
 * A list kept in this browser's localStorage that every component can read and that updates them
 * all when it changes (also across tabs).
 */
export function localList<T>(key: string, valid: (x: unknown) => x is T) {
  const event = `${key}:change`;
  const empty: T[] = [];
  let cache: { raw: string | null; list: T[] } = { raw: null, list: empty };

  function read(): T[] {
    const raw = window.localStorage.getItem(key);
    if (raw === cache.raw) return cache.list;
    let list = empty;
    try {
      const parsed = raw ? JSON.parse(raw) : [];
      list = Array.isArray(parsed) ? parsed.filter(valid) : empty;
    } catch {
      list = empty;
    }
    cache = { raw, list };
    return list;
  }

  function subscribe(cb: () => void) {
    window.addEventListener(event, cb);
    window.addEventListener("storage", cb);
    return () => {
      window.removeEventListener(event, cb);
      window.removeEventListener("storage", cb);
    };
  }

  return {
    use: () => useSyncExternalStore(subscribe, read, () => empty),
    read,
    write(next: T[]) {
      window.localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(event));
    },
  };
}
