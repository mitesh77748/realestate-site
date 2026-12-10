import type { FloorPlan } from "@/lib/types";

/**
 * Floor plans drive the 3D home tour and the 2D plan drawing.
 * All sizes are in metres. x runs left→right, z runs back→front
 * (the front door side is the largest z). Rooms on the same level
 * must not overlap; walls, doors, windows and furniture are generated.
 */

/** Two-storey villa with pool deck. 4 bed, 4 bath. */
export const villaPlan: FloorPlan = {
  setting: "garden",
  levels: ["Ground floor", "First floor"],
  entrance: "hall",
  rooms: [
    // Ground floor
    { id: "living", name: "Living room", type: "living", x: 0, z: 0, w: 8, d: 7 },
    { id: "dining", name: "Dining", type: "dining", x: 8, z: 0, w: 5, d: 7 },
    { id: "kitchen", name: "Kitchen", type: "kitchen", x: 13, z: 0, w: 7, d: 7 },
    { id: "guest", name: "Guest bedroom", type: "bedroom", x: 0, z: 7, w: 5, d: 5 },
    { id: "guestbath", name: "Guest bath", type: "bathroom", x: 5, z: 7, w: 3, d: 5 },
    { id: "hall", name: "Entrance hall", type: "hall", x: 8, z: 7, w: 5, d: 5 },
    { id: "powder", name: "Powder room", type: "powder", x: 13, z: 7, w: 3, d: 5 },
    { id: "laundry", name: "Laundry", type: "laundry", x: 16, z: 7, w: 4, d: 5 },
    { id: "terrace", name: "Terrace", type: "terrace", x: 0, z: -5, w: 9, d: 5 },
    { id: "pool", name: "Pool deck", type: "pool", x: 9, z: -5, w: 11, d: 5 },
    // First floor
    { id: "master", name: "Master suite", type: "bedroom", level: 1, x: 0, z: 0, w: 8, d: 7 },
    { id: "masterbath", name: "Master bath", type: "bathroom", level: 1, x: 8, z: 0, w: 5, d: 4 },
    { id: "closet", name: "Walk-in closet", type: "closet", level: 1, x: 8, z: 4, w: 5, d: 3 },
    { id: "bed2", name: "Bedroom 2", type: "bedroom", level: 1, x: 13, z: 0, w: 7, d: 7 },
    { id: "bed3", name: "Bedroom 3", type: "bedroom", level: 1, x: 0, z: 7, w: 6, d: 5 },
    { id: "landing", name: "Family lounge", type: "lounge", level: 1, x: 6, z: 7, w: 10, d: 5 },
    { id: "bath2", name: "Family bath", type: "bathroom", level: 1, x: 16, z: 7, w: 4, d: 5 },
    { id: "balcony", name: "Balcony", type: "balcony", level: 1, x: 0, z: -2, w: 8, d: 2 },
  ],
  open: [
    ["living", "dining"],
    ["dining", "kitchen"],
  ],
  doors: [
    ["guest", "living"],
    ["guest", "guestbath"],
    ["hall", "dining"],
    ["hall", "powder"],
    ["kitchen", "laundry"],
    ["living", "terrace"],
    ["dining", "pool"],
    ["kitchen", "pool"],
    ["master", "closet"],
    ["closet", "masterbath"],
    ["master", "landing"],
    ["master", "balcony"],
    ["landing", "bed3"],
    ["landing", "bed2"],
    ["landing", "bath2"],
  ],
};

/** Single-storey family house. 3 bed, 2 bath. */
export const familyHousePlan: FloorPlan = {
  setting: "garden",
  levels: ["Ground floor"],
  entrance: "hall",
  entranceSide: "left",
  rooms: [
    { id: "living", name: "Living room", type: "living", x: 0, z: 0, w: 7, d: 6 },
    { id: "dining", name: "Dining", type: "dining", x: 7, z: 0, w: 4, d: 6 },
    { id: "kitchen", name: "Kitchen", type: "kitchen", x: 11, z: 0, w: 5, d: 6 },
    { id: "hall", name: "Hallway", type: "hall", x: 0, z: 6, w: 16, d: 1.6 },
    { id: "master", name: "Master bedroom", type: "bedroom", x: 0, z: 7.6, w: 5, d: 4.4 },
    { id: "ensuite", name: "En-suite", type: "bathroom", x: 5, z: 7.6, w: 2.5, d: 4.4 },
    { id: "bed2", name: "Bedroom 2", type: "bedroom", x: 7.5, z: 7.6, w: 3.8, d: 4.4 },
    { id: "bath", name: "Bathroom", type: "bathroom", x: 11.3, z: 7.6, w: 2.2, d: 4.4 },
    { id: "bed3", name: "Bedroom 3", type: "bedroom", x: 13.5, z: 7.6, w: 3.5, d: 4.4 },
    { id: "patio", name: "Garden patio", type: "terrace", x: 0, z: -3.5, w: 8, d: 3.5 },
  ],
  open: [
    ["living", "dining"],
    ["dining", "kitchen"],
  ],
  doors: [
    ["hall", "living"],
    ["hall", "kitchen"],
    ["hall", "master"],
    ["master", "ensuite"],
    ["hall", "bed2"],
    ["hall", "bath"],
    ["hall", "bed3"],
    ["living", "patio"],
  ],
};

