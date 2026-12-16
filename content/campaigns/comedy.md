# Fenora — The Break Room

Nine comedy posts for Facebook and Instagram, written for the people who fit
windows, build on site and run the office. The job of this series is follows,
likes, comments and shares — not conversions. There are no links, no trial
offer, no pricing and no product pitch in any of these posts.

- **3 posts a day, 9 in total.** All art is 1080 × 1350 px, 4:5 JPEG, under
  300 KB, at `/campaigns/<file>.jpg`.
- **Copy:** British English, no exclamation marks, no emoji, no links. Every
  caption opens with a new line that adds to the image headline, then asks one
  easy question, then one follow call to action. Instagram uses 4–6 lowercase
  hashtags at the end; Facebook uses 0–2.
- **Call to action:** Facebook ends with `Follow Fenora Pro for more site
  humour.` or `...more workplace humour.` Instagram ends with
  `Follow @fenora.pro for more ...` before the hashtags.
- **Posting plan (UK time, GMT in December):**

  | Day | 08:00 | 12:30 | 17:30 |
  |---|---|---|---|
  | Thu 17 Dec 2026 | C1 Two types of fitter | C2 A quick catch-up | C3 Came with the van |
  | Fri 18 Dec 2026 | C4 Site WhatsApp, 07:02 | C5 Mitres and spoons | C6 Off duty |
  | Sat 19 Dec 2026 | C7 Employee of the month | C8 Stud in hi-vis | C9 Which Friday? |

  In UTC these are 08:00, 12:30 and 17:30 on each day: December is GMT.
- **Scheduling:** the desk stores `scheduledAt` in UTC.
  `scripts/seed-comedy.mjs` checks the caption rules in this file, creates and
  updates the nine posts, checks every image is live as a JPEG first, and
  verifies all nine are scheduled at the exact instant. `vercel.json` declares
  Vercel Schedules that call `POST /api/cron` every 15 minutes and daily at
  08:00, 12:30, 14:00, 17:30 and 18:00 UK time.
  `.github/workflows/publish-scheduled.yml` is configured to call it every five
  minutes as a backup. Vercel Schedules start each run within their jitter
  window, so a post set for 08:00 goes out on the first run at or after 08:00.
  No post is published during seeding.
- **Hosting:** images are served from
  `https://fenoramarketing.vercel.app/campaigns/<file>.jpg`.
- **Voice rules:** see `content/style.md`, section "Comedy posts: The Break
  Room".

## The look

One series, three poster modes, so the grid reads as a set without nine posts
looking the same:

- **Palette:** Fenora pine `#0B2B24`, paper `#F4EEDF`, butter `#F2CB47`,
  signal red `#E9522E` and hi-vis lime `#D9F03F`. Every post also carries a
  soft paper grain.
- **Type:** Anton for the shout, Instrument Serif Italic for the twist,
  Instrument Sans for the labels and small print, JetBrains Mono for chat and
  rubber-stamp details.
- **Masthead:** Fenora PRO wordmark on the left; `The Break Room` in serif
  italic and a numbered pill on the right (01–09).
- **Footer:** a thin rule, `Follow Fenora for more site humour` with an arrow,
  and `Comedy for people who build things.` on the right.
- **Art mix:**
  - C1, C2, C3 and C5 use photography generated for this series.
  - C6 uses the existing campaign sunroom photograph with a red "Off duty,
    still checking" stamp.
  - C4 is a mock group chat built in type; C7 is an illustrated kettle award
    medallion; C8 is a cartoon stud in a hi-vis vest inside a plasterboard
    cavity; C9 is a split site-versus-office type poster.

## The posts

### C1 · Two types of fitter

- **Slot:** Thursday 17 December 2026, 08:00 UK time (08:00 UTC)
- **Image:** [`comedy-01-two-types-of-fitter.jpg`](../../public/campaigns/comedy-01-two-types-of-fitter.jpg)
- **Headline on image:** There are two types of window fitter. Left: "Measures from the frame." Right: "Back next week."
- **Alt text:** A two-panel poster on cream paper. Left: a window fitter in a navy polo measures a white window with a tape measure, captioned Measures from the frame. Right: the same fitter scratches his head beside a window with an unfinished, foamed gap, captioned Back next week. Headline: There are two types of window fitter.

**Facebook**

> One owns a tape measure. The other owns a diary with a spare Thursday.
>
> Which one fitted your windows?
>
> Follow Fenora Pro for more site humour.
>
> #sitehumour #windowfitters

