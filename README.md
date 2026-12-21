# Fenora posts

A small web desk for one job: write a post, publish it to the **Facebook Page**
and the **Instagram business account**.

No X. No cost per post. Facebook and Instagram publishing is free.

- The screen has three pages: **Posts**, **Posters** and **Accounts**. Every post shows a thumbnail, and **Posters** shows every image in the clean campaign and the Christmas special in a grid.
- The 23 posters have a public gallery at `/campaigns/clean/` (short link `/posters`). The 9 Christmas posters also have their own page at `/campaigns/christmas/` (short link `/christmas`).
- The agent API lets Freebuff create drafts and publish them without you
  touching the site.
- Tokens are stored in Redis. They never reach the browser.

## What is inside

```
api/index.js         the one Vercel function (same router as the local server)
server.js            local server, no dependencies
src/app.js           routes, sessions, publish orchestration
src/meta.js          Meta OAuth, token exchange, Page discovery
src/publish.js       Facebook and Instagram publishing
src/posts.js         validation and limits
src/auth.js          signed cookies and signed OAuth state
src/store.js         Redis REST store, file store for local use
src/state.js         state shape
src/vercel.js        adapter from Vercel's web Request/Response to the app
public/              the desk screen and the poster gallery, plain HTML, CSS and JS
content/style.md     the Fenora voice guide for posts
content/skills.md    the marketing and design skills, and how to start them
.agents/skills/      the 20 marketing skills (SKILL.md plus references)
.claude/skills/      Impeccable, for Claude Code and this repo's agent
test/                tests with a fake network
```

No build step. One server package, `@vercel/blob`, signs direct uploads from
the desk to Vercel Blob.

## Deploy in seven steps

### 1. The GitHub project

The code lives in `FenoraPro/FenoraMarketing`, on the `main` branch.

### 2. Make the Vercel project

1. Go to <https://vercel.com/new> and import `FenoraPro/FenoraMarketing`.
2. Framework preset: **Other**. `vercel.json` sets `framework: null`, so a
   wrong preset cannot break `/`.
3. Production branch: `main`. Then a push to `main` starts a deploy.
4. Build command: leave empty. Output directory: `public` (the default when there is no framework).
5. Deploy. Vercel serves `public/` and turns `api/index.js` into one function.
   A rewrite in `vercel.json` sends every `/api/...` path to that function.
6. Copy the production URL, for example `https://fenora-posts.vercel.app`.

If the deploy asks for a framework, "Other" is correct. There is nothing to
build.

### 3. Add the database

1. In the Vercel project: **Storage**, **Marketplace**, **Upstash for Redis**.
2. Choose the free plan, create it, and **connect it to this project**.
3. Vercel adds `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
   (or the `KV_REST_API_*` names). The app reads both pairs.

Without this, state would be lost between requests on Vercel.

### 4. Make the Meta app

1. Go to <https://developers.facebook.com/apps> and create an app.
   Type: **Business**.
2. Add the **Facebook Login** product. In its settings, add both redirect URIs:
   - `https://YOUR-DOMAIN/api/auth/facebook/callback`
   - `https://YOUR-DOMAIN/api/auth/instagram/callback`
3. Add the **Instagram** product. Choose the API setup with Facebook login.
4. Copy the **App ID** and **App Secret** from App settings, Basic.
5. Make sure you are an admin of the Facebook Page.
6. Instagram must be a **Business or Creator** account, linked to that Page:
   Instagram app, Settings, Account type; then Page settings, Linked accounts.

The app asks for these permissions:

```
pages_show_list, pages_manage_posts, pages_read_engagement,
instagram_basic, instagram_content_publish
```

Meta apps in Development mode work for the app's own admins. To post for other
people's Pages, Meta must review the app for those permissions.

### 5. Add the environment variables

In Vercel: **Settings**, **Environment Variables**. Add these for Production
and Preview:

| Name | Value |
|---|---|
| `META_APP_ID` | from the Meta app |
| `META_APP_SECRET` | from the Meta app |
| `SESSION_SECRET` | a long random string, 32+ characters |
| `UI_PASSWORD` | the password for the screen |
| `AGENT_API_KEY` | a long random string, kept secret |

