import type { MetadataRoute } from "next";
import { agents } from "@/data/agents";
import { areas, cities } from "@/data/areas";
import { properties } from "@/data/properties";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = properties
    .map((p) => p.listedOn)
    .sort()
    .at(-1)!;
  const page = (path: string, priority: number, lastModified = latest) => ({
    url: `${site.url}${path}`,
    lastModified,
    priority,
  });
  return [
    page("/", 1),
    page("/properties", 0.9),
    page("/properties?purpose=sale", 0.8),
    page("/properties?purpose=rent", 0.8),
    ...cities.map((c) => page(`/properties?city=${c.slug}`, 0.8)),
    page("/projects", 0.8),
    ...properties.map((p) => page(`/properties/${p.slug}`, 0.7, p.listedOn)),
    page("/agents", 0.5),
    ...agents.map((a) => page(`/agents/${a.slug}`, 0.4)),
    page("/sell", 0.6),
    page("/home-loan", 0.5),
    page("/valuation", 0.6),
    page("/areas", 0.6),
    page("/owners", 0.6),
    ...areas.map((a) => page(`/areas/${a.slug}`, 0.5)),
    page("/contact", 0.5),
  ];
}
