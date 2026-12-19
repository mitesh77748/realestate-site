"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { Box, Building2, Camera, DoorOpen, Footprints, Layers, MousePointerClick, Play, Sofa } from "lucide-react";
import type { PanoTour } from "@/lib/panoramas";
import type { ListingPano } from "@/lib/listing-types";
import type { FloorPlan, LandPlot } from "@/lib/types";
import type { TourStyle } from "@/lib/tour-style";
import { walkUrl, type WalkSpec } from "@/lib/walk-spec";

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

const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

type Mode = "inside" | "outside" | "model" | "photos";

export function TourSection({
  plan,
  land,
  title,
  poster,
  matterportId,
  pano,
  style,
  ownPanos,
  walk,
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
  /** This listing's rooms, finishes and building, for the walkthrough and outside view. */
  walk?: WalkSpec;
}) {
  const [clicked, setClicked] = useState(false);
  const canWalk = Boolean(walk) && !land && !matterportId;
  const canModel = Boolean(plan || land || matterportId);
  const tabs = (
    [
      canWalk && (["inside", DoorOpen, "Walk inside"] as const),
      canWalk && (["outside", Building2, "Outside"] as const),
      canModel && (["model", Box, canWalk ? "3D floor model" : "3D model"] as const),
      pano && (["photos", Camera, "360° photos"] as const),
    ] as const
  ).filter(Boolean) as readonly (readonly [Mode, typeof Box, string])[];
  const [mode, setMode] = useState<Mode>(canWalk ? "inside" : pano ? "photos" : "model");
  // Opening the page with #tour (e.g. from the "3D tour" buttons) starts the tour straight away.
  const fromHash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash === "#tour",
    () => false,
  );
  const started = clicked || fromHash;
  const rooms = walk?.rooms.length ?? 0;

  const pick = (m: Mode) => {
    setMode(m);
    // a different view is a choice to see it, so open it straight away
    setClicked(true);
  };

  return (
    <div>
      {tabs.length > 1 && (
        <div
          className="mb-3 inline-flex flex-wrap rounded-full bg-cream p-1 text-sm font-semibold"
          role="tablist"
          aria-label="Tour type"
        >
          {tabs.map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => pick(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition-colors ${mode === id ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/10] lg:aspect-[16/9]">
        {started ? (
          mode === "photos" && pano ? (
            <PanoViewer tour={pano} title={title} />
          ) : (mode === "inside" || mode === "outside") && walk ? (
            <iframe
              key={mode}
              title={mode === "inside" ? `3D walkthrough of ${title}` : `3D view of the building of ${title}`}
              src={walkUrl(walk, mode)}
              className="h-full w-full rounded-2xl border-0 bg-[#17120e]"
              allow="fullscreen"
              allowFullScreen
            />
          ) : matterportId ? (
            <iframe
              title={`3D scan of ${title}`}
              src={`https://my.matterport.com/show/?m=${encodeURIComponent(matterportId)}&play=1`}
              className="h-full w-full rounded-2xl border-0"
              allow="xr-spatial-tracking; fullscreen"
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
              mode === "photos"
                ? `Start the 360° photo tour of ${title}`
                : mode === "outside"
                  ? `See the building of ${title} in 3D`
                  : `Start the 3D tour of ${title}`
            }
          >
            {(mode === "photos" && pano) || poster ? (
              <Image
                src={mode === "photos" && pano ? pano.rooms[0].preview.replace("-preview", "") : poster}
                alt=""
                fill
                sizes="(min-width: 1024px) 66vw, 100vw"
                // owner photos are served by our own upload route
                unoptimized={!(mode === "photos" && pano) && poster.startsWith("/api/")}
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/40 to-ink/20" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-6 text-center text-white">
              <span className="grid size-20 place-items-center rounded-full bg-gold shadow-lift transition-transform group-hover:scale-110">
                <Play className="ml-1 size-8 fill-white" />
              </span>
              <span>
                <span className="block font-serif text-2xl sm:text-3xl">
                  {mode === "photos"
                    ? "Step inside in 360°"
                    : mode === "inside"
                      ? "Walk through in 3D"
                      : mode === "outside"
                        ? "See the building in 3D"
                        : "Step inside in 3D"}
                </span>
                <span className="mt-1 block text-sm text-white/80">
                  {mode === "photos"
                    ? "Real photos of every room. Look all around and walk from room to room."
                    : mode === "inside"
                      ? "Scroll to walk room by room, laid out from this listing's floor plan"
                      : mode === "outside"
                        ? "Drag to look around the building and its street"
                        : land
                          ? "Explore the plot, boundaries and road access"
                          : "See every room, walk through the home, switch floors"}
                </span>
              </span>
              {mode === "inside" && (
                <span className="flex flex-wrap justify-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5">
                    <MousePointerClick className="size-3.5" /> Click, then scroll
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5">
                    <Sofa className="size-3.5" /> {rooms} {rooms === 1 ? "space" : "spaces"}
                  </span>
                </span>
              )}
              {mode === "model" && (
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
      {started && (mode === "inside" || mode === "outside") && (
        <p className="mt-2 text-xs text-ink/60">
          Artistic 3D impression built from this listing&apos;s floor plan and details. Furniture, views and the
          building&apos;s exterior are illustrative.
        </p>
      )}
    </div>
  );
}
