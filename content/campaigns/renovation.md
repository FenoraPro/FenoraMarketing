# Fenora — The Renovation

Campaign system for the proposed renovation of the Fenora platform: every business gets its own version of the platform, fully free to edit, with Sam, the AI assistant, coming with it.

**Status: in development.** Every ad states that the renovation is in development, and the two Sam-focused ads (A4 and C3) state that Sam is in development. Nothing claims a launch date, a new price or a feature that is already live.

- **4 campaigns, 16 ads.** All art is 1080 × 1350 px, 4:5 JPEG, 170–275 KB, at `/campaigns/<file>.jpg`.
- **Copy:** British English, no exclamation marks, no emoji, no hype words. Instagram uses 6 lowercase hashtags and no link; Facebook uses 2 hashtags and one link. The copy source is `content/campaigns/renovation.json`.
- **Posting plan:** all 16 ads go into the **Fenora posts** desk as drafts. **A1 is the hero post for both Facebook and Instagram** — one post on each platform. The other 15 stay as drafts for you to publish when you choose. `scripts/seed-campaign.mjs` does this through the agent API.
- **Hosting:** images are served from `https://fenoramarketing.vercel.app/campaigns/<file>.jpg`.

## Campaign boards

### Campaign A — The Renovation

*Editorial film-poster campaign*

The announcement campaign. Deep Fenora pine, cream and brass. Instrument Serif headlines, quiet small caps and full-bleed window and workshop photography. It leads with the news: Fenora is being renovated, every workshop gets its own version, fully free to edit, with Sam.

Pine `#0E3B31` / deep pine `#08251F`, cream `#F5EFE1`, brass `#C9A566`. Instrument Serif (roman and italic), Instrument Sans, JetBrains Mono labels.

### Campaign B — Made to Be Edited

*Monochrome design-system campaign*

Echoes the A Dove Design grid reference. Bone paper, ink black tiles, a nine-tile grid of your own fields, stages, forms, words, rules and AI, and crisp editorial layouts. One question carries the campaign: What would you change?

Ink `#111210` on bone `#EDE8DD`. Instrument Sans 700 with tight tracking, Instrument Serif italic accents, JetBrains Mono labels.

### Campaign C — Edit Everything

*Bold colour-block poster campaign*

Echoes the Snack Attack grid reference with loud stacked type, colour blocks and stickers. Butter yellow, ink and Fenora green. The message is simple: your business, your version, edit everything, Sam comes with it, no two workshops are the same.

Butter yellow `#F2CB47`, ink `#111210`, Fenora green `#1B5F44`, cream. Anton for the large type, Instrument Sans for body copy, JetBrains Mono labels.

### Campaign D — The Window Series

*Four gallery plates*

Built from the four window references you supplied: the brick sash window with the lamp, the open casement full of spring green, the lake view, and the sunlit room with plants. Each plate is treated like a gallery print on warm paper, with a window-led line of copy.

Paper `#F2EEE4`, ink, Fenora green. Instrument Serif with green italic second lines, Instrument Sans body, JetBrains Mono plate marks.

## The ads

## Campaign A — The Renovation

### A1 · The Renovation — A new Fenora

- **Status:** **Hero — post to Facebook + Instagram**
- **Image:** [`a1-new-fenora.jpg`](../../public/campaigns/a1-new-fenora.jpg) — `https://fenoramarketing.vercel.app/campaigns/a1-new-fenora.jpg`
- **Alt text:** A white multi-pane sash window in a dark room frames a blue lake and pine trees. Text on the image reads: A new Fenora is taking shape.

**Facebook**

> Fenora is being renovated.
>
> Every workshop gets its own version of the platform. Fully free to edit. Sam, your AI assistant, comes with it.
>
> The renovation is in development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Fenora is being renovated.
>
> Every workshop gets its own version of the platform. Fully free to edit. Sam, your AI assistant, comes with it.
>
> The renovation is in development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### A2 · The Renovation — Your own version

- **Status:** Draft
- **Image:** [`a2-your-version.jpg`](../../public/campaigns/a2-your-version.jpg) — `https://fenoramarketing.vercel.app/campaigns/a2-your-version.jpg`
- **Alt text:** A quiet, sunlit room with a tall black-framed window looking out to a green garden. Text reads: A platform shaped like your workshop.

**Facebook**

> No two window businesses work the same way.
>
> The new Fenora is being rebuilt so every business gets its own version. Change the fields, the stages, the forms, the wording. Fully free to edit.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> No two window businesses work the same way.
>
> The new Fenora is being rebuilt so every business gets its own version. Change the fields, the stages, the forms, the wording. Fully free to edit.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### A3 · The Renovation — Free to edit

