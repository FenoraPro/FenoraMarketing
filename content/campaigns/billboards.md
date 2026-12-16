# Fenora — The Billboards

Nine single-idea ads in the style of the out-of-home billboard references: one
large line of type, one clear product truth, a real Fenora product screen or a
window image, and a plain next step.

**What changed from the renovation campaign:** these ads sell what Fenora is
today. Every claim comes from the published pages on fenora.pro. Sam and
Customs & HMRC are not mentioned because both are still in development. The
`Fenora configurator · real product render` tag on G2 and the product screens
on E2 and F1 use Fenora's own published media.

- **3 boards, 9 ads.** All art is 1080 × 1350 px, 4:5 JPEG, under 300 KB, at
  `/campaigns/<file>.jpg`.
- **Copy:** British English, no exclamation marks, no emoji, no hype words.
  Instagram uses 6 lowercase hashtags and ends with "link in bio". Facebook
  uses 2 hashtags and one clean `https://fenora.pro/...` link on its own line.
- **Posting plan for Wednesday 16 December 2026 (UK time, GMT):**
  - **E1** — published now to Facebook and Instagram.
  - **E2** — scheduled for **14:00 UK time** (14:00 UTC) to Facebook and Instagram.
  - **E3** — scheduled for **18:00 UK time** (18:00 UTC) to Facebook and Instagram.
  - **F1–G3** — six drafts, ready to publish later.
- **Scheduling:** the desk stores `scheduledAt`. Two Vercel Schedules in `vercel.json`
  call `POST /api/cron` at 14:00 and 18:00 UK time, and `.github/workflows/publish-scheduled.yml`
  calls it every five minutes as a backup. `scripts/seed-billboards.mjs` creates the
  posts and publishes E1.
- **Hosting:** images are served from `https://fenoramarketing.vercel.app/campaigns/<file>.jpg`.

## The boards

### Board E — The Offer

The direct-response board. Cream and butter type on deep Fenora green, one real
product screen, two full-bleed window photographs. Each ad carries one clear
next step and the published offer: 60 days free, no card, then £95 a month
excluding VAT.

### Board F — Show Your Working

The product-truth board. Bold stacked lines, bright sky blue and butter yellow,
craft photography and Fenora's own product screens. Draw it, price it, send it;
your costs, your margin, your quote; signed once, built the same.

### Board G — Plain Sight

The brand board. Fenora's own line — *Built around the work. Connected by every
detail.* — over dusk photography; a product-only poster built around Fenora's
sash renders; and the whole job set as a seven-word list beside an open window.

## The ads

### E1 · 60 days free

- **Status:** Published now — 16 December 2026, morning UK time
- **Image:** [`e1-sixty-days-free.jpg`](../../public/campaigns/e1-sixty-days-free.jpg) — `https://fenoramarketing.vercel.app/campaigns/e1-sixty-days-free.jpg`
- **Alt text:** A deep green billboard with large cream and yellow type reading Free for 60 days. The whole platform. On the right is a sunlit room with a tall black-framed window and a wooden chair. Text at the bottom reads Start free at fenora.pro.

**Facebook**

> The whole platform. Free for 60 days.
>
> A real Fenora workspace with your own branding and up to five quotes a month. No card needed. After 60 days, the core platform is £95 a month excluding VAT.
>
> Start your 60-day free trial: https://fenora.pro/welcome?trial=1
>
> #fenora #windowanddoor

**Instagram**

> The whole platform. Free for 60 days.
>
> A real Fenora workspace with your own branding and up to five quotes a month. No card needed. After 60 days, the core platform is £95 a month excluding VAT.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

### E2 · One job, one record

- **Status:** Scheduled — 16 December 2026, 14:00 UK time (GMT)
- **Image:** [`e2-one-job-one-record.jpg`](../../public/campaigns/e2-one-job-one-record.jpg) — `https://fenoramarketing.vercel.app/campaigns/e2-one-job-one-record.jpg`
- **Alt text:** A dark green billboard reading One job. One record. From first enquiry to final delivery. Below is a screenshot of Fenora's CRM pipeline with jobs arranged by stage.

**Facebook**

> One job. One record.
>
> The enquiry, quote, survey, purchase orders, fitting visit and delivery sit on the same Fenora job record. Nothing is typed twice, and the specification the customer signed is the one that gets built.
>
> See how Fenora works: https://fenora.pro/how-it-works
>
> #fenora #windowanddoor

**Instagram**

> One job. One record.
>
> The enquiry, quote, survey, purchase orders, fitting visit and delivery sit on the same Fenora job record. Nothing is typed twice.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

### E3 · £95 a month

