# Fenora — Clean (campaign N01 to N14)

Fourteen posters for Facebook and Instagram, written and designed on
17 December 2026. They replace the seven scheduled Break Room posts and the
seven posts that were already live, in one consistent, minimal system: Archivo
type, the Fenora logo, flat colour fields, real photographs and real product
screens.

- **What was deleted:** the seven scheduled posts C3 to C9 (Break Room 03 to 09).
  A copy of their records is in `.data/deleted-scheduled-backup-2026-12-17.json`
  (local, untracked). C3 was due at 17:30 UTC and was removed before it fired.
- **What could not be removed:** the seven posts already published to the real
  Facebook Page (Fenora Pro) and Instagram (@fenora.pro): `P1 · Measure twice.
  Type once.`, `C1 · Break Room 01`, `C2 · Break Room 02`, `E1`, `E2`, `E3` and
  `A1 · The Renovation — A new Fenora`. The publish API cannot unpublish or
  edit a live post; those must be removed or archived in Meta Business Suite by
  hand if wanted. The new posts below supersede them.
- **Status of the new campaign:** all 14 are scheduled in the desk for both
  platforms, three UK slots a day from Friday 18 December to Tuesday
  22 December 2026. Nothing is published yet. The first post, N01, is due at
  12:30 GMT on 18 December.
- **Images:** `public/campaigns/clean/<slug>.jpg` — served at
  `https://fenoramarketing.vercel.app/campaigns/clean/<slug>.jpg`.
- **Gallery:** the clean campaign and the Christmas special are shown on one
  page at `https://fenoramarketing.vercel.app/campaigns/clean/` (short link
  `https://fenoramarketing.vercel.app/posters`). The Christmas special also has
  its own page at `https://fenoramarketing.vercel.app/campaigns/christmas/`
  (short link `https://fenoramarketing.vercel.app/christmas`). Both are in the
  desk under the **Posters** tab. Every post row in the desk also shows its
  poster thumbnail.
- **Spec for every poster:** 1080 × 1350 px, 4:5 JPEG, 94 to 231 KB.

## The direction

The user's brief: cleanliness, professionalism, minimalism. Archivo. The
Fenora logo. No AI traces, no random italic words, no useless sections. The
reference posters share a grammar: big grotesk headline on a flat field, one
fairly treated image, a small logo top left, an index top right, a tiny footer.
That grammar is kept. The drama of the references (lens flares, neon overlays,
blurred motion) is not; the work and the product are the subject.

### Design system

| Element | Rule |
| --- | --- |
| Typeface | Archivo only, six weights (400, 500, 600, 700, 800, 900), latin, OFL. No italic, no second font. |
| Headline | Uppercase Archivo 800, tracking -2% to -3%, two lines where possible, period at the end. One size by fit, about 78 to 118 px. |
| Support line | Archivo 500, 26.5 px, line height 35 px, max two lines, 86 to 92% opacity. The one sentence that explains the headline. |
| Header | Fenora mark (24 px tall) with the wordmark FENORA in Archivo 800, 27 px, tracking 0.14em, at 64 px from the left. Index `NN / 14` in Archivo 700, 17 px, tracking 0.16em, right aligned at 1016 px. |
| Footer | Left: `fenora.pro` in Archivo 700, 25 px. Right: `60 DAYS FREE · NO CARD` in Archivo 600, 18.5 px, tracking 0.16em. Baseline 1292 px. |
| Colours | Pine `#0B2B24`, paper `#F3EDDF`, cream `#FBF6EA`, butter `#F2CB47`, red `#E9522E`, ink `#0C1411`, white cards. |
| Product screens | Real Fenora screens inside white cards, radius 22 px, 1.5 px hairline border, soft shadow. Never tilted, never inside a fake device. |
| Photographs | Four library photographs, cropped full width, dark scrim at the headline end only. |
| Don'ts | No italic, no second typeface, no underlines, no badges, no starbursts, no fake UI, no AI-generated imagery, no emoji, no exclamation marks. |

The four layout families repeat across the set so the grid reads as one
campaign:

1. **Photo cover** (pine/neutral scrim, cream type): N01, N04, N14.
2. **Photo split** (photo top 840 px, paper panel below): N02.
3. **Colour field + product card** (pine, paper, butter or red): N03, N05 to N13.
4. Butter carries the two drawing and AI screens (N06, N11); red carries the
   headline report screen (N09).

### Copy rules applied

