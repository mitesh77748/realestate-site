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

In India most people read WhatsApp, not email, so every customer message can also go on WhatsApp:
enquiry confirmations, site-visit bookings and changes, offer replies, new homes for a saved search,
and saved-home reminders. The team can also get every new enquiry on WhatsApp.

- Members choose it: "Send me updates on WhatsApp" at sign-up and on the account page. It needs a
  mobile number. Nobody gets WhatsApp messages without saying yes, and a STOP reply ends them.
- At most 5 updates a day to one person. A member with email turned off but WhatsApp on gets WhatsApp only.
- The Auto Appy workflow "Website enquiry → emails + WhatsApp" sends them with four plain
  **Custom API** steps that call Meta's official WhatsApp API directly
  (`POST https://graph.facebook.com/v23.0/<Phone Number ID>/messages`). Each step shows the exact
  message it sends, so it is easy to read and change:
  - enquiry confirmation (template `enquiry_confirmation`, when kind = lead),
  - member updates (template `aurelia_update`, when kind = notice or saved),
  - team alert for new enquiries (template `aurelia_update`, to the team number),
  - STOP reply confirmation (plain text, when kind = stop).
  They stay Draft until the access token is added.

To turn it on:
1. In Meta WhatsApp Manager, create and get approved a **Utility** template named `aurelia_update`,
   language English, body: `Hi {{1}}, {{2}} Details: {{3}} — Aurelia Estates. Reply STOP to stop WhatsApp messages.`
   (also `enquiry_confirmation` for enquiries, if not done yet).
2. In Auto Appy, open each of the four Custom API steps. In **Headers**, replace
   `PASTE_YOUR_META_ACCESS_TOKEN_HERE` with your Meta access token (a permanent System User token
   from Meta Business Settings). Keep the word `Bearer ` in front. Then set the steps Live.
3. In `.env.local`: `AUTOAPPY_WHATSAPP=on`, and `LEAD_WHATSAPP_TO=` your team's WhatsApp number for enquiry alerts.

## WhatsApp confirmation to visitors (Meta WhatsApp Cloud API)

After an enquiry, the visitor gets a WhatsApp confirmation with a photo of the home, through Meta's official API (no ban risk). Your team still gets the email.

1. On developers.facebook.com, open your app → WhatsApp → API Setup. Copy the **access token** and the **Phone number ID** into `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.
2. Create the template in `docs/whatsapp-template.md` and wait for approval.
3. With Meta's test number, messages only reach phones added under **To** on API Setup (up to 5).
4. When you move to your own number, change only the token and Phone number ID.
