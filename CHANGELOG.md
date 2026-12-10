# Changelog

Every major change to the site is saved as a version. Each version is a git tag
(`git tag -n` lists them, `git checkout v0.2.0` opens an old one).

## [0.4.0] – 2026-12-10 · Property page & 3D home tour

### Added
- Interactive 3D tour of every home, built from its floor plan (no 3D scans needed):
  - **Dollhouse** view: spin and zoom the whole home with the roof off, floor by floor.
  - **Walk-through** at eye level: walk room to room with W A S D / arrow keys or the on-screen buttons, drag to look around. Walls and furniture block you; doorways ease you through.
  - **Floor plan** view from above.
  - Every room is furnished for its type (living, kitchen, bedroom, bathroom, office, shop, warehouse and more), with real-looking floors (wood, marble, tile, concrete, deck), doors, windows, glass sliding doors, pool, garden and trees.
  - Floor switcher, "Jump to room" list, double-click any room to step inside, full-screen mode, works with touch.
  - Land listings get a 3D plot view: boundaries, buildable area, frontage, depth and road access.
  - Listings with a Matterport scan show that scan instead.
- Property page (`/properties/[slug]`): photo gallery with full-screen viewer, key facts, description, features and amenities, off-plan payment plan, 2D floor plan drawing (matches the 3D tour), location map, mortgage calculator, similar properties.
- Agent card with call, WhatsApp and email, plus a "Book a viewing" form. Enquiries go through a server action (`src/app/actions.ts`), ready to connect to a CRM or email service.
- Share button, save to favourites, and a fixed contact bar on phones.
- Every property page is pre-built at deploy time and has its own title and preview image for sharing.

## [0.3.0] – 2026-12-10 · Home page & property search

### Added
- Home page: full-screen hero with Buy / Rent / New projects / Commercial search, stats bar, featured listings, 3D tour showcase, browse by property type, off-plan launches with payment-plan bars, neighbourhood guides, services, client stories, agents and a valuation call-to-action.
- Property search page (`/properties`): Buy/Rent switch, keyword search, category and type, price, beds, baths, completion status, "3D tour only", sorting, and result count.
- Map view with price pins and photo pop-ups (OpenStreetMap), side by side with the results.
- Filters live in the URL, so every search can be bookmarked or shared.

## [0.2.0] – 2026-12-10 · Design system, layout & sample data

### Added
- Brand design system: deep navy + warm cream + gold accent, Playfair Display headings, Manrope body text, buttons, cards and form fields.
- Site header (top contact bar, main navigation, saved-homes counter, "List your property" button, mobile menu) and footer.
- Sample data for every property type: villas, houses, townhouses, apartments, penthouses, offices, retail, warehouse and land, for sale, for rent and off-plan.
- Floor plans for each home (rooms in metres), used later by the 3D tour.
- Agents and neighbourhood data, price/size formatting, search and filter logic.
- Listing card with badges (sale/rent, off-plan, 3D tour), facts and save-to-favourites.
- Brand settings in `src/lib/site.ts` so the site can be re-branded for each client.

## [0.1.0] – 2026-12-10 · Project start

### Added
- Next.js 16 project with TypeScript and Tailwind CSS 4.
