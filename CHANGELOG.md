# Changelog

Every major change to the site is saved as a version. Each version is a git tag
(`git tag -n` lists them, `git checkout v0.2.0` opens an old one).

## [0.52.2] – 2026-12-19 · WhatsApp templates on the real account

- The templates aurelia_saved_reminder and aurelia_new_project were submitted to Meta from Auto Appy (Create message template) on the real WhatsApp account. Auto Appy makes text templates, so each automation now sends the template and then the picture as a second Cloud API message. The picture only arrives while the person's 24-hour window is open.

## [0.52.1] – 2026-12-19 · WhatsApp automations send through WhatsApp Cloud API

- The heart reminder and new-project alert now send through WhatsApp Cloud API (a Custom API step in Auto Appy) as one template message with the property picture as its image header, which also reaches people outside the 24-hour window.
- Phone numbers go to Auto Appy in the digits-only form Cloud API wants (919820012345).

## [0.52.0] – 2026-12-19 · WhatsApp reminders for hearted homes, new-project WhatsApp alerts, and no code on enquiries

- Heart a home and, two days later (set with HEART_REMINDER_DELAY), you get a WhatsApp reminder with the home's name, price, place, link and picture. It runs in a new Auto Appy workflow, "Aurelia – Saved home (heart) reminder on WhatsApp", using the approved template aurelia_saved_reminder. The site's own saved-home reminders now stay on email when this is on.
- When a new project goes live, everyone looking to buy (for a sale project) or rent (for a rental) gets a WhatsApp with the project's picture, through the Auto Appy workflow "Aurelia – New project alert (bulk WhatsApp)" and the template aurelia_new_project. Each number hears about each project once. The team can also send it for any listing from the dashboard (action project-blast).
- Only members who said yes to WhatsApp, have a valid mobile and haven't replied STOP get these. While WA_TEST_TO is set, everything goes to that one test number.
- The enquiry form no longer asks for an email code; enquiries go straight through.

## [0.51.0] – 2026-12-19 · Photo-style picture of each listing's building

- Every listing page has a new "The building" section with a photo-style picture of the building, made with Muse from the listing's own details: its type, city, setting and look (towers by the sea, lake or golf course, the villa with its pool, the row of houses, the office, showroom and warehouse, and the plot in its layout).
- Each picture is clearly labelled as an AI impression and not the actual building. The towers show the right look but not their exact number of floors.

## [0.50.0] – 2026-12-19 · Each listing's own 3D walkthrough and an outside view of its building

- The 3D walkthrough is now built from each listing's own floor plan instead of one sample interior: its rooms in walking order (each bathroom, closet and balcony straight after the room it opens from), their sizes, its flooring (marble, wood or vitrified tile), how it is furnished (unfurnished, semi or fully furnished, as listed), its AC and fans, and the view from its windows at its real floor height. Two-storey homes show which floor you are on. Offices, shops and warehouses get desks and meeting rooms, shop shelves, or racking and loading bays.
- New "Outside" view: a 3D impression of the building the listing is in, with its street, trees and neighbours. Apartments and penthouses show a tower with the right number of floors and the home's floor highlighted; villas, houses and row houses show the house on its plot (row houses as one of a row); offices, showrooms and warehouses get their own building types. Drag to look around.
- Property and owner-listing pages now offer Walk inside, Outside, 3D floor model and (where there are some) 360° photos. Both 3D views are labelled as an artistic impression built from the listing's details. Plots keep the plot model.

## [0.49.0] – 2026-12-19 · Scroll-through 3D walkthrough on property pages

- New: a scroll-driven 3D walkthrough of a furnished sample interior (entrance bar, lounge, living room, dining & kitchen, art gallery, bedroom, marble bathroom). Scroll, swipe, drag or use the arrow keys to move the camera forward and back. Built entirely in code, one file: public/walkthrough/index.html (also opens on its own at /walkthrough/index.html).
- Property pages show it in place of the 3D model for homes, clearly labelled "Sample interior · not this exact home". On the page it only takes over scrolling after you click it, and lets go when the mouse leaves or you press Esc. Plots and 3D scans keep their own viewers; 360° photos are unchanged.

## [0.48.0] – 2026-12-19 · "This home's layout" 360° prepares faster

- The slow maths that joins the six views of a room into one 360° picture is now done once instead of for every room, so all rooms are ready about a fifth sooner (about 30 s down to 23 s in our test).

## [0.47.0] – 2026-12-19 · 360° layout pictures no longer vanish

- "This home's layout" 360° pictures could turn into "This room's photo didn't load" with broken thumbnails when the page reloaded part of itself or the button was pressed twice quickly. Pictures in use are no longer freed early, and a second press while rooms are being prepared is ignored.

## [0.46.0] – 2026-12-19 · 3D tour adapts to slower computers

