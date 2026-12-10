"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { Box, Footprints, Layers, Play } from "lucide-react";
import type { FloorPlan, LandPlot } from "@/lib/types";

const HomeTour3D = dynamic(() => import("./HomeTour3D"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center rounded-2xl bg-[#e7ecf0] text-sm font-medium text-ink/70">
      Loading 3D viewer…
    </div>
  ),
});

const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function TourSection({
  plan,
  land,
  title,
  poster,
  matterportId,
}: {
  plan?: FloorPlan;
  land?: LandPlot;
  title: string;
  poster: string;
  matterportId?: string;
}) {
  const [clicked, setClicked] = useState(false);
  // Opening the page with #tour (e.g. from the "3D tour" buttons) starts the tour straight away.
  const fromHash = useSyncExternalStore(subscribeHash, () => window.location.hash === "#tour", () => false);
  const started = clicked || fromHash;

  return (
    <div className="relative aspect-[4/5] w-full sm:aspect-[16/10] lg:aspect-[16/9]">
      {started ? (
        matterportId ? (
          <iframe
            title={`3D scan of ${title}`}
            src={`https://my.matterport.com/show/?m=${encodeURIComponent(matterportId)}&play=1`}
            className="h-full w-full rounded-2xl border-0"
            allow="xr-spatial-tracking; fullscreen"
            allowFullScreen
          />
        ) : (
          <HomeTour3D plan={plan} land={land} title={title} />
        )
      ) : (
        <button
          type="button"
          onClick={() => setClicked(true)}
          className="group relative block h-full w-full overflow-hidden rounded-2xl text-left"
          aria-label={`Start the 3D tour of ${title}`}
        >
          <Image src={poster} alt="" fill sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/40 to-ink/20" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-6 text-center text-white">
            <span className="grid size-20 place-items-center rounded-full bg-gold shadow-lift transition-transform group-hover:scale-110">
              <Play className="ml-1 size-8 fill-white" />
            </span>
            <span>
              <span className="block font-serif text-2xl sm:text-3xl">Step inside in 3D</span>
              <span className="mt-1 block text-sm text-white/80">
                {land ? "Explore the plot, boundaries and road access" : "See every room, walk through the home, switch floors"}
              </span>
            </span>
            <span className="flex flex-wrap justify-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <Box className="size-3.5" /> Dollhouse
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <Footprints className="size-3.5" /> Walk-through
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <Layers className="size-3.5" /> Floor plan
              </span>
            </span>
          </div>
        </button>
      )}
    </div>
  );
}
