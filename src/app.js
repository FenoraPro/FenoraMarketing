import { handleUpload } from "@vercel/blob/client";
import {
  clearSessionCookie,
  readCookie,
  safeEqual,
  sessionCookie,
  sessionValue,
  signState,
  verifySessionValue,
  verifyState,
} from "./auth.js";
import { HttpError } from "./http.js";
import * as meta from "./meta.js";
import { buildPost, postWarnings, ValidationError } from "./posts.js";
import {
  ContainerPendingError,
  publishFacebook,
  publishInstagram,
} from "./publish.js";
import { createStore } from "./store.js";

const COOKIE_MAX_AGE = 30 * 24 * 60 * 60;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_TRIES = 8;
// One scheduled post can take several seconds on both platforms. Limiting a
// tick keeps the work inside the function time limit; the next tick picks up
// anything left over.
const MAX_DUE_PER_TICK = 3;
const CRON_LOCK = "cron:tick";

export function createApp(config) {
  const store = config.store || createStore(config);
  const loginTries = new Map();
  const stateLock = "state";

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /**
   * Every change is load, change, save. Without a lock, two requests can load
   * the same state and the last save drops the other change. The lock is
   * short and waits briefly, so two quick changes both succeed.
   */
  async function updateState(change, { tries = 20, delay = 25 } = {}) {
    let claimed = false;
    for (let attempt = 0; attempt < tries && !claimed; attempt += 1) {
      claimed = await store.lock(stateLock, 10);
      if (!claimed) await wait(delay);
    }
    if (!claimed) {
      throw new HttpError(409, "Another change is in progress. Try again.");
    }

    try {
      const state = await store.load();
      const result = await change(state);
      await store.save(state);
      return result;
    } finally {
      await store.unlock(stateLock);
    }
  }

  function authMode(req) {
    const header = String(req.headers.authorization || "");
    if (config.agentKey && header.startsWith("Bearer ")) {
      if (safeEqual(header.slice(7), config.agentKey)) return "agent";
    }
    const cookie = readCookie(req.headers.cookie, "fp_session");
    if (cookie && verifySessionValue(cookie, config.sessionSecret)) return "ui";
    return null;
  }

  async function handle(req, res) {
    baseHeaders(res);
    const url = new URL(req.url || "/", "http://localhost");
    const origin =
      config.publicUrl || `${protocol(req)}://${req.headers.host || "localhost"}`;

    try {
      const path = url.pathname;

      if (path === "/api/health" && req.method === "GET") {
        return json(res, 200, {
          ok: true,
          demo: config.demo,
          meta: Boolean(config.meta.appId && config.meta.appSecret),
        });
      }

      if (path === "/api/session" && req.method === "GET") {
        return json(res, 200, {
          authed: Boolean(authMode(req)),
          demo: config.demo,
        });
      }

      if (path === "/api/login" && req.method === "POST") {
        return await login(req, res, origin);
      }

      if (path === "/api/logout" && req.method === "POST") {
        res.setHeader("set-cookie", clearSessionCookie());
        return json(res, 200, { ok: true });
      }

      const authRoute = path.match(
        /^\/api\/auth\/(facebook|instagram)\/(start|callback)$/,
      );
      if (authRoute) {
        const [, platform, step] = authRoute;
        if (step === "start") return await startLogin(req, res, origin, platform);
        return await finishLogin(req, res, url, origin, platform);
      }

      // A safe, idempotent tick for scheduled posts. It needs no key
      // because it can only publish posts whose scheduled time has already
      // passed, and the publish lock stops any post from going out twice.
      if (path === "/api/cron" && (req.method === "POST" || req.method === "GET")) {
        return await runSchedule(res);
      }

      const mode = authMode(req);
      if (!mode) return json(res, 401, { error: "Sign in first." });

      if (path === "/api/state" && req.method === "GET") {
        return json(res, 200, view(await store.load()));
      }

      if (path === "/api/media/upload" && req.method === "POST") {
        return await startUpload(req, res);
      }

      if (path === "/api/posts" && req.method === "POST") {
        const post = buildPost(await readJson(req));
        await updateState((state) => {
          state.posts.unshift(post);
          // Keep the stored state small enough for a single Redis value.
          state.posts = state.posts.slice(0, 200);
        });
        return json(res, 201, { post: viewPost(post) });
      }

      const publishMatch = path.match(/^\/api\/posts\/([^/]+)\/publish$/);
      if (publishMatch && req.method === "POST") {
        return await publish(req, res, decodeURIComponent(publishMatch[1]));
      }

      const postMatch = path.match(/^\/api\/posts\/([^/]+)$/);
      if (postMatch && req.method === "PUT") {
        return await editPost(req, res, decodeURIComponent(postMatch[1]));
      }
      if (postMatch && req.method === "DELETE") {
        const id = decodeURIComponent(postMatch[1]);
        const removed = await updateState((state) => {
          const before = state.posts.length;
          state.posts = state.posts.filter((post) => post.id !== id);
          return state.posts.length !== before;
        });
        if (!removed) {
          return json(res, 404, { error: "That post does not exist." });
        }
        return json(res, 200, { ok: true });
      }

      const pageMatch = path.match(/^\/api\/accounts\/(facebook|instagram)\/page$/);
      if (pageMatch && req.method === "POST") {
        return await selectPage(req, res, pageMatch[1]);
      }

      return json(res, 404, { error: "Not found." });
    } catch (err) {
      if (err instanceof ValidationError) {
        return json(res, 400, { error: err.message, problems: err.problems });
      }
      if (err instanceof HttpError) {
        return json(res, err.status || 400, { error: err.message });
      }
      console.error("Unhandled error:", err);
      return json(res, 500, { error: "Something went wrong. Check the Vercel logs." });
    }
  }

  async function startUpload(req, res) {
    if (!config.blobToken) {
      return json(res, 503, {
        error:
          "Uploads are not set up yet. Add a Blob store in Vercel (Storage, Blob), then redeploy.",
      });
    }

    const body = await readJson(req);
    try {
      const result = await handleUpload({
        token: config.blobToken,
        request: new Request(
          `https://${req.headers.host || "localhost"}${req.url || "/api/media/upload"}`,
          { method: "POST", headers: { "content-type": "application/json" } },
        ),
        body,
        onBeforeGenerateToken: async (pathname) => {
          if (!/^ads\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/.test(String(pathname))) {
            throw new Error("The upload path is not allowed.");
          }
          return {
            allowedContentTypes: ["video/mp4", "video/quicktime", "image/jpeg"],
            maximumSizeInBytes: 300 * 1024 * 1024,
            addRandomSuffix: true,
          };
        },
      });
      return json(res, 200, result);
    } catch (err) {
      return json(res, 400, {
        error: err?.message || "The upload could not start.",
      });
    }
  }

  async function login(req, res, origin) {
    if (!config.uiPassword) {
      return json(res, 500, { error: "UI_PASSWORD is not set." });
    }

    const ip =
      String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
      "local";
    const now = Date.now();
    const record = loginTries.get(ip);
    const recent =
      record && now - record.at < LOGIN_WINDOW_MS
        ? record
        : { count: 0, at: now };

    if (recent.count >= LOGIN_MAX_TRIES) {
      return json(res, 429, { error: "Too many tries. Wait 10 minutes." });
    }

    let body;
    try {
      body = await readJson(req);
    } catch {
      body = {};
    }

    if (!safeEqual(String(body.password || ""), config.uiPassword)) {
      loginTries.set(ip, { count: recent.count + 1, at: now });
      return json(res, 401, { error: "Wrong password." });
    }

    loginTries.delete(ip);
    res.setHeader(
      "set-cookie",
      sessionCookie(sessionValue(config.sessionSecret), {
        secure: origin.startsWith("https://"),
        maxAge: COOKIE_MAX_AGE,
      }),
    );
    return json(res, 200, { ok: true });
  }

  async function startLogin(req, res, origin, platform) {
    if (!authMode(req)) return redirect(res, "/?error=Sign+in+first.");

    if (config.demo) {
      await connectDemo(updateState, platform);
      return redirect(res, `/?connected=${platform}`);
    }

    if (!meta.metaReady(config)) {
      return redirect(
        res,
        `/?error=${encodeURIComponent(
          "Meta is not configured. Add META_APP_ID and META_APP_SECRET in Vercel, then redeploy.",
        )}`,
      );
    }

    const state = signState({ platform }, config.sessionSecret);
    return redirect(res, meta.authorizeUrl(config, platform, state, origin));
  }

  async function finishLogin(req, res, url, origin, platform) {
    const checked = verifyState(
      url.searchParams.get("state"),
      config.sessionSecret,
      platform,
    );
    if (!checked) {
      return redirect(
        res,
        `/?error=${encodeURIComponent("The login link expired. Try again.")}`,
      );
    }

    const denied =
      url.searchParams.get("error_description") || url.searchParams.get("error");
    if (denied) {
      return redirect(res, `/?error=${encodeURIComponent(denied)}`);
    }

    const code = url.searchParams.get("code");
    if (!code) {
      return redirect(
        res,
        `/?error=${encodeURIComponent("Meta did not return a login code.")}`,
      );
    }

    try {
      const short = await meta.exchangeCode(config, code, origin, platform);
      const long = await meta.toLongLived(config, short.access_token);
      const pages = await meta.listPages(config, long.access_token, {
        withInstagram: platform === "instagram",
      });

      if (!pages.length) {
        throw new Error(
          "No Facebook Page was returned. This app posts to a Page, not a personal profile. Make a Page, then connect again.",
        );
      }

      const expiresAt = meta.expiresAt(long);
      await updateState((state) => {
        const merged = meta.mergePages(state.meta?.pages || [], pages);
        state.meta = {
          expiresAt,
          connectedAt: new Date().toISOString(),
          pages: merged,
        };

        if (platform === "facebook") {
          const page = meta.chooseFacebookPage(merged, config.meta.pageId);
          if (!page) throw new Error("No Page is available to post to.");
          state.facebook = { pageId: page.id };
        } else {
          const page = meta.chooseInstagramPage(merged, {
            preferredPageId: config.meta.pageId,
            preferredIgId: config.meta.instagramId,
          });
          if (!page) {
            throw new Error(
              "No linked Instagram business account was found. Switch Instagram to Business or Creator and link it to your Page, then connect again.",
            );
          }
          state.instagram = { pageId: page.id };
        }
      });
      return redirect(res, `/?connected=${platform}`);
    } catch (err) {
      return redirect(res, `/?error=${encodeURIComponent(err.message)}`);
    }
  }

  async function publish(req, res, id) {
    const result = await publishPost(id);
    return json(res, result.status, result.body);
  }

  async function publishPost(id) {
    const initial = await store.load();
    const found = initial.posts.find((item) => item.id === id);

    if (!found) return { status: 404, body: { error: "That post does not exist." } };
    if (found.status === "published") {
      return { status: 409, body: { error: "This post is already published." } };
    }

    // Claim the post before any network call. A double click or a second
    // agent request then gets 409 instead of a duplicate public post.
    const lockName = `publish:${id}`;
    const claimed = await store.lock(lockName, 90);
    if (!claimed) {
      return { status: 409, body: { error: "This post is already being published." } };
    }

    // Keep the lock when a sent post cannot be saved. The lock then stops a
    // second press from posting the same text again.
    let keepLock = false;
    try {
      const state = await store.load();
      const post = state.posts.find((item) => item.id === id);

      if (!post) return { status: 404, body: { error: "That post does not exist." } };

      const done = new Set(
        (post.results || []).filter((result) => result.ok).map((r) => r.platform),
      );
      const pending = post.platforms.filter((platform) => !done.has(platform));

      if (!pending.length) {
        return { status: 409, body: { error: "This post is already published." } };
      }

      const results = await Promise.all(
        pending.map((platform) => runPlatform(config, state, post, platform)),
      );

      const pendingRows = results.filter((result) => result.pending);
      const finishedResults = results.filter((result) => !result.pending);

      // A Reel container that is still processing holds no result yet. Keep
      // its id on the post so the next publish call resumes it.
      if (!finishedResults.length) {
        let savedPost;
        try {
          savedPost = await updateState((next) => {
            const target = next.posts.find((item) => item.id === id);
            if (!target) return null;
            target.pending = {
              ...(target.pending || {}),
              ...Object.fromEntries(
                pendingRows.map((row) => [
                  row.platform,
                  { containerId: row.containerId },
                ]),
              ),
            };
            return target;
          });
        } catch (error) {
          console.error("Could not save the upload progress:", error);
          return {
            status: 503,
            body: {
              pending: true,
              error:
                "Instagram is processing the video, but the progress could not be saved. Try again in a minute.",
            },
          };
        }
        if (!savedPost) {
          return { status: 404, body: { error: "That post does not exist." } };
        }
        return {
          status: 202,
          body: {
            pending: true,
            message: pendingRows[0].error,
            post: viewPost(savedPost),
          },
        };
      }

      // Merge into the latest state, not the copy from before the network
      // calls. A post created in the meantime must not be lost. The post is
      // already public at this point, so wait longer than usual for the lock.
      let saved;
      try {
        saved = await updateState(
          (next) => {
            const target = next.posts.find((item) => item.id === id);
            if (!target) return null;

            target.results = [
              ...(target.results || []).filter((result) => result.ok),
              ...finishedResults,
            ];
            const stillPending = { ...(target.pending || {}) };
            for (const row of finishedResults) delete stillPending[row.platform];
            for (const row of pendingRows) {
              stillPending[row.platform] = { containerId: row.containerId };
            }
            target.pending = Object.keys(stillPending).length
              ? stillPending
              : null;
            target.status =
              target.results.every((result) => result.ok) && !target.pending
                ? "published"
                : target.results.some((result) => result.ok)
                  ? "partial"
                  : "failed";
            // A scheduled post is no longer waiting once it has been sent.
            // A failed send stays failed so it is not retried on every tick.
            if (!target.pending) target.scheduledAt = null;
            if (target.results.some((result) => result.ok)) {
              target.publishedAt = target.publishedAt || new Date().toISOString();
            }
            return target;
          },
          { tries: 80, delay: 150 },
        );
      } catch (error) {
        keepLock = true;
        console.error("Could not save the publish result:", error);
        return {
          status: 503,
          body: {
            error:
              "The post was sent, but the result could not be saved. Check the Page and Instagram. Do not publish again for a minute.",
            results,
          },
        };
      }

      if (!saved) return { status: 404, body: { error: "That post does not exist." } };
      return { status: 200, body: { post: viewPost(saved) } };
    } finally {
      if (!keepLock) await store.unlock(lockName);
    }
  }

  /**
   * Publish the scheduled posts that are due. This is the safe tick behind
   * the GitHub Actions workflow (and any other cron runner). Calling it more
   * often than needed never posts twice: the status and publish lock guard it.
   */
  async function runSchedule(res) {
    const claimed = await store.lock(CRON_LOCK, 90);
    if (!claimed) {
      return json(res, 200, { ok: true, busy: true, due: 0, published: [] });
    }

    try {
      const state = await store.load();
      const now = Date.now();
      const due = (state.posts || [])
        .filter(
          (post) =>
            post.status === "scheduled" &&
            post.scheduledAt &&
            Date.parse(post.scheduledAt) <= now,
        )
        .sort(
          (left, right) =>
            Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt) ||
            String(left.createdAt).localeCompare(String(right.createdAt)),
        )
        .slice(0, MAX_DUE_PER_TICK);

      const published = [];
      for (const post of due) {
        const result = await publishPost(post.id);
        published.push({
          id: post.id,
          status:
            result.status === 200
              ? result.body.post.status
              : result.status === 202
                ? "processing"
                : "skipped",
          ...(result.status !== 200 && result.body?.error
            ? { error: result.body.error }
            : {}),
        });
      }

      return json(res, 200, {
        ok: true,
        now: new Date(now).toISOString(),
        due: due.length,
        published,
      });
    } finally {
      await store.unlock(CRON_LOCK);
    }
  }

  async function editPost(req, res, id) {
    const body = await readJson(req);
    const now = new Date();

    const next = await updateState((state) => {
      const post = state.posts.find((item) => item.id === id);

      if (!post) throw new HttpError(404, "That post does not exist.");
      if (post.status === "published" || post.status === "partial") {
        throw new HttpError(
          409,
          "Only a draft, a scheduled post or a failed post can be edited. Make a new post instead.",
        );
      }

      // A partial edit keeps every field it does not name. An explicit empty
      // string still clears a field.
      const edited = buildPost(
        {
          name: post.name,
          facebook: post.facebook,
          instagram: post.instagram,
          image: post.image,
          alt: post.alt,
          scheduledAt: post.scheduledAt || null,
          ...body,
        },
        now,
        { allowPastSchedule: true },
      );

      // Keeping an existing past schedule is fine while the tick catches up.
      // Setting a new one must still point to the future.
      if (
        edited.scheduledAt &&
        edited.scheduledAt !== (post.scheduledAt || null) &&
        new Date(edited.scheduledAt).getTime() <= now.getTime()
      ) {
        throw new ValidationError(["The schedule time must be in the future."]);
      }

      const updated = {
        ...post,
        name: edited.name,
        facebook: edited.facebook,
        instagram: edited.instagram,
        image: edited.image,
        alt: edited.alt,
        platforms: edited.platforms,
        scheduledAt: edited.scheduledAt,
        status: edited.scheduledAt ? "scheduled" : "draft",
        pending: null,
        results: null,
        publishedAt: null,
      };

      state.posts = state.posts.map((item) =>
        item.id === id ? updated : item,
      );
      return updated;
    });

    return json(res, 200, { post: viewPost(next) });
  }

  async function selectPage(req, res, platform) {
    const body = await readJson(req);
    const pageId = String(body.pageId || "");

    const state = await updateState((current) => {
      const page = (current.meta?.pages || []).find(
        (item) => item.id === pageId,
      );
      if (!page) throw new HttpError(400, "Choose a Page from the list.");

      if (platform === "instagram" && !page.instagram?.id) {
        throw new HttpError(
          400,
          "That Page has no linked Instagram business account.",
        );
      }

      current[platform] = { pageId };
      return current;
    });

    return json(res, 200, view(state));
  }

  function view(state) {
    return {
      demo: config.demo,
      accounts: accountsView(state),
      posts: state.posts
        .map(viewPost)
        .sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt))),
    };
  }

  return handle;
}