- The 3D tour now watches its own speed. If a computer's graphics chip can't keep up, it lowers the picture sharpness a step at a time, and finally drops the sun shadow, until movement is smooth again.

## [0.45.0] – 2026-12-19 · One WhatsApp step, smoother scrolling and 3D

- Auto Appy: the five WhatsApp steps are now one. The site sends each WhatsApp as its own "wa" message (code, enquiry confirmation, member update, team alert, STOP/START reply), so you paste the Meta token once. The canvas is laid out in rows with no unused steps.
- Smoother scrolling: the 3D tour and the 360° viewer stop drawing while they are off screen or the tab is hidden, use a lower pixel ratio, and cheaper shadows. The sticky header no longer blurs what is behind it while you scroll.

## [0.44.0] – 2026-12-18 · STOP line on every WhatsApp message

- Every WhatsApp message (code, enquiry confirmation, member updates, team alert) now ends with "Reply STOP to stop WhatsApp updates."

## [0.43.0] – 2026-12-18 · 360° tour handles photos that fail to load

- Fix: when a room photo could not load, the page showed a raw "[object Event]" error. The tour now shows "This room's photo didn't load" with a Try again button, and a failed photo is retried instead of being remembered as broken.

## [0.42.0] – 2026-12-18 · WhatsApp interactive messages and codes

- Fix: every enquiry code failed ("couldn't email a code") because one Auto Appy condition used a list of values. It now uses plain conditions.
- WhatsApp no longer needs approved templates. The enquiry confirmation, member updates and team alert are sent as interactive messages with a button that opens the home or the site.
- The 6-digit sign-up, login and enquiry code is now also sent on WhatsApp (as well as email) to people who gave a valid number, ticked the WhatsApp box and have not replied STOP. At most 3 a day per number.
- Interactive messages work only inside WhatsApp's 24-hour window, meaning the person must have messaged the business number first.

## [0.41.0] – 2026-12-18 · "Why Aurelia" bento section

- New home page section, "Everything you need before you decide", in a modern bento-grid layout: one large photo tile for the 3D and 360° tours, and five smaller tiles (WhatsApp updates, search alerts, RERA-registered projects, talking to a named advisor, the EMI calculator). Each tile links to the real feature.
- Matches the site's colours and fonts, fades in as you scroll, and tiles glow softly on hover. Uses no made-up numbers or reviews.
- Checked on desktop, tablet (768 px) and phone (375 px): the grid reflows to 3, 2 and 1 columns and nothing scrolls sideways.

## [0.40.0] – 2026-12-18 · Smooth scroll animations (Motion)

- Added the Motion animation library. Section headings, the featured property cards, the city and client-story cards and the stats on the home page now fade and rise gently into view as you scroll (half a second, 16 px), and the property cards lift slightly on hover.
- Kept deliberately light: no animation above the fold, so the headline and the search filter load instantly. People who turn on "reduce motion" in their device settings see no animation at all.
- Checked: cards keep equal heights, nothing stays hidden, no sideways scrolling on a 375 px phone, and all 25 links on the home page open.

## [0.39.0] – 2026-12-18 · Original home page filter restored

- The original home page search filter is back inside the big photo (Buy, Rent, New projects, Plots, Commercial tabs with city, locality, type, budget and BHK), exactly as in 0.34.0, which fits the first screen.
- The slim filter bar at the top and the "Explore by city" panel from 0.37.0 and 0.38.0 are removed.

## [0.38.0] – 2026-12-18 · Search filter pinned at the top of the home page

- The home page search filter now sits in a slim bar right under the menu at the very top, and stays in view while you scroll (Buy / Rent, city, locality, type, budget, BHK, Search). On phones it shrinks to the locality box and a search button.
- The big photo at the top now has a cleaner layout: the headline, the quick links (3D tours, new launches, plots) and a new "Explore by city" panel with the number of homes in each city.
- Checked at 1920, 1366 and 375 px wide; the bar stays pinned after scrolling, and nothing overflows.

## [0.37.0] – 2026-12-18 · Home page search sits at the bottom of the hero

- On the home page, the headline stays at the top of the big photo and the search box and quick links now sit at the bottom of it, so the photo fills the first screen with the search still fully visible.
- Checked at 1920×960, 1536×712 and 1366×657, and on a 375 px phone.

## [0.36.0] – 2026-12-18 · WhatsApp through simple Custom API steps

- The four WhatsApp steps in the Auto Appy workflow now use Auto Appy's plain **Custom API** step, calling Meta's official WhatsApp API directly, in place of the WhatsApp Cloud API app steps. Each step shows the full message it sends (address, template, values), so it is easier to read and change.
- Steps: enquiry confirmation, member updates (visits, offers, new homes, saved homes), team alert for new enquiries, and the STOP reply. They use the business Phone Number ID already chosen in Auto Appy and stay Draft until the Meta access token is added to their header.
- Customer names and messages are made safe to send inside the API request (quotes and backslashes are swapped for look-alikes).

