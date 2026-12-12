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

We have received your request, and your advisor will call you within one working hour.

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
Aurelia Estates · RERA-registered homes
```

## Buttons (optional)

Add three **Quick reply** buttons. They suit every enquiry, whether the visitor asked for a site visit, a video call or a call back:

| Button | What the visitor gets |
|---|---|
| `Call me now` | Your advisor calls them right away. |
| `Send floor plan & price` | You reply with the floor plan and price sheet. |
| `Show similar homes` | You send a few other homes in the same area and budget. |

When the visitor taps one, it arrives in your WhatsApp inbox, and you can then message them freely for 24 hours.

## Tips

- Keep it factual (no offers or discounts), or Meta may move it to the Marketing category, which costs more.
- Don't change the order or number of variables: the website sends exactly 6, plus the photo.
- Made it without an image? Set `WHATSAPP_VISITOR_HEADER=none`.
