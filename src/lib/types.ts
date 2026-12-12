export type Purpose = "sale" | "rent";

export type PropertyType =
  | "villa"
  | "house"
  | "townhouse"
  | "apartment"
  | "penthouse"
  | "office"
  | "retail"
  | "warehouse"
  | "land";

export type ListingStatus = "ready" | "off-plan";

/** Room types the 3D tour knows how to furnish. */
export type RoomType =
  | "living"
  | "dining"
  | "kitchen"
  | "bedroom"
  | "bathroom"
  | "powder"
  | "office"
  | "hall"
  | "lounge"
  | "closet"
  | "laundry"
  | "garage"
  | "terrace"
  | "balcony"
  | "pool"
  | "workspace"
  | "meeting"
  | "reception"
  | "shop"
  | "storage"
  | "warehouse";

export type Room = {
  id: string;
  name: string;
  type: RoomType;
  /** Floor index, 0 = ground. */
  level?: number;
  /** Position and size in metres. x = left→right, z = back→front on the plan. */
  x: number;
  z: number;
  w: number;
  d: number;
};

export type FloorPlan = {
  /** garden = house with lawn, apartment = unit inside a tower, commercial = city plot. */
  setting: "garden" | "apartment" | "commercial";
  levels: string[];
  rooms: Room[];
  /** Pairs of room ids that get a door between them. */
  doors: [string, string][];
  /** Pairs of room ids with no wall between them (open plan). */
  open?: [string, string][];
  /** Room id that has the front door. */
  entrance: string;
  /** Which outside wall of the entrance room holds the front door. Default "front". */
  entranceSide?: "front" | "back" | "left" | "right";
};

export type LandPlot = {
  /** Plot frontage and depth in metres. */
  w: number;
  d: number;
  zoning: string;
};

export type Agent = {
  slug: string;
  name: string;
  title: string;
  phone: string;
  whatsapp: string;
  email: string;
  photo: string;
  languages: string[];
  specialties: string[];
  areas: string[];
  yearsExperience: number;
  dealsClosed: number;
  rating: number;
  bio: string;
};

export type Area = {
  slug: string;
  name: string;
  /** City slug, e.g. "mumbai". */
  city: string;
  tagline: string;
  image: string;
  lat: number;
  lng: number;
};

/** Construction-linked payment plan, in percent of the price. */
export type PaymentPlan = {
  onBooking: number;
  duringConstruction: number;
  onHandover: number;
  handover: string;
  developer: string;
};

export type Property = {
  slug: string;
  title: string;
  purpose: Purpose;
  type: PropertyType;
  status: ListingStatus;
  /** Sale price, or monthly rent when purpose is "rent". For off-plan this is the starting price. */
  price: number;
  area: string; // Area slug
  address: string;
  lat: number;
  lng: number;
  beds: number;
  baths: number;
  /** Interior size in square feet (plot size for land). */
  sqft: number;
  yearBuilt?: number;
  parking?: number;
  images: string[];
  summary: string;
  description: string[];
  features: string[];
  amenities: string[];
  agent: string; // Agent slug
  featured?: boolean;
  listedOn: string; // ISO date
  floorPlan?: FloorPlan;
  land?: LandPlot;
  /** Real 360° photos of this home. Homes without one show a sample photo tour. */
  panoTour?: import("./panoramas").PanoTour;
  /** Optional Matterport model id when the client has a real 3D scan. */
  matterportId?: string;
  paymentPlan?: PaymentPlan;
  /** India-specific listing details (shown when present). */
  builder?: string;
  /** RERA registration number of the project. */
  rera?: string;
  /** "Ready to move" or a month, e.g. "Dec 2028". */
  possession?: string;
  /** Super built-up area in sq ft (sqft above is RERA carpet area). */
  superArea?: number;
  facing?:
    | "North"
    | "South"
    | "East"
    | "West"
    | "North-East"
    | "North-West"
    | "South-East"
    | "South-West";
  /** e.g. "14 of 32". */
  floor?: string;
  furnishing?: "Unfurnished" | "Semi-furnished" | "Fully furnished";
  /** Monthly maintenance in rupees. */
  maintenance?: number;
  /** Security deposit in rupees (rentals). */
  deposit?: number;
};