## [0.35.0] – 2026-12-18 · Customer messages on WhatsApp

- Every customer message can now also go on WhatsApp, through the Auto Appy workflow: site-visit bookings and changes, offer replies, new homes for saved searches and saved-home reminders, alongside the enquiry confirmation. Most customers in India read WhatsApp rather than email.
- Members say yes with "Send me updates on WhatsApp" at sign-up (ticked by default when they give a mobile number) or on their account page. No one is messaged without saying yes; a STOP reply ends it, and at most 5 updates a day go to one person.
- A member who turned email off but WhatsApp on gets the WhatsApp message alone.
- The team can get every new enquiry on WhatsApp too (`LEAD_WHATSAPP_TO`).
- Two new WhatsApp steps in the Auto Appy workflow (member updates, team alert) use one Meta template, `aurelia_update`. They stay Draft until the WhatsApp Business account is chosen and the template is approved.

## [0.34.0] – 2026-12-18 · Home page search fits the first screen

- On laptop screens (for example 1920×1080 at 125% zoom), the big headline pushed the search box to the bottom of the first screen, and the menu items wrapped onto two lines. The headline now scales with the screen height, and the hero is sized to the window, so the search box and quick links always show without scrolling.
- The locality search, the most used field, is now the widest one, so "Locality, project or builder" shows in full. It was the narrowest and got cut off.
- The top menu stays on one line: below 1536 px wide, "Advisors" and "Home Loan" move into the menu button, and below 1280 px the whole menu does.
- On phones, all five search tabs now fit ("New projects" shows as "Projects"), where "Commercial" used to be cut off.
- Checked at 1920, 1536, 1521, 1366, 1280 and 1024 px wide and on a 375 px phone.

## [0.33.0] – 2026-12-18 · Upload real 360° photos of each room

- **360° photos of each room** in the listing editor, for owners and the team. Pick a room from the home's floor plan and upload the 360° JPG from any 360° camera or phone app. The browser checks it is a real 360° photo (2:1), shrinks it to 4096×2048 and sends it with a small preview.
- **Mark the doors**: the photo is shown flat. Choose "This door leads to…" and click the door, then click where visitors should face first. The arrows appear exactly there in the 360° view.
- In the 360° view, rooms with their own photo show it with a green **"Real 360° photo of this home"** label. Rooms without one still show a similar real room, labelled as a sample, so the tour fills in room by room as photos are added.
- **Balconies on upper floors** now get real photos shot high up a building (a sea-facing apartment balcony and a city rooftop terrace), so no balcony is left out.
- Fixed: the 360° view's full-screen button sat under the site menu, which hid the viewer's top bar. It now covers the whole screen.
- Removing a listing also removes its 360° photos.

## [0.32.0] – 2026-12-15 · Real 360° photos in every home's 360° view

- The **360° view** now opens on **real camera-shot 360° photos** of rooms like the listing's, not computer renders. You drag to look around and click the arrows on the photo's real doorways to walk from room to room, like Street View.
- Each room gets the closest real photo for its type (living, kitchen, bedroom, bathroom, foyer, terrace, office), the home's furnishing (bare flats with split ACs, semi-furnished, fully furnished) and its view (sea, lake, hills, garden, city). The Empty / Semi / Furnished switch changes the photos too. Homes don't repeat a photo when another fits.
- 21 real 360° photos in all, 14 of them new: CC0 photos from Poly Haven, resized for the web (about 0.2–1.4 MB each). Each photo's doorways are marked by hand, so the arrows sit on real doors.
- Every view carries the label "Real photos of similar rooms (sample), not this exact home". A switch shows **This home's layout** (the exact rendered 360° from 0.31.0) instead.
- Balconies high up a tower are left out, since no real photo would look right. A dining area that opens into the living room shares its photo.

## [0.31.0] – 2026-12-15 · 360° view inside every room, Street View style

- New **360° view** button in every home's 3D tour. You stand inside each room and drag to look all around, the way Google Street View works. Scroll or pinch to zoom, and click the arrows on the doors to walk into the next room. The room strip jumps anywhere, and auto-rotate and full screen work too.
- Each home's panoramas come from its own layout, furnishing (or the level being previewed), flooring, ACs and window view (sea, lake, hills, golf or city from its real floor). Every property is different.
- Photo-quality rendering: daylight and sky, supersampled edges, soft contact shadows and a warm ceiling light in every room. Each view first faces the room's furniture, or its far wall when it is empty.
- It opens in a few seconds on the living room while the other rooms are prepared in order, nearest doors first. Two-floor homes link the halls of each floor by the stairs.
- Replaces the "Room photos" gallery and its AI photo step from 0.30.0, which is removed (no API key or per-photo cost needed).

