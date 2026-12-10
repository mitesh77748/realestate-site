/**
 * Brand settings. Change these to re-brand the whole site for a client.
 */
export const site = {
  name: "Aurelia Estates",
  shortName: "Aurelia",
  tagline: "Homes worth stepping inside",
  description:
    "Buy, rent and invest in homes, apartments, commercial spaces and land. Walk through every home in 3D before you visit.",
  city: "Miami",
  region: "Florida",
  currency: "USD",
  locale: "en-US",
  phone: "+1 (305) 555-0142",
  whatsapp: "13055550142",
  email: "hello@aurelia-estates.example",
  address: "1200 Brickell Avenue, Suite 1800, Miami, FL 33131",
  hours: "Mon–Sat, 9:00–19:00",
  mapCenter: { lat: 25.7617, lng: -80.1918 },
  social: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "Facebook", href: "https://facebook.com" },
    { label: "LinkedIn", href: "https://linkedin.com" },
    { label: "YouTube", href: "https://youtube.com" },
  ],
  stats: [
    { value: "2,400+", label: "Homes sold" },
    { value: "$3.1B", label: "In sales volume" },
    { value: "48", label: "Expert agents" },
    { value: "4.9★", label: "Client rating" },
  ],
} as const;

export const nav = [
  { href: "/properties?purpose=sale", label: "Buy" },
  { href: "/properties?purpose=rent", label: "Rent" },
  { href: "/projects", label: "New Projects" },
  { href: "/properties?category=commercial", label: "Commercial" },
  { href: "/sell", label: "Sell" },
  { href: "/agents", label: "Agents" },
  { href: "/mortgage", label: "Mortgage" },
] as const;
