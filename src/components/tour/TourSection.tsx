"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { Box, Camera, Footprints, Layers, MousePointerClick, Play, Sofa } from "lucide-react";
import type { PanoTour } from "@/lib/panoramas";
import type { ListingPano } from "@/lib/listing-types";
import type { FloorPlan, LandPlot } from "@/lib/types";
import type { TourStyle } from "@/lib/tour-style";

const HomeTour3D = dynamic(() => import("./HomeTour3D"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center rounded-2xl bg-[#e7ecf0] text-sm font-medium text-ink/70">
      Loading 3D viewer…
    </div>
  ),
});

const PanoViewer = dynamic(() => import("./PanoViewer"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center rounded-2xl bg-ink text-sm font-medium text-white/70">
      Loading 360° photos…
    </div>
  ),
});

// Homes get the scroll-driven walkthrough (a furnished sample interior, built in code); plots keep
// the 3D plot model. See public/walkthrough/index.html.
const WALKTHROUGH_SRC = `/walkthrough/index.html?embed=1&brand=${encodeURIComponent("Aurelia Estates")}&note=${encodeURIComponent("Sample interior · not this exact home")}`;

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
  pano,
  style,
  ownPanos,
}: {
  plan?: FloorPlan;
  land?: LandPlot;
  title: string;
  poster: string;
  matterportId?: string;
  pano?: PanoTour;
  /** How this home is furnished and what it looks out on. */
  style?: TourStyle;
  /** Real 360° photos of this home's rooms (uploaded by its owner or the team). */
  ownPanos?: ListingPano[];
}) {
  const [clicked, setClicked] = useState(false);
  const has3D = Boolean(plan || land || matterportId);
  const [mode, setMode] = useState<"photos" | "model">(
    pano ? "photos" : "model",
  );
  const photos = mode === "photos" && pano;
  // Opening the page with #tour (e.g. from the "3D tour" buttons) starts the tour straight away.
  const fromHash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash === "#tour",
    () => false,
  );
  const started = clicked || fromHash;
  const walk = !land && !matterportId;

  return (
    <div>
      {pano && has3D && (
        <div
          className="mb-3 inline-flex rounded-full bg-cream p-1 text-sm font-semibold"
          role="tablist"
          aria-label="Tour type"
        >
          {(
            [
              ["photos", Camera, "360° photos"],
              ["model", Box, walk ? "3D walkthrough" : "3D model"],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition-colors ${mode === id ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/10] lg:aspect-[16/9]">
        {started ? (
          photos ? (
            <PanoViewer tour={pano} title={title} />
          ) : matterportId ? (
            <iframe
              title={`3D scan of ${title}`}
              src={`https://my.matterport.com/show/?m=${encodeURIComponent(matterportId)}&play=1`}
              className="h-full w-full rounded-2xl border-0"
              allow="xr-spatial-tracking; fullscreen"
              allowFullScreen
            />
          ) : walk ? (
            <iframe
              title={`3D walkthrough for ${title}`}
              src={WALKTHROUGH_SRC}
              className="h-full w-full rounded-2xl border-0 bg-[#17120e]"
              allow="fullscreen"
              allowFullScreen
            />
          ) : (
            <HomeTour3D plan={plan} land={land} title={title} style={style} ownPanos={ownPanos} />
          )
        ) : (
          <button
            type="button"
            onClick={() => setClicked(true)}
            className="group relative block h-full w-full overflow-hidden rounded-2xl bg-ink text-left"
            aria-label={
              photos
                ? `Start the 360° photo tour of ${title}`
                : `Start the 3D tour of ${title}`
            }
          >
            {(photos || poster) && (
              <Image
                src={
                  photos ? pano.rooms[0].preview.replace("-preview", "") : poster
                }
                alt=""
                fill
                sizes="(min-width: 1024px) 66vw, 100vw"
                // owner photos are served by our own upload route
                unoptimized={!photos && poster.startsWith("/api/")}
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/40 to-ink/20" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-6 text-center text-white">
              <span className="grid size-20 place-items-center rounded-full bg-gold shadow-lift transition-transform group-hover:scale-110">
                <Play className="ml-1 size-8 fill-white" />
              </span>
              <span>
                <span className="block font-serif text-2xl sm:text-3xl">
                  {photos ? "Step inside in 360°" : walk ? "Walk through in 3D" : "Step inside in 3D"}
                </span>
                <span className="mt-1 block text-sm text-white/80">
                  {photos
                    ? "Real photos of every room. Look all around and walk from room to room."
                    : walk
                      ? "Scroll to walk through a furnished sample interior, room by room"
                      : land
                      ? "Explore the plot, boundaries and road access"
                      : "See every room, walk through the home, switch floors"}
                </span>
              </span>
              {!photos && walk && (
                <span className="flex flex-wrap justify-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5">
                    <MousePointerClick className="size-3.5" /> Click, then scroll
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5">
                    <Sofa className="size-3.5" /> 7 furnished spaces
                  </span>
                </span>
              )}
              {!photos && !walk && (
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
              )}
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