- **Status:** Scheduled — 16 December 2026, 18:00 UK time (GMT)
- **Image:** [`e3-95-a-month.jpg`](../../public/campaigns/e3-95-a-month.jpg) — `https://fenoramarketing.vercel.app/campaigns/e3-95-a-month.jpg`
- **Alt text:** A white sash window in red brick behind dark green leaves, with a lamp glowing inside. Large cream and yellow type reads £95 a month. The whole platform. The survey app included.

**Facebook**

> £95 a month for the core platform.
>
> Every available module, the survey app, the mobile field app and one surveyor seat are included. Extra team or surveyor seats are £15 a month each. Prices exclude VAT. Start with 60 days free — no card needed.
>
> See pricing: https://fenora.pro/pricing
>
> #fenora #windowanddoor

**Instagram**

> £95 a month for the core platform.
>
> Every available module, the survey app, the mobile field app and one surveyor seat are included. Extra team or surveyor seats are £15 a month each. Prices exclude VAT. No card needed.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

### F1 · Draw it. Price it. Send it.

- **Status:** Draft
- **Image:** [`f1-draw-it-price-it-send-it.jpg`](../../public/campaigns/f1-draw-it-price-it-send-it.jpg) — `https://fenoramarketing.vercel.app/campaigns/f1-draw-it-price-it-send-it.jpg`
- **Alt text:** A sky blue billboard with large dark green type reading Draw it. Price it. Send it. One configuration becomes the drawing, the price and a branded quote your customer can sign online. Below is a screenshot of a Fenora quotation.

**Facebook**

> Draw it. Price it. Send it.
>
> Configure each window or door once. Fenora turns that specification into the drawing, the price and a branded quotation your customer can accept and sign online.
>
> See the configurator: https://fenora.pro/platform/configurator
>
> #fenora #windowanddoor

**Instagram**

> Draw it. Price it. Send it.
>
> Configure each window or door once. Fenora turns that specification into the drawing, the price and a branded quotation your customer can accept and sign online.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

### F2 · Your costs. Your margin. Your quote.

- **Status:** Draft
- **Image:** [`f2-your-costs-your-margin-your-quote.jpg`](../../public/campaigns/f2-your-costs-your-margin-your-quote.jpg) — `https://fenoramarketing.vercel.app/campaigns/f2-your-costs-your-margin-your-quote.jpg`
- **Alt text:** A butter yellow billboard reading Your costs. Your margin. Your quote. Beside the type is a close-up photograph of a brass hinge being fitted to a timber window with a chisel.

**Facebook**

> Your costs. Your margin. Your quote.
>
> Fenora prices every configured unit from your own material, glass, hardware and fitting rates. Send a branded, drawn quotation your customer can accept and sign online.
>
> See quoting and margin: https://fenora.pro/platform/quoting
>
> #fenora #windowanddoor

**Instagram**

> Your costs. Your margin. Your quote.
>
> Fenora prices every configured unit from your own material, glass, hardware and fitting rates. Send a branded, drawn quotation your customer can accept and sign online.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

### F3 · Signed once. Built the same.

- **Status:** Draft
- **Image:** [`f3-signed-once-built-the-same.jpg`](../../public/campaigns/f3-signed-once-built-the-same.jpg) — `https://fenoramarketing.vercel.app/campaigns/f3-signed-once-built-the-same.jpg`
- **Alt text:** A sunlit joinery workshop with a timber window frame on the workbench. Large cream and yellow type reads Signed once. Built the same. The accepted quote becomes the purchase orders, unit drawings, labels and production timeline.

**Facebook**

> Signed once. Built the same.
>
> When the customer accepts and signs, the same specification becomes the purchase orders, unit drawings, labels and production timeline. There is no second version of the job to reconcile.
>
> See production: https://fenora.pro/platform/production
>
> #fenora #windowanddoor

**Instagram**

> Signed once. Built the same.
>
> When the customer accepts and signs, the same specification becomes the purchase orders, unit drawings, labels and production timeline. There is no second version of the job to reconcile.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

### G1 · Built around the work

- **Status:** Draft
- **Image:** [`g1-built-around-the-work.jpg`](../../public/campaigns/g1-built-around-the-work.jpg) — `https://fenoramarketing.vercel.app/campaigns/g1-built-around-the-work.jpg`
- **Alt text:** A dark room at dusk with a tall window looking onto a deep blue evening sky and a warm lamp glowing beside it. Large cream and yellow serif type reads Built around the work. Connected by every detail.

**Facebook**

> Built around the work. Connected by every detail.
>
> Fenora is software for the window and door trade: enquiries, quoting, surveys, production, fitting and delivery on one job record, from the first enquiry to the last detail.
>
> Start your 60-day free trial: https://fenora.pro/welcome?trial=1
>
> #fenora #windowanddoor

**Instagram**