## [0.30.0] – 2026-12-15 · Room photos, made photo-real by AI

- New **Room photos** button in every home's 3D tour. It takes a picture of each room the way an estate photographer would: from a corner, at chest height, with a wide lens and straight walls. It uses the home's own layout, furnishing (or the level being previewed), flooring and window view.
- With an AI image model switched on, each picture is turned into a realistic photo. The layout, camera and furniture stay the same. Each room also gets the matching photo from the listing itself (its living room, kitchen, bedroom or bathroom photo) as a reference for colours, materials and finish, so every property looks like itself.
- Gallery with a full-size view, Save, "Compare with 3D render" and "Walk into this room in 3D". The photos are labelled as AI visualisations, not photographs of the actual home.
- Each photo is made once and kept (`.data/room-photos/`). A spending guard caps new photos per day for the site and per visitor.
- Works for owner listings too, using the owner's own photos as the reference.
- Setup: put `OPENAI_API_KEY` in `.env.local` (see `.env.example`). Without it the gallery shows the 3D renders and says photo-real versions are not switched on yet.

## [0.29.0] – 2026-12-15 · A realistic 3D tour for every home

### Each home gets its own tour
- Every listing's 3D tour is now built from that home's own details: bedrooms, bathrooms, carpet area, floor, furnishing and the words in its description. No two homes share a model any more, and the old stock 360° photos that every flat and villa used to show are gone (real 360° tours still show when a listing has them).
- Rooms come from the listing: a 3 BHK with 3 baths gets three bedrooms with attached and common bathrooms; "modular kitchen", "study", "servant's room", "home theatre", "walk-in", "private lift", "plunge pool", "terrace" or "duplex" in the text add those rooms. Villas, row houses and duplexes get two floors with a staircase landing, and the home is scaled to its carpet area.
- Owner listings (`/owners/…`) now have the same 3D walk-through, built from what the owner filled in.

### Furnished, semi-furnished or empty, as listed
- **Unfurnished**: bare rooms with the kitchen platform, sink and bathroom fittings only.
- **Semi-furnished**: adds wardrobes, the modular kitchen (cabinets, hob, chimney), fans or ceiling lights, and split or VRV ACs when the listing mentions them.
- **Fully furnished**: adds sofas, beds, dining table, desks, appliances and decor.
- A switch in the tour (Empty / Semi / Furnished) previews the other levels; the listed one is ticked and a note says when you are looking at a preview.
- Flooring follows the listing (marble, wooden or vitrified tile).

### Location and view
- Apartments are shown on their real floor of a tower, with the city around them. The balcony side looks out on what the listing describes: the sea and a beach, a lake, a golf course, hills or the city.
- The property page lists the furnishing, the view and floor, the flooring and the ACs above the tour.

### Looks like a photo, not a cartoon
- Real daylight: an atmospheric sky with the sun, image-based lighting for soft fill and reflections, neutral (photo-style) colour, and soft contact shadows (ambient occlusion) in the walk-through.
- Textured materials: plastered walls, wood grain on furniture, woven fabrics, polished marble and stone, metal fittings, and glass towers with lit windows.
- Furniture no longer stands in front of balcony doors or windows: the TV goes on a solid wall, and a wardrobe moves to the side wall when a window is at the foot of the bed.

## [0.28.0] – 2026-12-15 · Visits, booking progress and employee logins

### For customers
- New page **My visits and bookings** (from the account page): every site visit with its status (requested, confirmed, visited, cancelled) and full history, plus a step-by-step tracker for a home they are booking.
- Customers can book a site visit (saved homes listed first), change its time or cancel it themselves. Times must be 2 hours to 90 days ahead, 10:00–19:00 India time.
- The "Book a site visit" enquiry form now asks for a preferred time; logged-in customers see the visit on their page straight away.
- Every change by the team or in the CRM shows on the page and is emailed to the customer.

### For employees
- New role **Employee**: an admin picks it in the accounts table (Role column). The person needs an account first and gets a notice with a link to the team workspace.
- New **Team workspace** at `/staff`: confirm, reschedule, mark visited or cancel site visits, add notes, start a booking and move it step by step (token, agreement, loan, registration, keys; rent has its own steps), and add new projects.

### Auto Appy CRM link
- New Autoappy workflow "Website ↔ CRM site visits". A new visit creates a CRM lead and a Meeting at the right time; changes on the website reschedule, complete or cancel that Meeting.
- Changes made in the CRM (new time, done, cancelled) come back to the website when the customer or team opens their page, and through the new "Site visits" job. The scheduler should call `/api/cron?job=visits` every 15 minutes.
- Set `CRM_SYNC_URL` to the workflow's webhook address to turn the link on.