function runPlatform(config, state, post, platform) {
  return (async () => {
    try {
      if (platform === "facebook") {
        const page = selectedPage(state, "facebook");
        if (!page) {
          throw new Error("Facebook is not connected. Open Accounts and connect it.");
        }
        const result = config.demo
          ? demoResult("facebook")
          : await publishFacebook(config, page, post);
        return { platform, ok: true, id: result.id, url: result.url || null, at: new Date().toISOString() };
      }

      if (platform === "instagram") {
        const page = selectedPage(state, "instagram");
        if (!page) {
          throw new Error("Instagram is not connected. Open Accounts and connect it.");
        }
        const result = config.demo
          ? demoResult("instagram")
          : await publishInstagram(
              config,
              {
                pageId: page.id,
                accessToken: page.accessToken,
                igUserId: page.instagram.id,
              },
              post,
              { containerId: post.pending?.instagram?.containerId || null },
            );
        return { platform, ok: true, id: result.id, url: result.url || null, at: new Date().toISOString() };
      }

      throw new Error(`Unknown platform: ${platform}`);
    } catch (err) {
      if (err instanceof ContainerPendingError) {
        return {
          platform,
          ok: false,
          pending: true,
          containerId: err.containerId,
          error: err.message,
          at: new Date().toISOString(),
        };
      }
      return {
        platform,
        ok: false,
        error: err.message,
        at: new Date().toISOString(),
      };
    }
  })();
}