Make a random string on your computer with `openssl rand -base64 32`.

Optional:

| Name | Use |
|---|---|
| `META_GRAPH_VERSION` | defaults to `v27.0` |
| `FACEBOOK_PAGE_ID` | skip the Page picker |
| `INSTAGRAM_ACCOUNT_ID` | pick the Instagram account by its id |
| `PUBLIC_URL` | only if you use a custom domain |
| `BLOB_READ_WRITE_TOKEN` | direct uploads in the desk; set automatically when a Vercel Blob store is connected |

Redeploy after adding the variables.

To turn on uploads: in Vercel open **Storage**, **Create**, **Blob**, choose
**Public** access, and connect the store to this project for Production (and
Preview if you want). The access mode cannot be changed after the store is
made, and Instagram can only fetch a public file. Vercel adds
`BLOB_READ_WRITE_TOKEN` itself. Redeploy after the store is connected. Without
the store, the desk still accepts a public media URL; only the upload control
is off.

### 6. Check the deployment

Open `https://YOUR-DOMAIN/api/health`. It must return:

```json
{ "ok": true, "demo": false, "meta": true, "problems": [] }
```

If `ok` is false, the `problems` list names the missing setting. If `meta` is
false, `META_APP_ID` or `META_APP_SECRET` is missing. Add it in Vercel, then
redeploy. A redeploy is needed after every environment change.

### 7. Connect the accounts

1. Open the site.
2. Sign in with `UI_PASSWORD`.
3. Open **Accounts**.
4. Press **Connect** under Facebook. Approve the Meta request.
5. Press **Connect** under Instagram. Approve again.
6. If there is more than one Page, choose one and press **Save**.

The Facebook and Instagram connection data is kept with the same Meta login.
If you connect one, the other can share the same Page.

## Write and publish

**Posts**, **New post**:

- **Facebook**: the text for the Page. Leave it empty to skip Facebook.
- **Instagram**: the caption. Leave it empty to skip Instagram.
- **Upload video or image**: pick an MP4 or MOV video, or a JPEG photo. The
  file goes from the browser straight to Vercel Blob and its public URL fills
  the **Media URL** field. The upload shows progress. A video must be 3 seconds
  to 15 minutes and up to 300 MB.
- **Media URL**: a public `https://` link. Instagram needs it. You can paste a
  link instead of uploading.
- **Alt text**: optional, used by Instagram for a photo.

A video post goes to Instagram as a Reel. If the Facebook box also has text,
the desk keeps it on the post and shows a warning, but posts the video to
Instagram only. A video needs an Instagram caption.

Saving makes a draft. **Publish** asks for confirmation, then sends it. Each
platform reports its own result, and the result stays visible on the post. A
failure on one does not block the other.

**Schedule (UK time, optional):** choose a date and time in the New post form.
Saving puts the post in **Scheduled**, and the list shows its time in UK time.
Leave the field empty to save a draft. A scheduled post can still be edited,
and **Publish now** sends it early.

- **Edit** changes a draft, a scheduled post or a failed post.
- Publishing again only retries the platform that failed. A post that is fully
  published cannot be sent twice.
- Two presses of Publish at the same time send once. The second gets "This
  post is already being published."
- **Remove** deletes the record here. A post that is already published stays
  on Facebook or Instagram.
- A Reel can take longer to process than one publish request allows. When the
  desk answers "Instagram is still processing the video", the container id is
  kept on the post. Press **Publish** again in a minute, or let the next
  schedule tick do it, and the same container is resumed. No second Reel is
  made.

### Scheduled posts

A scheduled post stays in the desk until its time has passed. The live site
checks for due posts whenever `POST /api/cron` is called.

- `vercel.json` declares six Vercel Schedules, all calling `POST /api/cron`:
  one every 15 minutes, plus daily slots at 08:00, 12:30, 14:00, 17:30 and
  18:00 UK time. Vercel starts each run within its jitter window: within 1
  minute on Pro, within 15 minutes on Hobby. A post set for 2:00 pm goes out on
  the first run at or after 2:00 pm. The quarter-hourly schedule lets posts be
  set at any time; the named daily slots repeat the times the campaigns use.
  Allow for the jitter window if an exact minute matters.
