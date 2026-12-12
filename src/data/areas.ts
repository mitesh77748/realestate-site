import type { Area } from "@/lib/types";
import { img } from "@/lib/images";

export const cities = [
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra", image: img.mumbaiSeaLink },
  { slug: "bengaluru", name: "Bengaluru", state: "Karnataka", image: img.bengaluruCity },
  { slug: "pune", name: "Pune", state: "Maharashtra", image: img.puneCity },
  { slug: "gurugram", name: "Gurugram", state: "Haryana", image: img.gurugramCity },
  { slug: "hyderabad", name: "Hyderabad", state: "Telangana", image: img.hyderabadCity },
  { slug: "noida", name: "Noida", state: "Uttar Pradesh", image: img.noidaTowers },
  { slug: "chennai", name: "Chennai", state: "Tamil Nadu", image: img.inTowersCluster },
] as const;

export type CitySlug = (typeof cities)[number]["slug"];

/** Localities (micro-markets) the listings sit in. */
export const areas: Area[] = [
  { slug: "worli", city: "mumbai", name: "Worli", tagline: "Sea-facing luxury towers", image: img.mumbaiSeaLink, lat: 19.0176, lng: 72.815 },
  { slug: "powai", city: "mumbai", name: "Powai", tagline: "Lakeside homes & tech offices", image: img.mumbaiSkyline, lat: 19.1176, lng: 72.906 },
  { slug: "kharghar", city: "mumbai", name: "Kharghar, Navi Mumbai", tagline: "Green, planned & airport-ready", image: img.inNaviMumbaiTowers, lat: 19.0473, lng: 73.0699 },
  { slug: "bkc", city: "mumbai", name: "Bandra Kurla Complex", tagline: "Mumbai's business district", image: img.inOfficeGlass, lat: 19.0662, lng: 72.8656 },
  { slug: "bhiwandi", city: "mumbai", name: "Bhiwandi", tagline: "MMR's warehousing hub", image: img.officeBlue, lat: 19.2813, lng: 73.0483 },
  { slug: "whitefield", city: "bengaluru", name: "Whitefield", tagline: "IT parks & gated communities", image: img.bengaluruCity, lat: 12.9698, lng: 77.75 },
  { slug: "sarjapur-road", city: "bengaluru", name: "Sarjapur Road", tagline: "Villas & new launches", image: img.inVillaPalms, lat: 12.91, lng: 77.687 },
  { slug: "hinjewadi", city: "pune", name: "Hinjewadi", tagline: "Rajiv Gandhi Infotech Park", image: img.puneCity, lat: 18.5913, lng: 73.7389 },
  { slug: "baner", city: "pune", name: "Baner", tagline: "Hill views, cafés & schools", image: img.inTowerGreen, lat: 18.559, lng: 73.7868 },
  { slug: "golf-course-road", city: "gurugram", name: "Golf Course Road", tagline: "NCR's luxury address", image: img.gurugramCity, lat: 28.453, lng: 77.101 },
  { slug: "dwarka-expressway", city: "gurugram", name: "Dwarka Expressway", tagline: "New sectors, big launches", image: img.inTowerModern, lat: 28.479, lng: 76.99 },
  { slug: "gachibowli", city: "hyderabad", name: "Gachibowli", tagline: "Financial District living", image: img.hyderabadCity, lat: 17.4401, lng: 78.3489 },
  { slug: "kokapet", city: "hyderabad", name: "Kokapet", tagline: "Skyscrapers by the ORR", image: img.inTowerTall, lat: 17.399, lng: 78.331 },
  { slug: "sector-150", city: "noida", name: "Sector 150, Noida", tagline: "Greenest sector on the Expressway", image: img.noidaTowers, lat: 28.422, lng: 77.512 },
  { slug: "omr", city: "chennai", name: "OMR", tagline: "IT corridor by the sea", image: img.inTowersCluster, lat: 12.901, lng: 80.2279 },
];

export function getArea(slug: string) {
  return areas.find((a) => a.slug === slug);
}

export function cityOf(areaSlug: string) {
  const area = getArea(areaSlug);
  return cities.find((c) => c.slug === area?.city);
}