- **Status:** Draft
- **Image:** [`a3-free-to-edit.jpg`](../../public/campaigns/a3-free-to-edit.jpg) — `https://fenoramarketing.vercel.app/campaigns/a3-free-to-edit.jpg`
- **Alt text:** A timber window frame on a worn workbench in a sunlit joinery workshop, with hand tools and wood shavings. Text reads: Free to edit. All of it.

**Facebook**

> Most software asks you to fit around it.
>
> The new Fenora is different. Every business gets its own version, fully free to edit. Shape the workspace around how your workshop actually runs.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Most software asks you to fit around it.
>
> The new Fenora is different. Every business gets its own version, fully free to edit. Shape the workspace around how your workshop actually runs.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### A4 · The Renovation — Sam comes with it

- **Status:** Draft
- **Image:** [`a4-sam-comes-with-it.jpg`](../../public/campaigns/a4-sam-comes-with-it.jpg) — `https://fenoramarketing.vercel.app/campaigns/a4-sam-comes-with-it.jpg`
- **Alt text:** A tall arched window at dusk in a dark room, with a warm lamp glowing beside it and a deep blue evening sky outside. Text reads: Sam comes with it.

**Facebook**

> Your version of Fenora comes with Sam, the AI assistant.
>
> Ask about a job, a quote or a margin. Summarise a thread of correspondence. Prepare the next step, using the records already in your workspace.
>
> Sam is in development. Read more at https://fenora.pro/platform/sam
>
> #fenora #windowanddoor

**Instagram**

> Your version of Fenora comes with Sam, the AI assistant.
>
> Ask about a job, a quote or a margin. Summarise a thread of correspondence. Prepare the next step, using the records already in your workspace.
>
> Sam is in development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

## Campaign B — Made to Be Edited

### B1 · Made to Be Edited — Your Fenora grid

- **Status:** Draft
- **Image:** [`b1-your-fenora-grid.jpg`](../../public/campaigns/b1-your-fenora-grid.jpg) — `https://fenoramarketing.vercel.app/campaigns/b1-your-fenora-grid.jpg`
- **Alt text:** A black and cream grid of nine tiles: Your fields, Your stages, Your forms, Your words, Your rules and Your AI, the Fenora mark in the centre, and two timber window photographs.

**Facebook**

> Your fields. Your stages. Your forms. Your words. Your rules. Your AI.
>
> The new Fenora gives every business its own version, fully free to edit. Sam, your AI assistant, comes with it.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Your fields. Your stages. Your forms. Your words. Your rules. Your AI.
>
> The new Fenora gives every business its own version, fully free to edit. Sam, your AI assistant, comes with it.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### B2 · Made to Be Edited — What would you change?

- **Status:** Draft
- **Image:** [`b2-what-would-you-change.jpg`](../../public/campaigns/b2-what-would-you-change.jpg) — `https://fenoramarketing.vercel.app/campaigns/b2-what-would-you-change.jpg`
- **Alt text:** A cream poster with large black type asking What would you change? and the line In the new Fenora, the answer is yours.

**Facebook**

> What would you change?
>
> In the new Fenora, the answer is yours. Every business gets its own version of the platform, fully free to edit, with Sam, your AI assistant, coming with it.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> What would you change?
>
> In the new Fenora, the answer is yours. Every business gets its own version of the platform, fully free to edit, with Sam, your AI assistant, coming with it.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### B3 · Made to Be Edited — A platform of your own

- **Status:** Draft
- **Image:** [`b3-platform-of-your-own.jpg`](../../public/campaigns/b3-platform-of-your-own.jpg) — `https://fenoramarketing.vercel.app/campaigns/b3-platform-of-your-own.jpg`
- **Alt text:** A cream editorial layout with a list of editable parts beside a close-up photograph of a brass hinge being fitted to a timber window.

**Facebook**

> A platform of your own.
>
> Fields. Stages. Forms. Wording. Brand. The parts of Fenora you use every day become yours to shape. Every business gets its own version, fully free to edit.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> A platform of your own.
>
> Fields. Stages. Forms. Wording. Brand. The parts of Fenora you use every day become yours to shape. Every business gets its own version, fully free to edit.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### B4 · Made to Be Edited — Edited by you

- **Status:** Draft
- **Image:** [`b4-edited-by-you.jpg`](../../public/campaigns/b4-edited-by-you.jpg) — `https://fenoramarketing.vercel.app/campaigns/b4-edited-by-you.jpg`
- **Alt text:** A black poster reading Fenora, edited by you in cream and yellow type, above four window photographs.