**Instagram**

> One owns a tape measure. The other owns a diary with a spare Thursday.
>
> Which type fitted your windows? Be honest.
>
> Follow @fenora.pro for more site humour.
>
> #sitehumour #windowfitters #ukconstruction #officelife #fenora #ukbuilders

---

### C2 · A quick catch-up

- **Slot:** Thursday 17 December 2026, 12:30 UK time (12:30 UTC)
- **Image:** [`comedy-02-quick-catch-up.jpg`](../../public/campaigns/comedy-02-quick-catch-up.jpg)
- **Headline on image:** A quick catch-up is never quick. It's a hostage situation with biscuits.
- **Alt text:** A meeting room with an empty table, four mugs and a plate of biscuits. Below, on dark green: A quick catch-up is never quick. It's a hostage situation with biscuits.

**Facebook**

> Someone just said "just to piggyback" and a small part of you died.
>
> How long was your last "quick" meeting? Wrong answers only.
>
> Follow Fenora Pro for more workplace humour.
>
> #officelife #sitehumour

**Instagram**

> Someone just said "just to piggyback" and a small part of you died.
>
> How long was your last "quick" meeting? Wrong answers only.
>
> Follow @fenora.pro for more workplace humour.
>
> #officelife #worklife #officehumour #meetinghumour #sitehumour #fenora

---

### C3 · Came with the van

- **Slot:** Thursday 17 December 2026, 17:30 UK time (17:30 UTC)
- **Image:** [`comedy-03-came-with-the-van.jpg`](../../public/campaigns/comedy-03-came-with-the-van.jpg)
- **Headline on image:** He's been here 11 years. We think. He came with the van.
- **Alt text:** A white work van parked on a cobbled street with its back doors open and timber in the load bay. On a butter yellow background: He's been here 11 years. We think. He came with the van.

**Facebook**

> Nobody remembers hiring him. Nobody remembers him leaving.
>
> Who is your "came with the van" colleague?
>
> Follow Fenora Pro for more site humour.
>
> #sitehumour #ukbuilders

**Instagram**

> Nobody remembers hiring him. Nobody remembers him leaving.
>
> Name the colleague who came with the van. We'll wait.
>
> Follow @fenora.pro for more site humour.
>
> #sitehumour #ukbuilders #windowfitters #constructionlife #worklife #fenora

---

### C4 · Site WhatsApp, 07:02

- **Slot:** Friday 18 December 2026, 08:00 UK time (08:00 UTC)
- **Image:** [`comedy-04-site-whatsapp.jpg`](../../public/campaigns/comedy-04-site-whatsapp.jpg)
- **Headline on image:** The site WhatsApp group, 07:02.
- **Alt text:** A mock group chat titled Site lads, 12 members, 07:02, on a dark green poster. Messages: who's got the unit key? / Dave / Dave's on holiday / he left it in the van / where's the van? / Dave's got it / so Dave's in Tenerife with the van and the key / He's not even on this group. Headline: The site WhatsApp group, 07:02.

**Facebook**

> Forty-seven messages. One of them is about work.
>
> Who is the Dave in your work group chat?
>
> Follow Fenora Pro for more site humour.
>
> #sitehumour #worklife

**Instagram**

> Forty-seven messages. One of them is about work.
>
> Who is the Dave in your work group chat? Tag them. They'll see it eventually.
>
> Follow @fenora.pro for more site humour.
>
> #sitehumour #worklife #constructionlife #ukbuilders #windowfitters #fenora

---

### C5 · Mitres and spoons

- **Slot:** Friday 18 December 2026, 12:30 UK time (12:30 UTC)
- **Image:** [`comedy-05-mitres-and-spoons.jpg`](../../public/campaigns/comedy-05-mitres-and-spoons.jpg)
- **Headline on image:** Your mitres look like they were cut with a spoon.
- **Alt text:** On a signal red poster, a photograph of two timber boards meeting at a rough, badly cut joint on a workbench scattered with wood shavings, a spoon and a pencil. Headline: Your mitres look like they were cut with a spoon.

**Facebook**

> No names. We all know who.
>
> Send this to the joiner who says filler will sort it.
>
> Follow Fenora Pro for more site humour.
>
> #joinery #sitehumour

**Instagram**

> No names. We all know who.
>
> Send this to the joiner who says filler will sort it.
>
> Follow @fenora.pro for more site humour.
>
> #joinery #windowfitters #sitehumour #ukbuilders #windowanddoor #fenora