function selectedPage(state, platform) {
  const selection = state[platform];
  if (!selection) return null;
  const page = (state.meta?.pages || []).find(
    (item) => item.id === selection.pageId,
  );
  if (!page) return null;
  if (platform === "instagram" && !page.instagram?.id) return null;
  return page;
}

function demoResult(platform) {
  return {
    id: `demo_${platform}_${Date.now()}`,
    url: null,
  };
}

function accountsView(state) {
  const pages = state.meta?.pages || [];
  const facebookPage = pages.find((page) => page.id === state.facebook?.pageId);
  const instagramPage = pages.find(
    (page) => page.id === state.instagram?.pageId && page.instagram?.id,
  );

  return {
    facebook: {
      connected: Boolean(facebookPage),
      pageId: facebookPage?.id || null,
      pageName: facebookPage?.name || null,
      expiresAt: state.meta?.expiresAt || null,
      connectedAt: state.meta?.connectedAt || null,
      pages: pages.map((page) => ({ id: page.id, name: page.name })),
    },
    instagram: {
      connected: Boolean(instagramPage),
      pageId: instagramPage?.id || null,
      username: instagramPage?.instagram?.username || null,
      expiresAt: state.meta?.expiresAt || null,
      connectedAt: state.meta?.connectedAt || null,
      pages: pages
        .filter((page) => page.instagram?.id)
        .map((page) => ({
          id: page.id,
          name: page.name,
          username: page.instagram.username,
        })),
    },
  };
}

