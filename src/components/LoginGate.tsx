"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { AuthForms } from "@/components/account/AuthForms";
import { useAccount } from "@/lib/account-client";

/** Pages a visitor must be logged in to open from a link (direct visits and search engines still see them). */
const GATED = ["/properties", "/owners", "/projects", "/compare", "/saved"];
const gated = (path: string) =>
  GATED.some((g) => path === g || path.startsWith(`${g}/`));

/**
 * Login popup. When a logged-out visitor searches, changes a filter, opens a property or project,
 * or taps save / compare, the action is held and this popup asks them to log in or sign up.
 * Once they are in, the action they wanted carries on.
 */
export function LoginGate() {
  const router = useRouter();
  const { user, loading } = useAccount();
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<string | undefined>();
  const pending = useRef<(() => void) | null>(null);
  const dialog = useRef<HTMLDivElement>(null);

  const ask = useCallback((then: () => void, path?: string) => {
    pending.current = then;
    setNext(path ?? window.location.pathname + window.location.search);
    setOpen(true);
  }, []);

  useEffect(() => {
    if (loading || user) return;
    // A select's value before the visitor changed it, so a held filter change can be undone.
    const was = new WeakMap<HTMLSelectElement, string>();
    function onFocus(e: FocusEvent) {
      if (e.target instanceof HTMLSelectElement)
        was.set(e.target, e.target.value);
    }
    const inPopup = (t: EventTarget | null) =>
      t instanceof Element && Boolean(dialog.current?.contains(t));

    // Capture phase on the document runs before React's own handlers, so the action is held.
    function onClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        inPopup(e.target) ||
        !(e.target instanceof Element)
      )
        return;
      const button = e.target.closest<HTMLElement>(
        '[data-gate="click"], [data-gate="filters"] button:not([type="submit"])',
      );
      if (button) {
        e.preventDefault();
        e.stopPropagation();
        return ask(() => button.click());
      }
      const a = e.target.closest<HTMLAnchorElement>("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || !gated(url.pathname)) return;
      // Same page with only a #section: let it scroll.
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search &&
        url.hash
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      const path = url.pathname + url.search + url.hash;
      ask(() => router.push(path), path);
    }
    function onSubmit(e: SubmitEvent) {
      if (
        !(e.target instanceof HTMLFormElement) ||
        inPopup(e.target) ||
        !e.target.closest('[data-gate="search"], [data-gate="filters"]')
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      const form = e.target;
      ask(() => form.requestSubmit());
    }
    function onChange(e: Event) {
      if (
        !(e.target instanceof HTMLSelectElement) ||
        inPopup(e.target) ||
        !e.target.closest('[data-gate="filters"]')
      )
        return;
      e.stopPropagation();
      // Put the filter back; it is chosen again after logging in.
      const select = e.target;
      const before =
        was.get(select) ??
        [...select.options].find((o) => o.defaultSelected)?.value ??
        "";
      const wanted = select.value;
      select.value = before;
      ask(() => {
        select.value = wanted;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
    }
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("change", onChange, true);
    return () => {
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("change", onChange, true);
    };
  }, [loading, user, ask, router]);

  // Logged in: close and carry on with what they wanted (after the listeners above are gone).
  useEffect(() => {
    if (!user || !pending.current) return;
    const run = pending.current;
    pending.current = null;
    const t = setTimeout(run, 50);
    return () => clearTimeout(t);
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  function close() {
    pending.current = null;
    setOpen(false);
  }

  const done = useCallback(() => setOpen(false), []);

  if (!open || user) return null;
  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gate-title"
        className="relative w-full max-w-md animate-[pop_.25s_ease-out]"
      >
        <button
          type="button"
          onClick={close}
          className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full bg-white/90 text-ink hover:bg-cream"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
        <div className="rounded-t-2xl bg-ink px-6 pt-6 pb-5 text-white sm:px-8">
          <p className="text-xs font-semibold tracking-widest text-gold uppercase">
            Free account
          </p>
          <h2 id="gate-title" className="mt-1 font-serif text-2xl">
            Log in or sign up to continue
          </h2>
          <p className="mt-1 text-sm text-white/70">
            See full details, prices and 3D tours, save homes, and get alerts
            when new homes match your search.
          </p>
        </div>
        <div className="[&>.card]:rounded-t-none [&>.card]:shadow-none">
          <AuthForms next={next} onDone={done} />
        </div>
      </div>
    </div>
  );
}