**Facebook**

> Fenora, edited by you.
>
> The proposed renovation puts your business at the centre. Your own version of the platform. Fully free to edit. Sam, your AI assistant, comes with it.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Fenora, edited by you.
>
> The proposed renovation puts your business at the centre. Your own version of the platform. Fully free to edit. Sam, your AI assistant, comes with it.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

## Campaign C — Edit Everything

### C1 · Edit Everything — Your business, your version

- **Status:** Draft
- **Image:** [`c1-your-business-your-version.jpg`](../../public/campaigns/c1-your-business-your-version.jpg) — `https://fenoramarketing.vercel.app/campaigns/c1-your-business-your-version.jpg`
- **Alt text:** A bold yellow and black poster reading Your business. Your version. beside a photograph of an open white window and green trees.

**Facebook**

> Your business. Your version.
>
> Fenora is being renovated so every window and door business gets its own platform. Fully free to edit. Sam, the AI assistant, comes with it.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Your business. Your version.
>
> Fenora is being renovated so every window and door business gets its own platform. Fully free to edit. Sam, the AI assistant, comes with it.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### C2 · Edit Everything — Edit everything

- **Status:** Draft
- **Image:** [`c2-edit-everything.jpg`](../../public/campaigns/c2-edit-everything.jpg) — `https://fenoramarketing.vercel.app/campaigns/c2-edit-everything.jpg`
- **Alt text:** A black poster with large yellow type reading Edit everything, a strip of joinery and drawing photographs, and a round badge reading Fully free to edit.

**Facebook**

> Edit everything.
>
> The new Fenora is not a fixed product. It is your version of the platform, rebuilt around your workshop, your language and your rules. Fully free to edit. Sam comes with it.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Edit everything.
>
> The new Fenora is not a fixed product. It is your version of the platform, rebuilt around your workshop, your language and your rules. Fully free to edit. Sam comes with it.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### C3 · Edit Everything — Sam comes with it

- **Status:** Draft
- **Image:** [`c3-sam-comes-with-it.jpg`](../../public/campaigns/c3-sam-comes-with-it.jpg) — `https://fenoramarketing.vercel.app/campaigns/c3-sam-comes-with-it.jpg`
- **Alt text:** A deep green poster with large yellow and cream type reading Sam comes with it, beside a round photograph of a sunlit window seat.

**Facebook**

> Sam comes with it.
>
> Every version of the new Fenora includes Sam, the AI assistant. Ask about jobs, quotes and margins. Summarise correspondence. Prepare the next step.
>
> Sam is in development. Read more at https://fenora.pro/platform/sam
>
> #fenora #windowanddoor

**Instagram**

> Sam comes with it.
>
> Every version of the new Fenora includes Sam, the AI assistant. Ask about jobs, quotes and margins. Summarise correspondence. Prepare the next step.
>
> Sam is in development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### C4 · Edit Everything — No two workshops

- **Status:** Draft
- **Image:** [`c4-no-two-workshops.jpg`](../../public/campaigns/c4-no-two-workshops.jpg) — `https://fenoramarketing.vercel.app/campaigns/c4-no-two-workshops.jpg`
- **Alt text:** A bold yellow, black and green poster reading No two workshops are the same, with four window photographs and a short paragraph below.

**Facebook**

> No two workshops are the same.
>
> So the new Fenora will not ask you to work like everyone else. Every business gets its own version of the platform, fully free to edit, with Sam included.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> No two workshops are the same.
>
> So the new Fenora will not ask you to work like everyone else. Every business gets its own version of the platform, fully free to edit, with Sam included.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

## Campaign D — The Window Series

### D1 · Window Series — Same trade, new view

- **Status:** Draft
- **Image:** [`d1-same-trade-new-view.jpg`](../../public/campaigns/d1-same-trade-new-view.jpg) — `https://fenoramarketing.vercel.app/campaigns/d1-same-trade-new-view.jpg`
- **Alt text:** A white sash window set in red brick, with dark leaves in the foreground and a warm lamp glowing inside. Text reads: Same trade. New view.

**Facebook**

> Same trade. New view.
>
> Fenora is being renovated. Every window and door business gets its own version of the platform, fully free to edit. Sam, your AI assistant, comes with it.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Same trade. New view.
>
> Fenora is being renovated. Every window and door business gets its own version of the platform, fully free to edit. Sam, your AI assistant, comes with it.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### D2 · Window Series — Open to change