- British English. No exclamation marks, no emoji, no em dashes, no hype words.
- Headline on the poster; the caption opens with the same line, then one idea
  per paragraph, then one quiet next step.
- Claims only from the published facts: 60-day free trial, no card, the whole
  platform, up to five quotes a month, then £95 a month excluding VAT for the
  core platform, £15 a month per extra seat, Planning Job Search £25 excluding
  VAT, survey app, mobile field app and one surveyor seat included.
- Instagram: 4 to 6 lowercase hashtags at the end and "Link in bio." Never a
  URL. Facebook: 0 to 2 lowercase hashtags at the end, with a `https://fenora.pro/`
  link where there is a next step.
- Alt text describes the poster, the screen and the footer.

## The 14 posts

| # | Name in the desk | Headline | Support line | Image behind the card | File |
| --- | --- | --- | --- | --- | --- |
| 01 | N01 · Built around the work. | BUILT AROUND THE WORK. | Software for the businesses that make and fit windows and doors. | Full-bleed photo: joiner in orange shirt drilling at a bench (164127) | `01-built-around-the-work.jpg` |
| 02 | N02 · Free for 60 days. | FREE FOR 60 DAYS. | The whole platform. Up to five quotes a month. After 60 days, £95 a month excluding VAT. | Photo top: timber window, white flowers, bowl (164033) | `02-free-for-60-days.jpg` |
| 03 | N03 · One record. Every stage. | ONE RECORD. EVERY STAGE. | Enquiries, quotes, surveys, production, fitting and delivery on one job record. | CRM pipeline screen on pine (164516, edited) | `03-one-record.jpg` |
| 04 | N04 · £95 a month. | £95 A MONTH. | The whole platform. The survey app, the mobile field app and one surveyor seat included. Prices exclude VAT. | Full-bleed photo: modern house at dusk (164250) | `04-95-a-month.jpg` |
| 05 | N05 · Find the next job. | FIND THE NEXT JOB. | Search UK planning applications and add the promising ones to your pipeline. Planning Job Search is £25, excluding VAT. | Look for jobs screen with UK map on paper (164807) | `05-find-the-next-job.jpg` |
| 06 | N06 · Drawn to the millimetre. | DRAWN TO THE MILLIMETRE. | Configure each unit once. Fenora draws it as it will be made and prices it from your own rates. | Sash drawing 800 × 1200, 530 panes, S/O 660 on butter (164555) | `06-drawn-to-the-millimetre.jpg` |
| 07 | N07 · Measure twice. Type once. | MEASURE TWICE. TYPE ONCE. | One configuration becomes the drawing, the price, the quote, the purchase order and the label. | 3D preview with dimensions and site options on pine (164632) | `07-measure-twice-type-once.jpg` |
| 08 | N08 · One survey. Every variation. | ONE SURVEY. EVERY VARIATION. | Record the survey once. Fenora flags any variation and shows what changed before the quote is revised. | Survey variation review screen on paper (164936) | `08-one-survey-every-variation.jpg` |
| 09 | N09 · Reports in plain English. | REPORTS IN PLAIN ENGLISH. | Ask for revenue by supplier, late deliveries, win rate or time from survey to installation. Fenora builds the report. | Ask Fenora report box on red (164845) | `09-reports-in-plain-english.jpg` |
| 10 | N10 · Know your margin. | KNOW YOUR MARGIN. | Margin by supplier. Profit by supplier. The recorded job contribution behind every figure. | Margin dashboard on pine (164831, edited) | `10-know-your-margin.jpg` |
| 11 | N11 · Fenora AI. | FENORA AI. | Prepare a quotation. Check this week's surveys. Draft a follow-up. Review upcoming deliveries. | Fenora AI conversation screen on butter (164954, edited, sidebar cropped) | `11-fenora-ai.jpg` |
| 12 | N12 · Signed once. Built the same. | SIGNED ONCE. BUILT THE SAME. | When the customer accepts, the same specification becomes the purchase orders, unit drawings, labels and production timeline. | Production timeline screen on pine (164528, edited) | `12-signed-once-built-the-same.jpg` |
| 13 | N13 · Every invoice. Every payment. | EVERY INVOICE. EVERY PAYMENT. | Scheduled payments and invoice due dates in one calendar. See what is due, what is settled and what is overdue. | Payment calendar on paper (164538, edited) | `13-every-invoice-every-payment.jpg` |
| 14 | N14 · Made to measure. | MADE TO MEASURE. | Fenora is built for the businesses that make, sell, survey and fit made-to-measure windows and doors. | Full-bleed photo: sunroom with red-framed windows (164153) | `14-made-to-measure.jpg` |

