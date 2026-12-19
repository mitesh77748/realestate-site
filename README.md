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

## Receiving enquiries (email and CRM)

Every form (site visit, advisor call-back, contact, free valuation) goes through `src/app/actions.ts` and `src/lib/leads.ts`.

**Email from Gmail / Google Workspace (no extra service):** turn on 2-Step Verification for the account, create an app password (Google Account → Security → App passwords), and set `GMAIL_USER`, `GMAIL_APP_PASSWORD` and `LEAD_EMAIL_TO`. Gmail allows about 500 emails a day (2,000 on Workspace). To stay out of spam, the domain needs SPF with `include:_spf.google.com`, DKIM turned on in Google Admin, and a DMARC record.

Or use Resend instead:

1. **Email:** create a free account at [resend.com](https://resend.com), verify your domain, and create an API key.
2. Copy `.env.example` to `.env.local` (or add the same values in your hosting dashboard, e.g. Vercel → Settings → Environment Variables) and fill in `RESEND_API_KEY`, `LEAD_EMAIL_TO` and `LEAD_EMAIL_FROM`. Set `LEAD_CC_ADVISOR=true` to copy the listing's advisor.
3. **CRM or Google Sheet (optional):** set `LEAD_WEBHOOK_URL` to any address that accepts JSON: a Zapier/Make hook, a Google Apps Script web app, or your CRM's webhook.
4. Restart the site.

Each email names the visitor, mobile, the property with its price and link, the visit type, the advisor and the message, with one-tap Call and WhatsApp links, and replying goes straight to the visitor. If no service is set up, leads are only written to the server log. If a service is down, the visitor sees an error asking them to call or WhatsApp, and what they typed is kept. A hidden field quietly drops simple spam bots.

## Versions

Every major change is a git tag with notes in [CHANGELOG.md](CHANGELOG.md). Run `git tag -n` to list them.


## WhatsApp updates through Auto Appy

Every WhatsApp the site sends (the sign-in code, the enquiry confirmation, member updates, the team alert and the replies to STOP/START) is one post of `kind: "wa"` to your Auto Appy workflow, with `waTo`, `waText`, `waFooter`, `waButton` and `waLink`. **One** Custom API step in the workflow (condition: `kind` is `wa`) sends it to Meta as an interactive message: the text, then the STOP line, with one button that opens the link. No Meta templates are needed.

1. Paste your Meta access token into that step's Authorization header (keep "Bearer " before it) and set the step Live.
2. In `.env.local` set `AUTOAPPY_WHATSAPP=on` and `LEAD_WHATSAPP_TO=` (the team number).
3. Interactive messages only reach people who messaged your WhatsApp number in the last 24 hours. While your Meta app is in test mode, add each test phone to Meta's allowed recipient list.

## WhatsApp confirmation to visitors (Meta WhatsApp Cloud API)

After an enquiry, the visitor gets a WhatsApp confirmation with a photo of the home, through Meta's official API (no ban risk). Your team still gets the email.

1. On developers.facebook.com, open your app → WhatsApp → API Setup. Copy the **access token** and the **Phone number ID** into `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.
2. Create the template in `docs/whatsapp-template.md` and wait for approval.
3. With Meta's test number, messages only reach phones added under **To** on API Setup (up to 5).
4. When you move to your own number, change only the token and Phone number ID.