function viewPost(post) {
  return {
    id: post.id,
    name: post.name,
    facebook: post.facebook || null,
    instagram: post.instagram || null,
    image: post.image || null,
    alt: post.alt || null,
    platforms: post.platforms || [],
    status: post.status || "draft",
    scheduledAt: post.scheduledAt || null,
    results: post.results || null,
    createdAt: post.createdAt || null,
    publishedAt: post.publishedAt || null,
    warnings: postWarnings(post),
  };
}

async function connectDemo(updateState, platform) {
  await updateState((state) => {
    state.meta = {
      expiresAt: Date.now() + 60 * 24 * 60 * 60 * 1000,
      connectedAt: new Date().toISOString(),
      pages: [
        {
          id: "demo-page",
          name: "Fenora (demo)",
          accessToken: "demo",
          instagram: { id: "demo-ig", username: "fenora_demo" },
        },
      ],
    };
    state.facebook = state.facebook || { pageId: "demo-page" };
    state.instagram = state.instagram || { pageId: "demo-page" };
    // Both share the same demo Page.
    state[platform] = { pageId: "demo-page" };
  });
}

function baseHeaders(res) {
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("x-frame-options", "DENY");
  res.setHeader("referrer-policy", "no-referrer");
}

function protocol(req) {
  const forwarded = String(req.headers["x-forwarded-proto"] || "");
  return forwarded.split(",")[0].trim() || "http";
}

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(body));
}

function redirect(res, location) {
  res.statusCode = 302;
  res.setHeader("location", location);
  res.setHeader("cache-control", "no-store");
  res.end();
}

async function readJson(req) {
  let text = "";

  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === "string") {
    text = req.body;
    if (text.length > 1_000_000) throw new HttpError(413, "The request is too large.");
  } else if (Buffer.isBuffer(req.body)) {
    if (req.body.length > 1_000_000) {
      throw new HttpError(413, "The request is too large.");
    }
    text = req.body.toString("utf8");
  } else {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 1_000_000) throw new HttpError(413, "The request is too large.");
      chunks.push(chunk);
    }
    text = Buffer.concat(chunks).toString("utf8");
  }

  if (!text.trim()) return {};

  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "The request body is not valid JSON.");
  }
}
