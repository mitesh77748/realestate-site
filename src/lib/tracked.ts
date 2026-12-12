"use client";

import { localList } from "./local-list";
import type { ValuationInput } from "./valuation";

export type TrackedHome = {
  id: string;
  label: string;
  input: ValuationInput;
  value: number;
  at: string;
};

const store = localList<TrackedHome>(
  "aurelia:tracked",
  (x): x is TrackedHome =>
    typeof x === "object" &&
    x !== null &&
    typeof (x as TrackedHome).value === "number",
);

export const useTracked = store.use;

export function trackHome(label: string, input: ValuationInput, value: number) {
  store.write(
    [
      {
        id: Date.now().toString(36),
        label,
        input,
        value,
        at: new Date().toISOString(),
      },
      ...store.read(),
    ].slice(0, 10),
  );
}

export const untrackHome = (id: string) =>
  store.write(store.read().filter((t) => t.id !== id));

/** Replaces the whole list (used when the account is loaded). */
export const setTracked = (list: TrackedHome[]) => store.write(list);
export const readTracked = () => store.read();