- **Status:** Draft
- **Image:** [`d2-open-to-change.jpg`](../../public/campaigns/d2-open-to-change.jpg) — `https://fenoramarketing.vercel.app/campaigns/d2-open-to-change.jpg`
- **Alt text:** An open white timber casement window looking out onto bright green trees in spring. Text reads: Open to change.

**Facebook**

> Open to change.
>
> The new Fenora is a platform you can open up and reshape. Your own version. Fully free to edit. Built for the way your workshop works.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Open to change.
>
> The new Fenora is a platform you can open up and reshape. Your own version. Fully free to edit. Built for the way your workshop works.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### D3 · Window Series — In your own frame

- **Status:** Draft
- **Image:** [`d3-in-your-own-frame.jpg`](../../public/campaigns/d3-in-your-own-frame.jpg) — `https://fenoramarketing.vercel.app/campaigns/d3-in-your-own-frame.jpg`
- **Alt text:** A white multi-pane sash window in a dark room framing a blue lake, wooded islands and green shoreline. Text reads: In your own frame.

**Facebook**

> In your own frame.
>
> The proposed renovation starts with one idea. One platform, fitted to each business. Every workshop gets its own version, fully free to edit, with Sam included.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> In your own frame.
>
> The proposed renovation starts with one idea. One platform, fitted to each business. Every workshop gets its own version, fully free to edit, with Sam included.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

### D4 · Window Series — Made to measure, yours to edit

- **Status:** Draft
- **Image:** [`d4-made-to-measure.jpg`](../../public/campaigns/d4-made-to-measure.jpg) — `https://fenoramarketing.vercel.app/campaigns/d4-made-to-measure.jpg`
- **Alt text:** A sunlit living room corner with tall white windows, potted plants on the sill and a linen sofa with an olive cushion. Text reads: Made to measure. Yours to edit.

**Facebook**

> Made to measure. Yours to edit.
>
> Windows are made to fit the opening. The new Fenora is made to fit your business. Your own version, fully free to edit, with Sam, your AI assistant, included.
>
> In development. Read more at https://fenora.pro/platform
>
> #fenora #windowanddoor

**Instagram**

> Made to measure. Yours to edit.
>
> Windows are made to fit the opening. The new Fenora is made to fit your business. Your own version, fully free to edit, with Sam, your AI assistant, included.
>
> In development.
>
> Link in bio.
>
> #fenora #windowanddoor #joinery #windows #doors #uktrade

---

## Why A1 is the hero

A1 is the clearest announcement of the whole idea in a single frame: the lake window, the headline *A new Fenora is taking shape.*, the promise in two lines, and a quiet close. It sets up the other campaigns as follow-ups without repeating their layouts.

If you want a different hero, open **Posts** in the desk, publish the draft you prefer, and remove A1 on each platform if you want only one live post per platform. The desk stops a post publishing twice, and each platform reports its own result.

## Publishing order

The ads can be published in any order. A suggested sequence:

1. **A1** — the announcement post, on both platforms.
2. **D1–D4** — The Window Series, one plate at a time, to keep the grid gallery-like.
3. **A2–A4** — explain the version, the editing and Sam.
4. **B1–B4** — Made to Be Edited, the design-system week.
5. **C1–C4** — Edit Everything, the loud closing run.

## Limits and checks

| Rule | Limit | What this campaign does |
|---|---|---|
| Instagram caption | 2,200 characters | Longest is 297 characters |
| Facebook post | 63,206 characters | Longest is 294 characters |
| Instagram image | JPEG, 4:5 to 1.91:1, max 8 MB | 1080 × 1350 JPEG (exact 4:5), under 300 KB each |
| Instagram hashtags | 4 to 6 lowercase | 6 on every Instagram caption |
| Facebook hashtags | 0 to 2 | 2 on every Facebook caption |
| Posts kept in the desk | 200 latest | 16 in total |

## Files

- `public/campaigns/` — the 16 JPEG ads.
- `content/campaigns/renovation.json` — the copy source for all 16 ads.
- `content/campaigns/renovation.md` — this campaign book.
- `scripts/seed-campaign.mjs` — creates the 16 drafts and publishes A1 to Facebook and Instagram. Run with `SOCIAL_API_URL` and `SOCIAL_API_KEY` in the environment.
- `content/style.md` — the Fenora voice guide, followed for all copy.

The four Window Series plates were made to match the four window reference photos supplied for the campaign. Additional campaign photography (workshop, hinge detail, dusk window, minimal interior, technical drawing) was created for this campaign. The Fenora mark comes from fenora.pro. Typefaces: Instrument Serif, Instrument Sans, Anton and JetBrains Mono.