## [0.27.0] – 2026-12-15 · Saved-home reminders

- Like a shop's "you left something in your basket" email: members who save a home but don't enquire get a friendly reminder, sent through the Autoappy workflow (its own Gmail step, kind "saved").
- Timing, based on cart-reminder practice stretched for a bigger decision: 3 hours after saving ("Still thinking about it?"), 2 days ("Homes like this get booked fast", with up to 3 similar homes) and 5 days (last check-in with the advisor's number). Then it stops.
- A price drop or a home being taken is emailed straight away, with similar homes when it's gone.
- Emails go out only 10:00–19:30 India time, at most one a day per person (several saved homes share one email), and stop as soon as they enquire about the home, remove it from Saved, or turn emails off on their account page.
- New job "Saved-home reminders" in the team dashboard. The scheduler should call `/api/cron?job=saved` every hour.

## [0.26.1] – 2026-12-15 · Enquiry code fix

- In the enquiry forms, pressing Enter in the 6-digit code box now verifies the code and sends the enquiry. Before, Enter quietly sent a new code, so the code the visitor had just typed stopped working and they saw "That code is not right".

## [0.26.0] – 2026-12-15 · Login popup

- When a visitor who isn't logged in searches, changes a filter, opens a property, project or website listing, or taps save / compare, a popup asks them to log in or create a free account (email and password, or Google).
- After they log in, what they were doing carries on: the search runs, the property opens, the home is saved.
- Closing the popup (×, Esc or clicking outside) keeps them on the same page.
- Opening a property page directly (from Google or a shared link) still works without logging in, so search engines can list every home.
- Google sign-in returns to the page the visitor wanted instead of the account page.

## [0.25.0] – 2026-12-15 · New projects, alerts, offers and applications

New projects from the team dashboard, automatic new-home alerts, and the rest of the account features.

### Team dashboard
- **Add new project**: the team adds a project or listing (photos, builder, RERA number, "new launch") and it goes live when they press Publish. No review needed for the team's own listings.
- New listings show straight away in search results ("Just listed") and on New Projects ("Just launched").
- New tabs: Offers & applications, Reports, Activity log, and System & jobs (config checks, Node version, memory, data files, on/off switches for features, and jobs you can run now).
- Approving, taking down or sending back a listing now notifies the owner and is logged.

### Automation: new-home alerts
- Logged-in members' searches are remembered for 60 days.
- When a listing goes live (published, approved or imported), every member whose searches in the last 30 days, or saved searches, match it gets an in-site notification and an email (if "Email me when new homes match" is on). Each person hears about each home once.
- A daily job does the same sweep; run it from the dashboard or from a scheduler calling `/api/cron` with `CRON_SECRET`. Other jobs: close owner listings after 90 days, clean up unused files and old devices.

### Buyers and tenants
- Make an offer on homes for sale (at least 50% and at most 150% of the asking price). The seller or our team can accept, decline or counter; buyers can accept a counter or withdraw.
- Apply to rent, with income, move-in date, household and documents. Apply for a home loan on the Home Loan page, with the EMI worked out.
- Report a listing. Three open reports hide a website listing until the team checks it.
- Private documents (PDF, JPG, PNG) to attach to applications. Only the member, the landlord they applied to, and the team can open them.

### Accounts
- Notifications page and a bell with the unread count in the header.
- Profile photo.
- "Where you're signed in": every device, with its own Sign out.
- The demo login was removed; only real accounts.

### Notes
- Alert emails go through Autoappy as `kind: "notice"`, sent by a Gmail step in the website workflow that runs only for that kind (added and tested 15 Dec 2026).
- Data is still kept in JSON files in `.data/`; use a database before going live.

## [0.24.1] – 2026-12-15 · Saved-homes counter fix

### Fixed
- The heart in the header counted saved homes that are no longer on the site, so it could show 4 while the Saved page listed 1. Removed homes are now dropped and the number always matches the Saved page.
- The header heart turns gold and its number pops when you save or unsave a home.

 – 2026-12-15 · Sell & manage (from Lantern Homes)

### Added
- My listings at `/account/listings`: owners post a flat, house, plot or shop for free, with up to 8 photos (JPG, PNG or WebP, 6 MB each), edit it, send it for review, mark it sold/let, or delete it.
- "Write it for me": writes a title and description from the details entered, using templates and our locality facts (no outside AI service).
- Listed by owners at `/owners` and `/owners/[id]`: live owner listings with a photo gallery, key facts and a "Book a visit" form.
- Team dashboard at `/admin`: numbers at a glance, review queue (approve or send back with a note), owner listings (take down), accounts and enquiries, CSV export of listings, accounts and enquiries, CSV import of listings.
- Links from the Sell page, account page and footer.

### Security
- Owners can only change their own listings; the dashboard is for team accounts only (ADMIN_EMAILS, or the LEAD_EMAIL_TO addresses).
- Photos are checked by their real file type; links and code are refused in listing text; spreadsheet formulas in CSV cells are neutralised.
- Listings are kept in `.data/` (not in git). Use a database and photo storage (S3, R2, Cloudinary) before running on more than one server.

 – 2026-12-12 · Accounts (from Lantern Homes)

### Added
- Accounts at `/account/login` and `/account`: sign up with name, email, optional mobile and password; the email is confirmed with a 6-digit code (sent through Autoappy, or printed in the server log when Autoappy is off).
- Log in, log out, forgot password (code by email), change password, optional two-step login (emailed code after the password), sign out on all other devices.
- Saved homes, saved searches and tracked home values are kept in the account and follow you to any device.
- "Your enquiries": every enquiry sent with the account's email is listed with its reference.
- Download my data (JSON) and delete my account (asks for the password).
- Optional "Continue with Google" when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set.
- Account icon in the header.

### Security
- Passwords stored only as scrypt hashes; common and short passwords refused.
- Session in a signed, http-only cookie (30 days); changing the password signs out other devices.
- Limits on login, code and sign-up attempts; account API refuses requests from other sites.
- Accounts are saved in `.data/users.json` (not in git). Use a database before running on more than one server.

 – 2026-12-12 · Valuation & locality guides (from Lantern Homes)

### Added
- Instant valuation at `/valuation`: locality, type, carpet area, BHK, floor, age, facing, furnishing and parking give a price range, likely rent and the reasons behind the number, plus homes listed nearby. Linked from the Sell page.
- Track a home's value: tracked homes appear on the Saved page with the value when tracked, today's estimate and a 5-year projection.
- Locality guides at `/areas` and `/areas/[slug]`: price and rent per sq ft, yearly growth, rental yield, a 5-year price chart, liveability scores, commute times to the city's main hubs, highlights and listings. "Localities" added to the menu.
- Sample market data in `src/data/market.ts` (replace with real deal data before launch).

 – 2026-12-12 · Buyer tools (from Lantern Homes)

### Added
- Compare up to 4 homes side by side at `/compare`: price per sq ft, sizes, floor, facing, possession, maintenance, parking, estimated EMI, RERA. The best value in each row is marked in gold. Scales button on every card and listing page; header icon shows the count.
- Saved searches: "Save this search" on the listings page. The Saved page lists them with how many homes match and a "new" badge for listings added since.
- "How much can I afford?" calculator on `/home-loan` (EMIs kept under 50% of take-home pay, RBI loan-to-value limits) with a link to homes in budget.
- Sample partner-bank home loan rates table (replace with real offers).

 – 2026-12-12 · Autoappy sends everything

### Changed
- The website no longer sends email or WhatsApp itself. It posts each enquiry, email code and STOP/START reply to the Autoappy workflow "Website enquiry → emails + WhatsApp" (`LEAD_WEBHOOK_URL`). The field `kind` (lead / code / stop) picks the branch.
- Emails keep the same design: the website still builds the HTML (`teamHtml`, `visitorHtml`, `codeHtml`) and Autoappy's Gmail step sends it.
- WhatsApp template values (`waName`, `waRef`, `waHome`, `waPrice`, `waAsked`, `waAdvisor`, `waImage`) are sent to Autoappy's WhatsApp Cloud API step. Set `AUTOAPPY_WHATSAPP=on` once that step has your account and is Live.
- Numbers that replied STOP are still never messaged; the website sends `sendWhatsApp: "no"` for them.
- The CRM steps in the workflow are disconnected.

### Removed
- nodemailer, the Gmail and Resend senders, and the direct Meta API calls.

 – 2026-12-12 · WhatsApp STOP replies

### Added
- Webhook at `/api/whatsapp/webhook` for Meta. It checks Meta's signature (`WHATSAPP_APP_SECRET`), and when someone replies STOP (or unsubscribe, cancel, stop promotions, band, बंद) it records the number, sends one last confirmation and blocks all further templates to it. START allows messages again.
- The opt-out list lives in `.data/whatsapp-optout.json` (not in git).

### Fixed
- A number that said STOP no longer uses up its daily message allowance.

 – 2026-12-12 · WhatsApp confirmation template

### Changed
- WhatsApp now goes only to the visitor, always through the approved template `enquiry_confirmation`: a photo of the home, then reference, home, price, what they asked for and advisor. Team alerts stay on email.
- The form says when the confirmation went out by email, WhatsApp or both.

### Added
- `docs/whatsapp-template.md`: the exact template to create in WhatsApp Manager, with a preview.

 – 2026-12-12 · WhatsApp alerts

### Added
- Each enquiry sends a WhatsApp message to your team (`LEAD_WHATSAPP_TO`) with the reference, name, mobile, home, visit type, advisor and message, through Meta's official WhatsApp Cloud API.
- An optional WhatsApp confirmation to the visitor with an approved template (`WHATSAPP_VISITOR_TEMPLATE`), at most 3 a day per number.
- Clear log messages for Meta's common errors (number not added as a test recipient, 24-hour window, unapproved template, expired token).

 – 2026-12-12 · One email per enquiry in the inbox

### Changed
- Every enquiry gets a reference (AE-7K2M9) in its subject and body, so Gmail no longer stacks different enquiries into one conversation, and the visitor and team can quote it.
- Removed hidden preview text from the emails, which spam filters can count against a message.

 – 2026-12-12 · Email code check and real mobile numbers

### Added
- Before an enquiry is sent, the visitor gets a 6-digit code by email and types it into the form. A wrong or someone else's address cannot submit. Codes last 10 minutes, allow 5 tries, and at most 5 codes per address and 300 in total go out per day.
- Mobile numbers are checked against each country's official numbering plan (libphonenumber-js): landlines and unused ranges are refused, and numbers are saved as +91 98200 12345.

### Not checked
- Whether a number is on WhatsApp: Meta's official API has no such check, and unofficial checkers risk bans.

 – 2026-12-12 · New email design

### Changed
- Both enquiry emails have a branded header, a photo card of the home with price and size, the advisor with call and WhatsApp buttons, and a phone-friendly layout.
- The confirmation also explains what happens next.

 – 2026-12-12 · Email and mobile checks

### Added
- A form does not submit when the email is badly formed, has a common typo (`gmial.com`), is a throwaway inbox, or its domain cannot receive mail (DNS check).
- Obviously fake mobile numbers (one repeated digit, straight counts) are rejected.
- At most 3 confirmation emails per address and 200 in total per day, to protect the sending account.

### Not checked
- Whether a particular mailbox exists, or a number is on WhatsApp. There is no official way to ask, and unofficial tools get sender accounts blocked.

 – 2026-12-12 · Confirmation email to the enquirer

### Added
- The person who fills in a form gets a confirmation email with the home, price, visit type and advisor. It never repeats their free text, so the form cannot be used to send someone else a message.
- The form says "We've emailed you a confirmation" when it went out.

### Changed
- Email is now required on every enquiry form, so the confirmation can be sent.
- Listing links are left out of emails while the site address is still the `.example` placeholder.

 – 2026-12-12 · Email straight from your Gmail

### Added
- The website can email each enquiry from your own Gmail or Google Workspace account with nodemailer, without any other service (`GMAIL_USER`, `GMAIL_APP_PASSWORD`). Sends plain text and HTML, replies go to the buyer, and the password is only sent over an encrypted connection.
- When Gmail is set up it is used instead of Resend, so one enquiry sends one email from the website. The webhook (Autoappy) still runs as before.

 – 2026-12-12 · Enquiries say which home

### Added
- "Enquire about this home" button at the top of every listing and on the mobile bar. It jumps to the enquiry form.
- Each enquiry sent to Autoappy now includes the home's name, price, area, address and link, plus the advisor's name, phone and email, and the sales address from `LEAD_EMAIL_TO`.

### Changed
- The enquiry email is laid out as a card: the home with a "View this home" button, the buyer's details, one-tap Call and Email buttons, and the advisor.

## [0.9.0] – 2026-12-12 · Enquiries by email and CRM

### Added
- Every enquiry form (site visit, advisor call-back, contact, free valuation) now sends an email to your sales team through Resend: visitor, mobile, property with price and link, visit type, advisor, message, and one-tap Call / WhatsApp links. Replying goes to the visitor.
- Option to copy the listing's advisor on each lead (`LEAD_CC_ADVISOR`).
- Optional webhook (`LEAD_WEBHOOK_URL`) posts each lead as JSON to a CRM, Google Sheet, Zapier or Make, with an optional shared secret.
- `.env.example` listing every setting; setup steps in the README.
- Hidden spam-trap field that quietly drops simple bots.

### Changed
- If the email or CRM service is down, the visitor sees "Sorry, we couldn't send that just now. Please try again, or call or WhatsApp us." and the form keeps what they typed. With nothing set up, leads are still only logged, as before.

## [0.8.0] – 2026-12-12 · Launch readiness: SEO and checks

### Added
- `sitemap.xml` with every listing, city search, advisor and main page (41 addresses), and `robots.txt` pointing to it (the personal Saved page is kept out of search).
- Structured data for Google: each listing is marked up as a schema.org `RealEstateListing` with price in INR, sale or rent, BHK, baths, carpet area, address with city, state and PIN code, and map position. The site is marked up as a `RealEstateAgent` with phone, email, office and cities served.
- Canonical URL on listing pages, and default share-preview settings (Open Graph, `en_IN`).
- `site.url` in `src/lib/site.ts`: set this to the real domain before launch. It is a placeholder (`aurelia-estates.example`) for now.

### Checked
- Crawled every internal link (58 pages): no broken links.
- Phone check (390 px) of Projects, Home loan, Sell, Contact, advisor profile, city search, Saved and the menu: nothing wider than the screen.

## [0.7.0] – 2026-12-12 · Realistic 360° photo tours

### Added
- Realistic 360° photo tours on home listings (apartments, penthouses, villas, independent and row houses):
  - Look all around each room in real photos: drag, scroll or pinch to zoom, arrow keys; slow auto-rotate until you touch it.
  - Door markers in the photo take you to the next room, with a fade between rooms. A room strip at the bottom jumps to any room.
  - Full-screen mode, reset view, pause auto-rotate. Works on phones (touch and pinch, wider view in portrait).
  - The next rooms preload in the background so moving between rooms is quick.
- Homes now have a **360° photos | 3D model** switch. The tour opens on the realistic photos, and the 3D model (dollhouse, walk-through, floor plan) is one click away. Offices, shops, warehouses and plots keep the 3D model.
- Two sample tours (apartment: living & dining with a balcony view, kitchen, bedroom, en-suite; villa: living room, kitchen & dining, master bedroom, bathroom), built from 7 CC0 photos from Poly Haven, resized to 4096×2048 (4.4 MB in total, in `public/tours/`). They carry a "Sample 360° photos, not this exact home" label.
- A listing can have its own real tour: shoot each room with a 360° camera and set `panoTour` on the listing (see `src/lib/panoramas.ts`).

## [0.6.0] – 2026-12-12 · Advisors, sell, contact & saved pages

### Added
- `/agents`: all advisors with rating, deals, localities, languages, and Call / WhatsApp / Email buttons. "Advisors" added to the main menu.
- `/agents/[slug]`: advisor profile with bio, experience, their listings and a call-back form.
- `/sell`: owner page explaining benefits (free valuation, photos and 3D tour, verified buyers, paperwork, pay on success), how it works, and a free valuation form at `/sell#valuation`.
- `/contact`: call, WhatsApp, email, office hours (IST), head office and city desks with the local advisor.
- `/saved`: shortlist of properties saved with the heart button, kept in the browser.
- Friendly 404 page.
- README with how to run the site and where to change brand, listings, advisors and photos.

### Fixed
- Enquiry forms no longer clear what the visitor typed when a field has an error.

## [0.5.0] – 2026-12-12 · India edition

Based on research into how Indian portals such as 99acres, MagicBricks, Housing.com and NoBroker present listings.

### Changed
- Whole site switched to India: prices in ₹ with lakh/crore ("₹1.35 Cr", "₹85 L", "₹75,000 /month"), Indian number grouping, +91 phone numbers and an Indian office address.
- 19 sample listings in 7 cities and 15 real localities: Mumbai (Worli, Powai, Kharghar, BKC, Bhiwandi), Bengaluru (Whitefield, Sarjapur Road), Pune (Hinjewadi, Baner), Gurugram (Golf Course Road, Dwarka Expressway), Hyderabad (Gachibowli, Kokapet), Noida (Sector 150) and Chennai (OMR). Project and builder names are fictional, marked "(sample)", and RERA numbers are placeholders ending in XXXX.
- Indian listing details: BHK, RERA carpet area and super built-up area, price per sq ft (carpet), RERA number with a "verify on your state RERA site" note, possession date, builder, floor, facing, furnishing, maintenance, and security deposit for rentals. Plots show sq ft and sq yd.
- "Off-plan" is now "Under construction / New launch". Payment plans are construction-linked (for example 10:80:10) and end "On possession".
- Search: city dropdown, search by locality, project or builder, BHK filter, ₹ budget steps from 25 L to 20 Cr (rent ₹15K to ₹5 L), and a Plots tab. Indian property types: Independent House, Row House, Office Space, Shop / Showroom, Plot.
- Home page: Indian hero, "Explore homes across India" city tiles, RERA-registered projects, NRI-friendly text, and Indian advisors and testimonials (placeholders).
- EMI calculator in ₹: 8.5% default rate, 20-year tenure, and minimum down payment following RBI loan-to-value caps (10 / 20 / 25%).
- Enquiry form: a mobile number is required and checked as an Indian 10-digit mobile number (NRIs can enter +country code). Email is optional. Visit options: Site visit, Video call, Call me back.
- 3D tour and floor plan: room sizes in sq ft. The plot view shows feet and sq yd, and setbacks scale to small plots (such as 40×60 ft).

### Added
- `/projects`: new launches grouped by city, with builder, possession date, RERA number and payment plan.
- `/home-loan`: EMI calculator and a "before you apply" guide (down payment, documents, floating rates, tax benefits).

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
