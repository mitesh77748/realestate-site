# Changelog

Every major change to the site is saved as a version. Each version is a git tag
(`git tag -n` lists them, `git checkout v0.2.0` opens an old one).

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
