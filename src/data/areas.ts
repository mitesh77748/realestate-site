import type { Area } from "@/lib/types";
import { img } from "@/lib/images";

export const areas: Area[] = [
  { slug: "brickell", name: "Brickell", tagline: "Skyline living & finance hub", image: img.towerGlass, lat: 25.7617, lng: -80.1918 },
  { slug: "coral-gables", name: "Coral Gables", tagline: "Tree-lined streets, grand villas", image: img.villaWhite, lat: 25.7215, lng: -80.2684 },
  { slug: "miami-beach", name: "Miami Beach", tagline: "Oceanfront condos & nightlife", image: img.waterfront, lat: 25.7826, lng: -80.1341 },
  { slug: "coconut-grove", name: "Coconut Grove", tagline: "Bayside village charm", image: img.houseGreen, lat: 25.728, lng: -80.242 },
  { slug: "edgewater", name: "Edgewater", tagline: "New towers on the bay", image: img.towerBalconies, lat: 25.796, lng: -80.189 },
  { slug: "pinecrest", name: "Pinecrest", tagline: "Top schools, big gardens", image: img.houseLawn, lat: 25.667, lng: -80.3081 },
  { slug: "downtown", name: "Downtown", tagline: "Arts, transit & city views", image: img.towerWhite, lat: 25.7743, lng: -80.1937 },
  { slug: "wynwood", name: "Wynwood", tagline: "Creative lofts & galleries", image: img.livingTv, lat: 25.801, lng: -80.199 },
  { slug: "design-district", name: "Design District", tagline: "Luxury retail & showrooms", image: img.officeGlass, lat: 25.813, lng: -80.193 },
  { slug: "doral", name: "Doral", tagline: "Business parks & new villas", image: img.officeBlue, lat: 25.8195, lng: -80.3553 },
  { slug: "homestead", name: "Homestead", tagline: "Land & growth opportunities", image: img.landAerial, lat: 25.4687, lng: -80.4776 },
];

export function getArea(slug: string) {
  return areas.find((a) => a.slug === slug);
}