Copy, alt text and the `clean/<slug>.jpg` path for each post are in
`content/campaigns/clean.json`.

## Image library: names, emails and addresses removed

The 25 PNG screenshots uploaded on 17 December were reviewed; 24 remain in
`assets/image-library/` after one deletion. Each was read at full size and
every visible person or company name, email address, phone number and customer
address was replaced with a fictional one of the same length and style. The
`index.md` in that folder records every change and the full replacement map.

| File | What changed | How |
| --- | --- | --- |
| `Screenshot 2026-12-17 164411.png` | Mail inbox: account email, sender, preview text | `helloplanningindex@gmail.com` to `hello@planningindex.co.uk`; `Inessa, SEO PowerSuite` to `SEO PowerSuite`; `Noel` to `Mr Clark` and `Alex` in four preview lines; raw `&#39;` entities replaced with an apostrophe in two VapidKeys previews |
| `Screenshot 2026-12-17 164439.png` | Lead page: name and email | `Harper Leamson` to `Harlow Jameson` (header and lead name); `draft-pending@windows.local` to `hello@harlowjameson.co.uk`. Phone and company were empty and stayed empty |
| `Screenshot 2026-12-17 164516.png` | CRM pipeline: 18 contact and company names | 18 fictional names (Alex Hartman, Martin Hale, BEN MERCER, James Mallory, Daniel Marsh, Simon Dawson, Claire Sutton, Brian Lowe, Jack Bennett, Ana Cole, Sam Whittaker, Peter Walsh, Steven Ellis, Ian Watson, Adam Keller, Sarah Mitchell, Trellis Joinery, Ray Foster) |
| `Screenshot 2026-12-17 164528.png` | Production timeline: 11 names, 6 reference and status lines, suppliers | `Emanuele Falsanisi` to `Daniel Farrow`; `slawek test` to `sample test`; Re-Gen jobs to Maple Court 1-8, Beech House 181, Cedar House 75, Birch House 12, Elm Court 4, Oak Court 9; `David Moffitt` to David Marlow; `Alex Ottaway` to Alex Thornton; `Stuart Marshall` to Stuart Mason; `Karol`, `Bartek`, `Tomek` to Alder, Birch, Cedar; reference and status lines updated to match |
| `Screenshot 2026-12-17 164538.png` | Payment calendar: 11 entry titles | The same fictional names and jobs as the timeline, plus Alder House 10A and Ash Close 6; `Alex Ottaway` to Alex Thornton in two entries |
| `Screenshot 2026-12-17 164807.png` | Look for jobs: 6 planning references, 6 addresses | Fictional references (26/01784/HOUSE, 26/01183/LBC, EPF/1628/26, 26/1836/FUL, P/LBC/2026/04612) and fictional addresses (18 Ashgrove Road, 11 Elm Court, 14 Birchwood Road, Cedar House Mill Lane, Alder Farm Cottage, 9 Oak Close); councils, dates, descriptions and the map unchanged |
| `Screenshot 2026-12-17 164831.png` | Margin dashboard: title and supplier names | `In production - Karol` to `In production - Overview`; `Karol`, `Bartek`, `Tomek` in the chart and the table to Alder, Birch, Cedar |
| `Screenshot 2026-12-17 164954.png` | Fenora AI sidebar | Conversation title `Prepare a quotation for oline qu…` to `Prepare a quotation` |
| `Screenshot 2026-12-17 164914.png` | Large Mail inbox | Deleted (not edited): too much personal data in one frame (phone numbers, addresses, a Vercel code), and a duplicate of 164411 at a larger size |

- `Screenshot 2026-12-17 164206.png` (kitchen) was **not used**: it shows
  visible AI-generation artefacts. It stays in the library, unused.
- Every other library image was used unchanged, or is not needed in this set.
- The edited PNGs replace the originals in `assets/image-library/`. The
  original files remain in git history (commit `5c6222e`).
- The repository is public. If complete removal of the originals is wanted,
  rewriting git history is a separate, destructive step and was not taken.

## Checks

