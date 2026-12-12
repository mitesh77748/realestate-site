"use client";

import { localList } from "./local-list";

export const MAX_COMPARE = 4;
const store = localList<string>(
  "aurelia:compare",
  (x): x is string => typeof x === "string",
);

/** Slugs picked for side-by-side comparison in this browser (at most 4). */
export const useCompare = store.use;

/** Adds or removes a home. Returns false when the list is already full. */
export function toggleCompare(slug: string) {
  const list = store.read();
  if (list.includes(slug)) {
    store.write(list.filter((s) => s !== slug));
    return true;
  }
  if (list.length >= MAX_COMPARE) return false;
  store.write([...list, slug]);
  return true;
}

export const clearCompare = () => store.write([]);
