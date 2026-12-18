/**
 * Brand settings. Change these to re-brand the whole site for a client.
 * Phone numbers and addresses are placeholders.
 */
export const site = {
  name: "Aurelia Estates",
  shortName: "Aurelia",
  /** Live address of the site. Used for the sitemap, share previews and search engines. */
  url: "https://www.aurelia-estates.example",
  tagline: "Homes worth stepping inside",
  description:
    "Buy, rent and invest in flats, villas, new projects, offices and plots across India. Walk through every home in 3D before you visit.",
  country: "India",
  currency: "INR",
  locale: "en-IN",
  phone: "+91 22 0000 0142",
  whatsapp: "912200000142",
  email: "hello@aurelia-estates.example",
  address: "Level 18, Example Towers, Bandra Kurla Complex, Mumbai 400051",
  hours: "Mon–Sat, 10:00–19:00",
  /** Centre of India; the map zooms to the listings shown. */
  mapCenter: { lat: 20.6, lng: 78.9 },
  social: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "Facebook", href: "https://facebook.com" },
    { label: "LinkedIn", href: "https://linkedin.com" },
    { label: "YouTube", href: "https://youtube.com" },
  ],
  stats: [
    { value: "12,000+", label: "Happy families" },
    { value: "₹8,400 Cr", label: "Property sold" },
    { value: "7", label: "Cities" },
    { value: "180+", label: "RERA projects" },
  ],
} as const;

export const nav = [
  { href: "/properties?purpose=sale", label: "Buy" },
  { href: "/properties?purpose=rent", label: "Rent" },
  { href: "/projects", label: "New Projects" },
  { href: "/properties?category=commercial", label: "Commercial" },
  { href: "/properties?category=land", label: "Plots" },
  { href: "/sell", label: "Sell" },
  { href: "/areas", label: "Localities" },
  // On laptop screens these two move into the menu button, so the bar stays on one line.
  { href: "/agents", label: "Advisors", wide: true },
  { href: "/home-loan", label: "Home Loan", wide: true },
] as { href: string; label: string; wide?: boolean }[];