| Rule | Limit | Result |
| --- | --- | --- |
| Posts | 14, replacing the 7 scheduled and 7 published | 14 drafts created, both platforms |
| Image | 1080 × 1350, 4:5 JPEG, under 1 MB | all 14 pass, 94 to 231 KB |
| Fonts | Archivo only | weights 400, 500, 600, 700, 800, 900 files registered; no other family |
| Wordmark | Fenora mark + FENORA | every poster, top left |
| Index and footer | NN / 14, fenora.pro, 60 DAYS FREE · NO CARD | every poster |
| Exclamation marks, emoji, em dashes | none | none |
| Instagram | 4 to 6 lowercase hashtags at the end, "Link in bio." | 6 hashtags, no URL |
| Facebook | 0 to 2 lowercase hashtags, link allowed | 2 hashtags, one link |
| Alt text | describes the image | 299 to 371 characters each |
| Claims | published facts only | see copy rules above |
| Published by this work | none | all 14 are scheduled; the desk publishes them when due |

`scripts/seed-clean-posts.mjs` runs the copy checks, fetches all 14 live image
URLs to check HTTP 200, image/jpeg and file size, creates or updates the drafts
(never publishes, never schedules), and reads the desk back. Run it with
`node scripts/seed-clean-posts.mjs --check` to validate without writing.

## Schedule

All 14 posts are scheduled in the desk for both Facebook and Instagram. They
use the three daily slots the desk already runs: 08:00, 12:30 and 17:30 UK
time (GMT in December). The 08:00 slot on 18 December had passed when the
schedule was set, so 18 December has two posts and the next four days have
three each. Posts go out in campaign order, N01 to N14.

| # | Post | Date | UK time | UTC |
| --- | --- | --- | --- | --- |
| 01 | N01 · Built around the work. | Fri 18 Dec 2026 | 12:30 | 12:30Z |
| 02 | N02 · Free for 60 days. | Fri 18 Dec 2026 | 17:30 | 17:30Z |
| 03 | N03 · One record. Every stage. | Sat 19 Dec 2026 | 08:00 | 08:00Z |
| 04 | N04 · £95 a month. | Sat 19 Dec 2026 | 12:30 | 12:30Z |
| 05 | N05 · Find the next job. | Sat 19 Dec 2026 | 17:30 | 17:30Z |
| 06 | N06 · Drawn to the millimetre. | Sun 20 Dec 2026 | 08:00 | 08:00Z |
| 07 | N07 · Measure twice. Type once. | Sun 20 Dec 2026 | 12:30 | 12:30Z |
| 08 | N08 · One survey. Every variation. | Sun 20 Dec 2026 | 17:30 | 17:30Z |
| 09 | N09 · Reports in plain English. | Mon 21 Dec 2026 | 08:00 | 08:00Z |
| 10 | N10 · Know your margin. | Mon 21 Dec 2026 | 12:30 | 12:30Z |
| 11 | N11 · Fenora AI. | Mon 21 Dec 2026 | 17:30 | 17:30Z |
| 12 | N12 · Signed once. Built the same. | Tue 22 Dec 2026 | 08:00 | 08:00Z |
| 13 | N13 · Every invoice. Every payment. | Tue 22 Dec 2026 | 12:30 | 12:30Z |
| 14 | N14 · Made to measure. | Tue 22 Dec 2026 | 17:30 | 17:30Z |

The desk publishes a due post when `POST /api/cron` runs: Vercel Schedules
call it every 15 minutes and at the named daily slots, and the GitHub Actions
workflow calls it every 5 minutes as a backup. Vercel can start a run up to
15 minutes late on the Hobby plan, so a post can go out a few minutes after
its slot. Each post goes to Facebook and Instagram together. To change a
time, edit the post in the desk; to stop a post, clear its schedule so it
returns to draft.

## Files

- `public/campaigns/clean/*.jpg` — the 14 posters.
- `public/campaigns/clean/index.html`, `gallery.css`, `fonts/` and `logo-*.png` — the public poster gallery.
- `content/campaigns/clean.json` — post name, image, alt text, Facebook and
  Instagram copy for each poster.
- `content/campaigns/clean.md` — this book.
- `scripts/seed-clean-posts.mjs` — validates and creates or updates the drafts
  (shared logic in `scripts/lib/campaign-seed.mjs`).
- `scripts/build-gallery.mjs` — builds the public gallery pages.
- `assets/image-library/` — the anonymised screenshots and `index.md`.
- `.data/clean-work/` — render scripts, fonts and 360 px previews (local,
  untracked).
- `.data/deleted-scheduled-backup-2026-12-17.json` — backup of the deleted
  scheduled posts (local, untracked).
