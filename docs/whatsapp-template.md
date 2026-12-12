# WhatsApp confirmation template

The website sends this message to every visitor after their enquiry. Create it once in WhatsApp Manager. Preview: `screenshots/v0.18-whatsapp/confirmation-preview.png`.

## Create it

1. Go to business.facebook.com → **WhatsApp Manager** → **Message templates** → **Create template**.
2. **Category:** Utility. **Type:** Default.
3. **Name:** `enquiry_confirmation` (must match `WHATSAPP_VISITOR_TEMPLATE` in `.env.local`).
4. **Language:** English (that is `en`; if you pick English (US), set `WHATSAPP_TEMPLATE_LANG=en_US`).
5. **Variable type:** Number.
6. Fill in the parts below, add the sample values Meta asks for, and **Submit**. Approval usually takes minutes.

## Header

Choose **Media → Image**. Upload any house photo as the sample. The website sends the real photo of the home each time.

## Body

Copy exactly, including the `{{1}}`…`{{6}}`:

```
Hello {{1}}, thank you for your enquiry! 🏡

We have received your request, and your advisor will call you within one working day.

📋 *Reference:* {{2}}
🏠 *Home:* {{3}}
💰 *Price:* {{4}}
📅 *You asked for:* {{5}}
👤 *Your advisor:* {{6}}

Reply to this message if you have any questions.
```

Sample values (Meta asks for these when you submit):

| Variable | Sample |
|---|---|
| {{1}} | Rutuja |
| {{2}} | AE-C62GU |
| {{3}} | Amaya Villas – 4 BHK Villa |
| {{4}} | From ₹4.75 Cr |
| {{5}} | Site visit |
| {{6}} | Priya Iyer (+91 98450 00102) |

## Footer

```
Reply STOP to stop receiving messages
```

## Button

Add one **Call phone number** button (under "Call to action"):

- **Button text:** `Call us`
- **Country:** India (+91)
- **Phone number:** your office number

The visitor taps it to call you in one go. The website doesn't send anything for this button, so it needs no code change.

## STOP replies (protects your number)

When someone replies **STOP** (also: unsubscribe, cancel, stop promotions, band, बंद), the website records the number, sends one last "you won't get more messages" reply, and never sends that number another template. **START** turns messages back on. Handling STOP quickly matters: people who can't stop messages block or report you, which lowers your number's quality rating.

Set it up once the site is online (Meta must reach it over the internet):

1. In `.env.local` / hosting settings, set `WHATSAPP_VERIFY_TOKEN` (any text you choose) and `WHATSAPP_APP_SECRET` (developers.facebook.com → your app → App settings → Basic → App secret).
2. developers.facebook.com → your app → WhatsApp → **Configuration** → Webhook → **Edit**:
   - Callback URL: `https://YOUR-SITE/api/whatsapp/webhook`
   - Verify token: the same text as `WHATSAPP_VERIFY_TOKEN`
3. Under Webhook fields, **Subscribe** to `messages`.

The list of numbers that said STOP is kept in `.data/whatsapp-optout.json` on the server.

## Category

Meta currently shows this template as **Marketing**. A confirmation of the visitor's own enquiry is a Utility message, which costs less and is delivered more reliably. If you can, edit it and choose **Utility**; Meta decides in the end.

## Tips

- Keep it factual (no offers or discounts), or Meta may move it to the Marketing category, which costs more.
- Don't change the order or number of variables: the website sends exactly 6, plus the photo.
- Made it without an image? Set `WHATSAPP_VISITOR_HEADER=none`.
