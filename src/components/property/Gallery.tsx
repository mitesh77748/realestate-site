"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Box, ChevronLeft, ChevronRight, Images, LayoutGrid, X } from "lucide-react";

export function Gallery({
  images,
  title,
  has3D,
  hasPlan,
}: {
  images: string[];
  title: string;
  has3D: boolean;
  hasPlan: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const count = images.length;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + count) % count)), [count]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, go]);

  return (
    <>
      <div className="relative grid h-[300px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl sm:h-[440px] lg:h-[520px]">
        {images.slice(0, 5).map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setOpen(i)}
            className={`group relative overflow-hidden bg-sand ${i === 0 ? "col-span-4 row-span-2 sm:col-span-2" : "hidden sm:block"}`}
            aria-label={`Open photo ${i + 1} of ${count}`}
          >
            <Image
              src={src}
              alt={`${title} photo ${i + 1}`}
              fill
              priority={i === 0}
              sizes={i === 0 ? "(min-width: 640px) 50vw, 100vw" : "25vw"}
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </button>
        ))}
        <div className="absolute right-4 bottom-4 flex flex-wrap justify-end gap-2">
          {has3D && (
            <a href="#tour" className="btn btn-gold py-2 shadow-lift">
              <Box className="size-4" /> 3D tour
            </a>
          )}
          {hasPlan && (
            <a href="#floorplan" className="btn btn-outline py-2 shadow-lift">
              <LayoutGrid className="size-4" /> Floor plan
            </a>
          )}
          <button type="button" onClick={() => setOpen(0)} className="btn btn-outline py-2 shadow-lift">
            <Images className="size-4" /> All {count} photos
          </button>
        </div>
      </div>

      {open !== null && (
        <div className="fixed inset-0 z-[80] flex flex-col bg-ink/95 text-white" role="dialog" aria-modal="true" aria-label="Photo viewer">
          <div className="flex items-center justify-between p-4">
            <p className="text-sm">
              {open + 1} / {count}
            </p>
            <button type="button" onClick={() => setOpen(null)} className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Close">
              <X className="size-5" />
            </button>
          </div>
          <div className="relative flex-1">
            <Image src={images[open]} alt={`${title} photo ${open + 1}`} fill sizes="100vw" className="object-contain" />
            <button type="button" onClick={() => go(-1)} className="absolute top-1/2 left-4 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/25" aria-label="Previous photo">
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" onClick={() => go(1)} className="absolute top-1/2 right-4 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/25" aria-label="Next photo">
              <ChevronRight className="size-6" />
            </button>
          </div>
          <div className="flex justify-center gap-2 overflow-x-auto p-4">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setOpen(i)}
                className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg ${i === open ? "ring-2 ring-gold" : "opacity-60 hover:opacity-100"}`}
                aria-label={`Show photo ${i + 1}`}
              >
                <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