- `.github/workflows/publish-scheduled.yml` is configured to call that endpoint
  every five minutes on GitHub Actions, as a backup, and on each push to `main`.
  It needs no secret. The endpoint can only publish posts whose scheduled time
  has already passed, and the publish lock stops a post from being sent twice.
- GitHub can delay a scheduled workflow by more than a few minutes at busy
  times. The Vercel Schedules are the primary timer. Calling `/api/cron` often
  is safe: it is idempotent and does nothing when no post is due.
- On success the post becomes **Published** and its schedule is cleared. If a
  platform fails, the post becomes **Failed** or **Partly published** and is not
  retried on every tick. Fix the cause, then press **Publish** to retry only the
  platform that failed.
- A Reel that is still processing holds no result. The post stays scheduled or
  as a draft and the next tick resumes the same container. The tick reports
  `"status": "processing"` for that post.
- The Vercel Schedules live in `vercel.json` and target `/api/cron` on the
  production deployment. The GitHub workflow is on the `main` branch and calls
  `fenoramarketing.vercel.app`. If the site moves to another domain, update the
  address in the workflow.

### Instagram rules

- **Photos: JPEG only.** The app downloads the image and checks the bytes
  before it calls Meta. PNG and WebP are rejected with a clear message.
- Photo aspect ratio between 4:5 and 1.91:1. Square (1:1) always works.
- Photos up to 8 MB.
- **Videos: Reels.** MP4 or MOV, H.264 or HEVC, 3 seconds to 15 minutes, up to
  300 MB. The video URL must be public so Meta can download it. Uploaded files
  sit in the public `ads/` folder of the Blob store and are reachable by link.
  A Reel is posted with `share_to_feed=true`.

### Limits

| Platform | Text limit |
|---|---|
| Facebook | 63,206 characters |
| Instagram | 2,200 characters |

The list keeps the latest 200 posts. Remove old posts when it fills.

A slow publish can reach the 60-second Vercel limit. If a publish reports a
timeout, check the platform before you publish again.

## The agent API

This is how Freebuff writes and publishes posts. Send the key in the header.
The key must never be put in a page or a public place.

```bash
URL=https://YOUR-DOMAIN
KEY=YOUR_AGENT_API_KEY
```

Create a draft:

```bash
curl -sS -X POST "$URL/api/posts" \
  -H "Authorization: Bearer $KEY" \
  -H "content-type: application/json" \
  -d '{
    "name": "2026-12-20-quote-to-workshop",
    "facebook": "Text for the Page.",
    "instagram": "Caption for Instagram.",
    "image": "https://fenora.pro/images/desk-crm.jpg",
    "alt": "A Fenora workspace on a desk"
  }'
```

Add `"scheduledAt": "2026-12-20T14:00:00Z"` to create a scheduled post. The time
must be an ISO 8601 date and time with a time zone, and it must be in the
future. Send `"scheduledAt": ""` in a PUT to clear the schedule and return the
post to draft.

Publish anything that is due (the same call Vercel Schedules and the GitHub Actions workflow make):

```bash
curl -sS -X POST "$URL/api/cron"
```

It returns `{ "ok": true, "due": 1, "published": [{ "id": "...", "status": "published" }] }`.
Calling it when nothing is due returns `due: 0` and changes nothing.

Change a draft or a failed post:

```bash
curl -sS -X PUT "$URL/api/posts/POST_ID" \
  -H "Authorization: Bearer $KEY" \
  -H "content-type: application/json" \
  -d '{"facebook":"The corrected text."}'
```

A PUT keeps every field you do not send. Send an empty string to clear a
field.

Publish it:

```bash
curl -sS -X POST "$URL/api/posts/POST_ID/publish" \
  -H "Authorization: Bearer $KEY"
```

Read the state:

```bash
curl -sS "$URL/api/state" -H "Authorization: Bearer $KEY"
```

