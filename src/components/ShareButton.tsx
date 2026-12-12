"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = window.location.href.split("#")[0];
        if (navigator.share) {
          try {
            await navigator.share({ title, url });
          } catch {
            /* user closed the share sheet */
          }
          return;
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="grid size-10 place-items-center rounded-full border border-line bg-white hover:border-ink/30"
      aria-label={copied ? "Link copied" : "Share this property"}
    >
      {copied ? (
        <Check className="size-[18px] text-success" />
      ) : (
        <Share2 className="size-[18px]" />
      )}
    </button>
  );
}
