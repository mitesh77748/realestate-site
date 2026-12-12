/**
 * Sample market figures per locality, used by the instant valuation, value tracking and area
 * guides. They are rough illustrations, not real transaction data: replace them with the client's
 * own deal data or a data provider before launch.
 *
 * rate = typical sale price per sq ft of carpet area (₹), rent = monthly rent per sq ft (₹),
 * growth = yearly price change (%), scores are out of 10.
 */
/** Year the figures below describe. Update it with the data. */
export const MARKET_YEAR = 2026;

export type AreaMarket = {
  rate: number;
  rent: number;
  growth: number;
  scores: {
    connectivity: number;
    schools: number;
    healthcare: number;
    green: number;
    shopping: number;
    safety: number;
  };
  highlights: string[];
};

export const market: Record<string, AreaMarket> = {
  worli: {
    rate: 62000,
    rent: 120,
    growth: 6.5,
    scores: {
      connectivity: 9,
      schools: 8,
      healthcare: 9,
      green: 6,
      shopping: 9,
      safety: 8,
    },
    highlights: [
      "Sea Link & Coastal Road",
      "Lower Parel offices nearby",
      "Premium towers with sea views",
    ],
  },
  powai: {
    rate: 28000,
    rent: 70,
    growth: 6,
    scores: {
      connectivity: 7,
      schools: 9,
      healthcare: 8,
      green: 8,
      shopping: 8,
      safety: 8,
    },
    highlights: [
      "Powai Lake & Hiranandani Gardens",
      "IIT Bombay",
      "Metro Line 6 coming",
    ],
  },
  kharghar: {
    rate: 14000,
    rent: 32,
    growth: 8,
    scores: {
      connectivity: 7,
      schools: 8,
      healthcare: 7,
      green: 9,
      shopping: 7,
      safety: 8,
    },
    highlights: [
      "Navi Mumbai Airport",
      "Central Park & hills",
      "Planned CIDCO township",
    ],
  },
  bkc: {
    rate: 48000,
    rent: 210,
    growth: 5.5,
    scores: {
      connectivity: 9,
      schools: 6,
      healthcare: 7,
      green: 5,
      shopping: 9,
      safety: 9,
    },
    highlights: [
      "Banks, consulates, Jio World Centre",
      "Metro Line 2B & 3",
      "Grade-A offices",
    ],
  },
  bhiwandi: {
    rate: 4200,
    rent: 24,
    growth: 7,
    scores: {
      connectivity: 8,
      schools: 4,
      healthcare: 5,
      green: 5,
      shopping: 4,
      safety: 6,
    },
    highlights: [
      "India's largest warehousing cluster",
      "Mumbai–Nashik Highway",
      "Samruddhi Expressway access",
    ],
  },
  whitefield: {
    rate: 11500,
    rent: 38,
    growth: 7.5,
    scores: {
      connectivity: 8,
      schools: 9,
      healthcare: 8,
      green: 6,
      shopping: 9,
      safety: 8,
    },
    highlights: [
      "ITPL & tech parks",
      "Purple Line metro",
      "Phoenix Marketcity",
    ],
  },
  "sarjapur-road": {
    rate: 9800,
    rent: 30,
    growth: 8.5,
    scores: {
      connectivity: 6,
      schools: 9,
      healthcare: 7,
      green: 7,
      shopping: 7,
      safety: 8,
    },
    highlights: [
      "Villas & gated communities",
      "International schools",
      "Close to Outer Ring Road",
    ],
  },
  hinjewadi: {
    rate: 8200,
    rent: 28,
    growth: 6.5,
    scores: {
      connectivity: 7,
      schools: 7,
      healthcare: 7,
      green: 6,
      shopping: 7,
      safety: 8,
    },
    highlights: [
      "Rajiv Gandhi Infotech Park",
      "Metro Line 3 coming",
      "Mumbai–Pune Expressway",
    ],
  },
  baner: {
    rate: 12500,
    rent: 36,
    growth: 7,
    scores: {
      connectivity: 8,
      schools: 8,
      healthcare: 8,
      green: 8,
      shopping: 8,
      safety: 9,
    },
    highlights: [
      "Baner Hill",
      "Cafés and high street",
      "Close to Hinjewadi and University",
    ],
  },
  "golf-course-road": {
    rate: 24000,
    rent: 55,
    growth: 9,
    scores: {
      connectivity: 8,
      schools: 8,
      healthcare: 9,
      green: 7,
      shopping: 9,
      safety: 8,
    },
    highlights: [
      "Rapid Metro",
      "Luxury high-rises",
      "Golf courses & DLF malls",
    ],
  },
  "dwarka-expressway": {
    rate: 13500,
    rent: 30,
    growth: 11,
    scores: {
      connectivity: 8,
      schools: 7,
      healthcare: 7,
      green: 6,
      shopping: 6,
      safety: 7,
    },
    highlights: [
      "New expressway to Delhi airport",
      "Large new launches",
      "Diplomatic Enclave II",
    ],
  },
  gachibowli: {
    rate: 11800,
    rent: 40,
    growth: 8,
    scores: {
      connectivity: 8,
      schools: 8,
      healthcare: 9,
      green: 7,
      shopping: 8,
      safety: 8,
    },
    highlights: [
      "Financial District & HITEC City",
      "ORR access",
      "AIG & Continental hospitals",
    ],
  },
  kokapet: {
    rate: 12800,
    rent: 38,
    growth: 10,
    scores: {
      connectivity: 7,
      schools: 8,
      healthcare: 7,
      green: 7,
      shopping: 6,
      safety: 8,
    },
    highlights: [
      "Neopolis skyscraper zone",
      "Next to the ORR",
      "Gandipet lake",
    ],
  },
  "sector-150": {
    rate: 9200,
    rent: 24,
    growth: 9,
    scores: {
      connectivity: 7,
      schools: 7,
      healthcare: 6,
      green: 10,
      shopping: 5,
      safety: 8,
    },
    highlights: [
      "80% green area",
      "Noida–Greater Noida Expressway",
      "Jewar airport ahead",
    ],
  },
  omr: {
    rate: 7800,
    rent: 26,
    growth: 6,
    scores: {
      connectivity: 7,
      schools: 8,
      healthcare: 7,
      green: 6,
      shopping: 7,
      safety: 8,
    },
    highlights: [
      "IT corridor",
      "Beaches of ECR nearby",
      "Metro Phase 2 coming",
    ],
  },
};

