# Aurelia Estates – real estate website (India)

A complete property website for Indian buyers, tenants, owners and NRIs: flats, villas, independent and row houses, new projects, offices, shops, warehouses and plots in Mumbai, Bengaluru, Pune, Gurugram, Hyderabad, Noida and Chennai. Every home can be explored in a 3D walk-through.

> All listings, project and builder names, RERA numbers, advisors, phone numbers and reviews are **sample data**. Replace them before going live.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run lint
```

Needs Node 20+.

## Pages

| Page | What it does |
| --- | --- |
| `/` | Hero search (city, locality, type, budget, BHK), featured homes, 3D tour showcase, property types, new projects, top cities, advisors |
| `/properties` | Search with filters in the URL (city, Buy/Rent, type, budget, BHK, possession, 3D only), grid or map view |
| `/properties/[slug]` | Photos, 3D tour, RERA details, carpet/super area, payment plan, floor plan, map, EMI calculator, advisor contact and site-visit form |
| `/projects` | New launches by city with builder, possession date, RERA number and payment plan |
| `/home-loan` | EMI calculator (RBI loan-to-value caps) and home loan guide |
| `/agents`, `/agents/[slug]` | Advisors and their profiles and listings |
| `/sell` | Owner page with a free valuation form (`/sell#valuation`) |
| `/contact` | Phone, WhatsApp, email, city desks and a message form |
| `/saved` | Properties saved with the heart button (stored in the browser) |

## Where to change things

| What | File |
| --- | --- |
| Brand name, phone, WhatsApp, address, stats, menu | `src/lib/site.ts` |
| Listings | `src/data/properties.ts` |
| Cities and localities | `src/data/areas.ts` (and `cityOptions` in `src/lib/filters.ts`) |
| Advisors | `src/data/agents.ts` |
| Reviews | `src/data/testimonials.ts` |
| Floor plans (drive the 3D tour and plan drawing) | `src/data/floorplans.ts` |
| Photos | `src/lib/images.ts` |
| Budget steps, property types | `src/lib/filters.ts`, `src/lib/format.ts` |
| Colours and fonts | `src/app/globals.css` |

**Enquiries:** every form posts to the server action in `src/app/actions.ts`. Today it only logs the lead; connect it to your CRM or email service before launch.

**360° photo tours:** homes open on a realistic 360° photo tour. The included rooms are CC0 sample photos from Poly Haven. For a real listing, shoot each room with a 360° camera (Insta360, Ricoh Theta or a phone app that saves 2:1 equirectangular JPGs), put the files in `public/tours/<listing>/`, and give the listing a `panoTour` with its rooms and door markers. See `src/lib/panoramas.ts`.

**3D tours:** built automatically from each listing's floor plan. If a property has a real Matterport scan, set `matterportId` on the listing to show the scan instead.

## Versions

Every major change is a git tag with notes in [CHANGELOG.md](CHANGELOG.md). Run `git tag -n` to list them.
