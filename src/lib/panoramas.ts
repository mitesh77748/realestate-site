import type { Property } from "./types";

/**
 * 360° photo tours. Each room is one equirectangular photo (2:1). Hotspot and start
 * positions are fractions of the photo: u = 0 left edge … 1 right edge, v = 0 top … 1 bottom.
 *
 * The sample rooms are CC0 photos from Poly Haven (https://polyhaven.com/license).
 * For a real listing, shoot each room with a 360° camera (Insta360, Ricoh Theta…),
 * put the JPGs in /public/tours/<listing>/ and give the listing its own `panoTour`.
 */
export type PanoHotspot = { to: string; u: number; v: number };
export type PanoRoom = {
  id: string;
  name: string;
  src: string;
  preview: string;
  start: number;
  hotspots: PanoHotspot[];
};
export type PanoTour = { rooms: PanoRoom[]; sample: boolean };

const room = (
  id: string,
  name: string,
  file: string,
  start: number,
  hotspots: PanoHotspot[],
): PanoRoom => ({
  id,
  name,
  src: `/tours/${file}.jpg`,
  preview: `/tours/${file}-preview.jpg`,
  start,
  hotspots,
});

/** Modern apartment: living & dining with a sea-view balcony, kitchen, bedroom, en-suite. */
export const apartmentTour: PanoTour = {
  sample: true,
  rooms: [
    room("living", "Living & dining", "cayley-interior", 0.47, [
      { to: "kitchen", u: 0.055, v: 0.52 },
      { to: "bedroom", u: 0.985, v: 0.56 },
    ]),
    room("kitchen", "Kitchen & family room", "kiara-interior", 0.6, [
      { to: "living", u: 0.975, v: 0.55 },
      { to: "bedroom", u: 0.21, v: 0.52 },
    ]),
    room("bedroom", "Bedroom", "hotel-room", 0.8, [
      { to: "living", u: 0.13, v: 0.52 },
      { to: "bath", u: 0.965, v: 0.55 },
    ]),
    room("bath", "En-suite bathroom", "en-suite", 0.56, [
      { to: "bedroom", u: 0.565, v: 0.55 },
    ]),
  ],
};

/** Villa: formal lounge, kitchen, master bedroom, bathroom. */
export const villaTour: PanoTour = {
  sample: true,
  rooms: [
    room("lounge", "Living room", "lythwood-lounge", 0.66, [
      { to: "kitchen", u: 0.15, v: 0.56 },
      { to: "master", u: 0.397, v: 0.53 },
    ]),
    room("kitchen", "Kitchen & dining", "kiara-interior", 0.6, [
      { to: "lounge", u: 0.975, v: 0.55 },
      { to: "master", u: 0.21, v: 0.52 },
    ]),
    room("master", "Master bedroom", "lythwood-room", 0.62, [
      { to: "lounge", u: 0.183, v: 0.52 },
      { to: "bath", u: 0.27, v: 0.5 },
    ]),
    room("bath", "Bathroom", "bathroom", 0.45, [
      { to: "master", u: 0.745, v: 0.5 },
    ]),
  ],
};

/** The 360° tour to show for a listing: its own, or a sample for homes. */
export function panoTourFor(
  p: Pick<Property, "type" | "panoTour">,
): PanoTour | undefined {
  if (p.panoTour) return p.panoTour;
  if (p.type === "apartment" || p.type === "penthouse") return apartmentTour;
  if (p.type === "villa" || p.type === "house" || p.type === "townhouse")
    return villaTour;
  return undefined;
}