/** Places people commute to, per city. */
export const hubs: Record<
  string,
  { name: string; lat: number; lng: number }[]
> = {
  mumbai: [
    { name: "BKC", lat: 19.0662, lng: 72.8656 },
    { name: "Nariman Point", lat: 18.9256, lng: 72.8242 },
    { name: "Mumbai Airport (T2)", lat: 19.0974, lng: 72.8745 },
  ],
  bengaluru: [
    { name: "MG Road", lat: 12.9756, lng: 77.6066 },
    { name: "Electronic City", lat: 12.8452, lng: 77.6602 },
    { name: "Kempegowda Airport", lat: 13.1989, lng: 77.7068 },
  ],
  pune: [
    { name: "Hinjewadi Phase 1", lat: 18.5912, lng: 73.7389 },
    { name: "Pune Station", lat: 18.5289, lng: 73.8744 },
    { name: "Pune Airport", lat: 18.5793, lng: 73.9089 },
  ],
  gurugram: [
    { name: "Cyber City", lat: 28.495, lng: 77.0895 },
    { name: "IGI Airport (T3)", lat: 28.5562, lng: 77.1 },
    { name: "Connaught Place", lat: 28.6315, lng: 77.2167 },
  ],
  hyderabad: [
    { name: "HITEC City", lat: 17.4435, lng: 78.3772 },
    { name: "Banjara Hills", lat: 17.4126, lng: 78.4392 },
    { name: "Rajiv Gandhi Airport", lat: 17.2403, lng: 78.4294 },
  ],
  noida: [
    { name: "Sector 62", lat: 28.6208, lng: 77.3633 },
    { name: "Connaught Place", lat: 28.6315, lng: 77.2167 },
    { name: "Noida (Jewar) Airport", lat: 28.1667, lng: 77.6167 },
  ],
  chennai: [
    { name: "Guindy", lat: 13.0067, lng: 80.2206 },
    { name: "T. Nagar", lat: 13.0418, lng: 80.2341 },
    { name: "Chennai Airport", lat: 12.9941, lng: 80.1709 },
  ],
};
