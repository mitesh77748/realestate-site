"use client";

import { localList } from "./local-list";

export type SavedSearch = {
  id: string;
  /** Query string of the listings page, e.g. "?purpose=sale&city=pune". */
  query: string;
  label: string;
  savedAt: string;
  /** Listings already seen, so newer matches can be marked "new". */
  seen: string[];
};

const store = localList<SavedSearch>(
  "aurelia:searches",
  (x): x is SavedSearch =>
    typeof x === "object" &&
    x !== null &&
    typeof (x as SavedSearch).query === "string" &&
    Array.isArray((x as SavedSearch).seen),
);

export const useSavedSearches = store.use;

export function saveSearch(query: string, label: string, seen: string[]) {
  const list = store.read().filter((s) => s.query !== query);
  store.write(
    [
      {
        id: Date.now().toString(36),
        query,
        label,
        savedAt: new Date().toISOString(),
        seen,
      },
      ...list,
    ].slice(0, 10),
  );
}

export function removeSearch(id: string) {
  store.write(store.read().filter((s) => s.id !== id));
}

/** Marks every current match as seen, so the "new" badge goes away. */
export function markSeen(id: string, slugs: string[]) {
  store.write(
    store
      .read()
      .map((s) =>
        s.id === id ? { ...s, seen: [...new Set([...s.seen, ...slugs])] } : s,
      ),
  );
}

/** Replaces the whole list (used when the account is loaded). */
export const setSearches = (list: SavedSearch[]) => store.write(list);
export const readSearches = () => store.read();