Delete a draft:

```bash
curl -sS -X DELETE "$URL/api/posts/POST_ID" \
  -H "Authorization: Bearer $KEY"
```

The response from `/api/state` holds the accounts (names only), every post,
the status, `scheduledAt` for a scheduled post, and per-platform results. It
never holds access tokens.

## Local development

```bash
cp .env.example .env
# fill SESSION_SECRET, UI_PASSWORD and AGENT_API_KEY
npm start
```

The app reads `.env` when it starts. Open <http://localhost:3000>. Without Redis values, state is kept in
`.data/state.json`.

To try the whole flow without a Meta app, run:

```bash
MOCK_META=1 npm start
```

Demo mode fakes the Meta login and the publish result. It is for local use
only. The app ignores `MOCK_META` when it runs on Vercel.

Run the tests:

```bash
npm test
```

The optional browser check drives the screen in demo mode. It needs Playwright
and a running server:

```bash
npm i --no-save playwright
npx playwright install chromium
MOCK_META=1 npm start          # terminal 1
node test/ui-check.mjs http://127.0.0.1:3000 YOUR_UI_PASSWORD   # terminal 2
```

## Security

- The screen is protected by `UI_PASSWORD`. The session cookie is signed with
  `SESSION_SECRET`, is `HttpOnly` and `SameSite=Lax`.
- The agent uses `AGENT_API_KEY` as a bearer token.
- OAuth state is signed and expires after 10 minutes.
- Access tokens are stored in Redis and never sent to the browser.
- The API sends `X-Frame-Options: DENY` and `Cache-Control: no-store`.
- Sign-in tries are limited to 8 per IP per 10 minutes.

If a token leaks, remove the app in Facebook settings (Apps and websites) and
connect again.

## Troubleshooting

| Message | Fix |
|---|---|
| `Sign in first.` | The cookie expired. Sign in again. |
| `This page is unavailable` / `500 FUNCTION_INVOCATION_FAILED` | Open `/api/health`. Add the settings it lists, then redeploy. If it says `ok: true`, open the Vercel logs. |
| Files in `public/` open, but every other path returns 500 `FUNCTION_INVOCATION_FAILED` | Vercel builds this repo as a framework, so `/` runs a broken server function. `vercel.json` sets `framework: null` to stop that. Redeploy the latest commit. |
| A 500 on every path, including `/` and `/favicon.svg` | The site runs an old build. In Vercel: **Settings**, **Git**: connect `FenoraPro/FenoraMarketing`, production branch `main`. Then **Deployments**, **Redeploy**. |
| An API path returns `404` | The deployment is old. Redeploy the latest commit, which has `api/index.js` and the rewrite. |
| `Meta is not configured` | Add `META_APP_ID` and `META_APP_SECRET`, then redeploy. |
| `URL Blocked` from Meta | The redirect URI in the Meta app does not match the site exactly. Add both callback URLs. |
| `No Facebook Page was returned` | You need a Page, and admin access to it. |
| `No linked Instagram business account` | Switch Instagram to Business or Creator, link it to the Page, connect again. |
| `Instagram accepts JPEG images only` | Upload a `.jpg`, or use a JPEG link. |
| `Instagram rejected the image` | Use a JPEG between 4:5 and 1.91:1, under 8 MB. |
| `Invalid OAuth access token` | Connect the account again. |
| `Redis is not configured` / `Storage is not reachable` | Connect the Upstash Redis integration, check its environment variables, then redeploy. |
| `Too many tries` | Wait 10 minutes, then sign in. |

Meta also offers Page Publishing Authorization. If Meta asks the Page owner to
complete it, publishing stays blocked until it is done.

## What Freebuff needs

To use the site as the agent workspace, put two values in Freebuff under
**Settings**, **Project settings**, **Secrets**:

| Secret | Value |
|---|---|
| `SOCIAL_API_URL` | the production URL, with no trailing slash |
| `SOCIAL_API_KEY` | the same value as `AGENT_API_KEY` |

Then Freebuff can create drafts, read results and publish without any command
from you.