/** Two-storey townhouse. 2 bed, 2 bath. */
export const townhousePlan: FloorPlan = {
  setting: "garden",
  levels: ["Ground floor", "First floor"],
  entrance: "hall",
  rooms: [
    { id: "living", name: "Living room", type: "living", x: 0, z: 0, w: 7, d: 5 },
    { id: "kitchen", name: "Kitchen & dining", type: "kitchen", x: 0, z: 5, w: 7, d: 4 },
    { id: "hall", name: "Entrance", type: "hall", x: 0, z: 9, w: 4, d: 3 },
    { id: "powder", name: "Guest WC", type: "powder", x: 4, z: 9, w: 3, d: 3 },
    { id: "patio", name: "Courtyard", type: "terrace", x: 0, z: -3, w: 7, d: 3 },
    { id: "master", name: "Master bedroom", type: "bedroom", level: 1, x: 0, z: 0, w: 7, d: 5 },
    { id: "landing", name: "Landing", type: "hall", level: 1, x: 0, z: 5, w: 2, d: 7 },
    { id: "bath", name: "Bathroom", type: "bathroom", level: 1, x: 2, z: 5, w: 5, d: 2.5 },
    { id: "bed2", name: "Bedroom 2", type: "bedroom", level: 1, x: 2, z: 7.5, w: 5, d: 4.5 },
  ],
  open: [["living", "kitchen"]],
  doors: [
    ["hall", "kitchen"],
    ["hall", "powder"],
    ["living", "patio"],
    ["landing", "master"],
    ["landing", "bath"],
    ["landing", "bed2"],
  ],
};

/** City apartment. 2 bed, 1 bath. */
export const apartment2Plan: FloorPlan = {
  setting: "apartment",
  levels: ["Unit"],
  entrance: "hall",
  rooms: [
    { id: "living", name: "Living room", type: "living", x: 0, z: 0, w: 7, d: 5 },
    { id: "kitchen", name: "Kitchen", type: "kitchen", x: 7, z: 0, w: 5, d: 5 },
    { id: "bed1", name: "Master bedroom", type: "bedroom", x: 0, z: 5, w: 4, d: 4 },
    { id: "bath", name: "Bathroom", type: "bathroom", x: 4, z: 5, w: 2.5, d: 4 },
    { id: "hall", name: "Foyer", type: "hall", x: 6.5, z: 5, w: 2, d: 4 },
    { id: "bed2", name: "Bedroom 2", type: "bedroom", x: 8.5, z: 5, w: 3.5, d: 4 },
    { id: "balcony", name: "Balcony", type: "balcony", x: 0, z: -1.8, w: 7, d: 1.8 },
  ],
  open: [
    ["living", "kitchen"],
    ["hall", "kitchen"],
    ["hall", "living"],
  ],
  doors: [
    ["living", "balcony"],
    ["living", "bed1"],
    ["hall", "bath"],
    ["hall", "bed2"],
  ],
};

/** Compact 1-bed apartment. */
export const apartment1Plan: FloorPlan = {
  setting: "apartment",
  levels: ["Unit"],
  entrance: "hall",
  rooms: [
    { id: "living", name: "Living room", type: "living", x: 0, z: 0, w: 5, d: 4 },
    { id: "kitchen", name: "Kitchen", type: "kitchen", x: 5, z: 0, w: 4, d: 4 },
    { id: "bed", name: "Bedroom", type: "bedroom", x: 0, z: 4, w: 4, d: 3.2 },
    { id: "bath", name: "Bathroom", type: "bathroom", x: 4, z: 4, w: 2.5, d: 3.2 },
    { id: "hall", name: "Entry", type: "hall", x: 6.5, z: 4, w: 2.5, d: 3.2 },
    { id: "balcony", name: "Balcony", type: "balcony", x: 0, z: -1.5, w: 5, d: 1.5 },
  ],
  open: [
    ["living", "kitchen"],
    ["hall", "kitchen"],
  ],
  doors: [
    ["living", "bed"],
    ["hall", "bath"],
    ["living", "balcony"],
  ],
};