---

### C6 · Off duty

- **Slot:** Friday 18 December 2026, 17:30 UK time (17:30 UTC)
- **Image:** [`comedy-06-off-duty.jpg`](../../public/campaigns/comedy-06-off-duty.jpg)
- **Headline on image:** You can take the fitter off site. You can't stop him checking your windows.
- **Alt text:** A warm, sunlit living room with tall multi-pane windows, plants and a sofa. A red stamp says Off duty, still checking. Text: You can take the fitter off site. You can't stop him checking your windows.

**Facebook**

> Nice pub. Lovely pint. Terrible glazing bars.
>
> Where is the worst place you have spotted a bad window?
>
> Follow Fenora Pro for more site humour.
>
> #windowfitters #sitehumour

**Instagram**

> Nice pub. Lovely pint. Terrible glazing bars.
>
> Where is the worst place you've spotted a bad window? We know you've looked.
>
> Follow @fenora.pro for more site humour.
>
> #windowfitters #sitehumour #windowanddoor #ukbuilders #constructionlife #fenora

---

### C7 · Employee of the month

- **Slot:** Saturday 19 December 2026, 08:00 UK time (08:00 UTC)
- **Image:** [`comedy-07-employee-of-the-month.jpg`](../../public/campaigns/comedy-07-employee-of-the-month.jpg)
- **Headline on image:** EMPLOYEE OF THE MONTH — The kettle. For services to morale. Twelve years' service. Never late. Never moody. Always hot.
- **Alt text:** On cream paper, a circular dark green medallion shows an illustrated cream and butter-yellow kettle with a red rosette and steam. Above it, a label reads Employee of the month. Below: The kettle. For services to morale. Twelve years' service. Never late. Never moody. Always hot.

**Facebook**

> Never late. Never moody. Always hot.
>
> Who is your office's real employee of the month?
>
> Follow Fenora Pro for more workplace humour.
>
> #officelife #worklife

**Instagram**

> Never late. Never moody. Always hot.
>
> Who is your office's real employee of the month? Nominate them below.
>
> Follow @fenora.pro for more workplace humour.
>
> #officelife #worklife #officehumour #sitehumour #ukbusiness #fenora

---

### C8 · Stud in hi-vis

- **Slot:** Saturday 19 December 2026, 12:30 UK time (12:30 UTC)
- **Image:** [`comedy-08-stud-in-hivis.jpg`](../../public/campaigns/comedy-08-stud-in-hivis.jpg)
- **Headline on image:** You couldn't find a stud if it was wearing a hi-vis.
- **Alt text:** On hi-vis lime, a cartoon cutaway of a wall cavity between dark plasterboard edges. A timber stud with cartoon eyes peers out, wearing an orange hi-vis vest with reflective stripes. A red sticker reads Site banter. Headline: You couldn't find a stud if it was wearing a hi-vis.

**Facebook**

> No offence to the stud. It has been there the whole time.
>
> Who on your site couldn't find it with a map and a torch?
>
> Follow Fenora Pro for more site humour.
>
> #sitehumour #ukbuilders

**Instagram**

> No offence to the stud. It's been there the whole time.
>
> Who on your site couldn't find it with a map and a torch? Tag them. Gently.
>
> Follow @fenora.pro for more site humour.
>
> #sitehumour #ukbuilders #windowfitters #constructionlife #ukconstruction #fenora

---

### C9 · Which Friday?

- **Slot:** Saturday 19 December 2026, 17:30 UK time (17:30 UTC)
- **Image:** [`comedy-09-which-friday.jpg`](../../public/campaigns/comedy-09-which-friday.jpg)
- **Headline on image:** SITE: It'll be done by Friday. Said at 08:02. OFFICE: Which Friday? Heard at 08:03.
- **Alt text:** A split poster: butter yellow on the left for Site and dark green on the right for Office, with a red VS badge between them. Site: a mug icon, It'll be done by Friday. Said at 08:02. Office: a calendar icon, Which Friday? Heard at 08:03.

**Facebook**

> A love story in two departments.
>
> Which side of this conversation are you on?
>
> Follow Fenora Pro for more site humour.
>
> #sitehumour #officelife

**Instagram**

> A love story in two departments.
>
> Which side of this conversation are you on? Site or office. No sitting on the fence.
>
> Follow @fenora.pro for more site humour.
>
> #sitehumour #officelife #ukbuilders #windowfitters #worklife #fenora
