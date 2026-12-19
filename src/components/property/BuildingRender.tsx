import Image from "next/image";
import { Sparkles } from "lucide-react";

export function BuildingRender({ src, title, land }: { src: string; title: string; land?: boolean }) {
  return (
    <section id="building" className="container-x scroll-mt-28 pt-14">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Artist&apos;s impression</p>
          <h2 className="h-section mt-2">{land ? "The plot and its layout" : "The building"}</h2>
        </div>
        <p className="max-w-md text-sm text-muted">
          A photo-style picture of what this listing could look like, made from its details. It is not a photo of the
          actual property.
        </p>
      </div>
      <figure className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-sand">
        <Image
          src={src}
          alt={`AI-generated impression of ${title}`}
          fill
          sizes="(min-width: 1280px) 1200px, 100vw"
          className="object-cover"
        />
        <figcaption className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-ink/75 px-3 py-1.5 text-xs text-white backdrop-blur">
          <Sparkles className="size-3.5" /> AI impression, not the actual building
        </figcaption>
      </figure>
    </section>
  );
}