/** Sky penthouse with terrace and plunge pool. 2 bed, 2 bath. */
export const penthousePlan: FloorPlan = {
  setting: "apartment",
  levels: ["Penthouse"],
  entrance: "hall",
  rooms: [
    { id: "living", name: "Living room", type: "living", x: 0, z: 0, w: 9, d: 7 },
    { id: "dining", name: "Dining", type: "dining", x: 9, z: 0, w: 5, d: 7 },
    { id: "kitchen", name: "Kitchen", type: "kitchen", x: 14, z: 0, w: 8, d: 7 },
    { id: "master", name: "Master suite", type: "bedroom", x: 0, z: 7, w: 7, d: 7 },
    { id: "masterbath", name: "Master bath", type: "bathroom", x: 7, z: 7, w: 4, d: 4 },
    { id: "closet", name: "Walk-in closet", type: "closet", x: 7, z: 11, w: 4, d: 3 },
    { id: "hall", name: "Private lift lobby", type: "hall", x: 11, z: 7, w: 3, d: 7 },
    { id: "bed2", name: "Bedroom 2", type: "bedroom", x: 14, z: 7, w: 5, d: 7 },
    { id: "bath2", name: "Bathroom 2", type: "bathroom", x: 19, z: 7, w: 3, d: 4 },
    { id: "dressing", name: "Dressing room", type: "closet", x: 19, z: 11, w: 3, d: 3 },
    { id: "terrace", name: "Sky terrace", type: "terrace", x: 0, z: -4, w: 14, d: 4 },
    { id: "pool", name: "Plunge pool", type: "pool", x: 14, z: -4, w: 8, d: 4 },
  ],
  open: [
    ["living", "dining"],
    ["dining", "kitchen"],
  ],
  doors: [
    ["hall", "dining"],
    ["master", "living"],
    ["master", "masterbath"],
    ["master", "closet"],
    ["hall", "bed2"],
    ["bed2", "bath2"],
    ["bed2", "dressing"],
    ["living", "terrace"],
    ["dining", "terrace"],
    ["kitchen", "pool"],
  ],
};

/** Grade-A office floor. */
export const officePlan: FloorPlan = {
  setting: "commercial",
  levels: ["Office floor"],
  entrance: "reception",
  entranceSide: "left",
  rooms: [
    { id: "reception", name: "Reception", type: "reception", x: 0, z: 0, w: 6, d: 6 },
    { id: "boardroom", name: "Boardroom", type: "meeting", x: 0, z: 6, w: 6, d: 8 },
    { id: "workspace", name: "Open workspace", type: "workspace", x: 6, z: 0, w: 18, d: 10 },
    { id: "pantry", name: "Pantry", type: "kitchen", x: 6, z: 10, w: 5, d: 4 },
    { id: "meeting", name: "Meeting room", type: "meeting", x: 11, z: 10, w: 5, d: 4 },
    { id: "director", name: "Director office", type: "office", x: 16, z: 10, w: 4, d: 4 },
    { id: "wc", name: "Restrooms", type: "bathroom", x: 20, z: 10, w: 4, d: 4 },
  ],
  open: [["reception", "workspace"]],
  doors: [
    ["reception", "boardroom"],
    ["boardroom", "workspace"],
    ["workspace", "pantry"],
    ["workspace", "meeting"],
    ["workspace", "director"],
    ["workspace", "wc"],
  ],
};

/** Street-front retail unit. */
export const retailPlan: FloorPlan = {
  setting: "commercial",
  levels: ["Ground floor"],
  entrance: "shop",
  rooms: [
    { id: "storage", name: "Stock room", type: "storage", x: 0, z: 0, w: 8, d: 5 },
    { id: "wc", name: "Staff WC", type: "powder", x: 8, z: 0, w: 4, d: 5 },
    { id: "shop", name: "Sales floor", type: "shop", x: 0, z: 5, w: 12, d: 13 },
  ],
  doors: [
    ["shop", "storage"],
    ["shop", "wc"],
  ],
};

/** Logistics warehouse with site office. */
export const warehousePlan: FloorPlan = {
  setting: "commercial",
  levels: ["Ground floor"],
  entrance: "office",
  rooms: [
    { id: "floor", name: "Warehouse floor", type: "warehouse", x: 0, z: 0, w: 30, d: 16 },
    { id: "office", name: "Site office", type: "office", x: 0, z: 16, w: 10, d: 4 },
    { id: "wc", name: "Restrooms", type: "bathroom", x: 10, z: 16, w: 4, d: 4 },
    { id: "loading", name: "Loading bay", type: "storage", x: 14, z: 16, w: 16, d: 4 },
  ],
  open: [["floor", "loading"]],
  doors: [
    ["floor", "office"],
    ["office", "wc"],
  ],
};