> Built around the work. Connected by every detail.
>
> Fenora is software for the window and door trade: enquiries, quoting, surveys, production, fitting and delivery on one job record, from the first enquiry to the last detail.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

### G2 · Made to measure

- **Status:** Draft
- **Image:** [`g2-made-to-measure.jpg`](../../public/campaigns/g2-made-to-measure.jpg) — `https://fenoramarketing.vercel.app/campaigns/g2-made-to-measure.jpg`
- **Alt text:** Two black timber sash window renders in front of a yellow disc on a pale pink billboard. Large dark green type reads Made to measure. Priced the same way.

**Facebook**

> Made to measure. Priced the same way.
>
> Fenora is built for made-to-measure work. Configure each unit to the millimetre, draw it as it will be made, and price it from your own rates.
>
> Start your 60-day free trial: https://fenora.pro/welcome?trial=1
>
> #fenora #windowanddoor

**Instagram**

> Made to measure. Priced the same way.
>
> Fenora is built for made-to-measure work. Configure each unit to the millimetre, draw it as it will be made, and price it from your own rates.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

### G3 · Find. Survey. Quote. Win.

- **Status:** Draft
- **Image:** [`g3-find-survey-quote-win.jpg`](../../public/campaigns/g3-find-survey-quote-win.jpg) — `https://fenoramarketing.vercel.app/campaigns/g3-find-survey-quote-win.jpg`
- **Alt text:** A cream billboard with a tall photograph of an open white window looking onto green trees. Large stacked type reads Find. Survey. Quote. Win. Build. Fit. Deliver. Below it reads One job record, from first enquiry to final delivery.

**Facebook**

> Find. Survey. Quote. Win. Build. Fit. Deliver.
>
> One platform for the whole window and door job: CRM, window configurator, quoting, site surveys, production, installations and deliveries. Each stage works from what the last one recorded.
>
> See the platform: https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Find. Survey. Quote. Win. Build. Fit. Deliver.
>
> One platform for the whole window and door job: CRM, window configurator, quoting, site surveys, production, installations and deliveries. Each stage works from what the last one recorded.
>
> Start your 60-day free trial — link in bio.
>
> #fenora #windowanddoor #joinery #fenestration #windows #doors

---

## Links used

| Ad | Facebook link | Landing page |
|---|---|---|
| E1 | https://fenora.pro/welcome?trial=1 | Free 60-day trial start |
| E2 | https://fenora.pro/how-it-works | How a job moves through Fenora |
| E3 | https://fenora.pro/pricing | Published prices |
| F1 | https://fenora.pro/platform/configurator | Window configurator |
| F2 | https://fenora.pro/platform/quoting | Quoting & margin |
| F3 | https://fenora.pro/platform/production | Production |
| G1 | https://fenora.pro/welcome?trial=1 | Free 60-day trial start |
| G2 | https://fenora.pro/welcome?trial=1 | Free 60-day trial start |
| G3 | https://fenora.pro/platform | The platform |

Every link uses `https://fenora.pro` directly, with no shorteners or tracking
parameters. Instagram captions cannot carry clickable links, so every caption
ends with "link in bio".

## Limits and checks

| Rule | Limit | What this campaign does |
|---|---|---|
| Instagram caption | 2,200 characters | Longest is 332 characters |
| Facebook post | 63,206 characters | Longest is 314 characters |
| Instagram image | JPEG, 4:5 to 1.91:1, max 8 MB | 1080 × 1350 JPEG (exact 4:5), under 300 KB each |
| Instagram hashtags | 4 to 6 lowercase | 6 on every Instagram caption |
| Facebook hashtags | 0 to 2 | 2 on every Facebook caption |
| Posts kept in the desk | 200 latest | 25 in total after seeding (16 renovation + 9 billboards) |

## Files

- `public/campaigns/e*.jpg`, `f*.jpg`, `g*.jpg` — the 9 billboard JPEGs.
- `content/campaigns/billboards.json` — copy source and slot for all 9 ads.
- `content/campaigns/billboards.md` — this campaign book.
- `scripts/seed-billboards.mjs` — checks images, creates the 9 posts, publishes E1
  now, schedules E2 at 14:00 and E3 at 18:00 UK time. Run with `SOCIAL_API_URL`
  and `SOCIAL_API_KEY`.
- `vercel.json` — Vercel Schedules at 14:00 and 18:00 UK time; both call `POST /api/cron`.
- `.github/workflows/publish-scheduled.yml` — calls `POST /api/cron` every five
  minutes as a backup, so due posts publish without anyone at the keyboard.

Photography: the window, interior and joinery images come from the earlier
campaign set. Product screens and the sash renders are Fenora's published
media from fenora.pro. The Fenora wordmark is from fenora.pro. Typefaces:
Instrument Sans, Instrument Serif, JetBrains Mono.
