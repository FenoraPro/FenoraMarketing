import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { signState } from "../src/auth.js";
import { emptyState } from "../src/state.js";
import { fakeFetch, resetFetch } from "./helpers.js";

function memoryStore(initial = emptyState()) {
  let state = structuredClone(initial);
  const locks = new Map();
  return {
    load: async () => structuredClone(state),
    save: async (next) => {
      state = structuredClone(next);
    },
    lock: async (name) => {
      if (locks.has(name)) return false;
      locks.set(name, true);
      return true;
    },
    unlock: async (name) => {
      locks.delete(name);
    },
    peek: () => state,
  };
}

function demoState() {
  return {
    ...emptyState(),
    meta: {
      expiresAt: Date.now() + 86_400_000,
      connectedAt: new Date().toISOString(),
      pages: [
        {
          id: "demo-page",
          name: "Fenora (demo)",
          accessToken: "demo",
          instagram: { id: "demo-ig", username: "fenora_demo" },
        },
      ],
    },
    facebook: { pageId: "demo-page" },
    instagram: { pageId: "demo-page" },
  };
}

function makeConfig(overrides = {}) {
  return {
    demo: false,
    publicUrl: "",
    sessionSecret: "s".repeat(32),
    uiPassword: "secret-password",
    agentKey: "agent-key-123",
    dataFile: "/tmp/unused.json",
    redis: {},
    meta: {
      appId: "",
      appSecret: "",
      graphVersion: "v27.0",
      pageId: "",
      instagramId: "",
    },
    // Every test gets its own store, so no test can see another one's posts.
    store: memoryStore(),
    ...overrides,
  };
}

async function start(config) {
  const server = http.createServer(createApp(config));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    close: () => new Promise((resolve) => server.close(resolve)),
    store: config.store,
  };
}

async function signIn(base) {
  const response = await fetch(`${base}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "secret-password" }),
  });
  assert.equal(response.status, 200);
  return response.headers.get("set-cookie").split(";")[0];
}

const agent = { authorization: "Bearer agent-key-123" };

async function createPost(base, body) {
  const response = await fetch(`${base}/api/posts`, {
    method: "POST",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, 201);
  return (await response.json()).post;
}

test("the agent key opens the API and a wrong key does not", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  assert.equal((await fetch(`${app.base}/api/state`)).status, 401);
  assert.equal(
    (
      await fetch(`${app.base}/api/state`, {
        headers: { authorization: "Bearer wrong" },
      })
    ).status,
    401,
  );

  const response = await fetch(`${app.base}/api/state`, { headers: agent });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.posts, []);
  assert.equal(body.accounts.facebook.connected, false);
});

test("sign in rejects a bad password and accepts the right one", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const bad = await fetch(`${app.base}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "nope" }),
  });
  assert.equal(bad.status, 401);

  const cookie = await signIn(app.base);
  assert.match(cookie, /^fp_session=/);

  const state = await fetch(`${app.base}/api/state`, { headers: { cookie } });
  assert.equal(state.status, 200);
});

test("a draft is created, listed and deleted", async (t) => {
  const app = await start(makeConfig({ demo: true }));
  t.after(() => app.close());

  const post = await createPost(app.base, {
    name: "First",
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://fenora.pro/images/desk-crm.jpg",
    alt: "Desk",
  });
  assert.equal(post.status, "draft");
  assert.deepEqual(post.platforms, ["facebook", "instagram"]);

  const state = await (await fetch(`${app.base}/api/state`, { headers: agent })).json();
  assert.equal(state.posts.length, 1);
  assert.equal(state.posts[0].name, "First");

  const removed = await fetch(`${app.base}/api/posts/${post.id}`, {
    method: "DELETE",
    headers: agent,
  });
  assert.equal(removed.status, 200);

  const after = await (await fetch(`${app.base}/api/state`, { headers: agent })).json();
  assert.equal(after.posts.length, 0);
});

test("bad posts explain every problem", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const response = await fetch(`${app.base}/api/posts`, {
    method: "POST",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({ instagram: "Caption" }),
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.match(body.error, /image URL/);

  const empty = await fetch(`${app.base}/api/posts`, {
    method: "POST",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(empty.status, 400);
});

test("publishing without connections reports each platform", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const post = await createPost(app.base, {
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://fenora.pro/images/desk-crm.jpg",
  });

  const published = await fetch(`${app.base}/api/posts/${post.id}/publish`, {
    method: "POST",
    headers: agent,
  });
  assert.equal(published.status, 200);

  const body = await published.json();
  assert.equal(body.post.status, "failed");
  assert.equal(body.post.results.length, 2);
  assert.ok(body.post.results.every((result) => result.ok === false));
  assert.match(body.post.results[0].error, /not connected/);
});

test("a draft can be edited; a published post cannot", async (t) => {
  const app = await start(
    makeConfig({ store: memoryStore(demoState()), demo: true }),
  );
  t.after(() => app.close());

  const post = await createPost(app.base, {
    name: "Before",
    facebook: "Before text",
    instagram: "Caption",
    image: "https://fenora.pro/images/desk-crm.jpg",
  });

  const edited = await fetch(`${app.base}/api/posts/${post.id}`, {
    method: "PUT",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({
      name: "After",
      facebook: "After text",
      instagram: "Caption",
      image: "https://fenora.pro/images/desk-crm.jpg",
    }),
  });
  assert.equal(edited.status, 200);
  const body = await edited.json();
  assert.equal(body.post.name, "After");
  assert.equal(body.post.facebook, "After text");

  await fetch(`${app.base}/api/posts/${post.id}/publish`, {
    method: "POST",
    headers: agent,
  });

  const blocked = await fetch(`${app.base}/api/posts/${post.id}`, {
    method: "PUT",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({ facebook: "Too late" }),
  });
  assert.equal(blocked.status, 409);
});

test("a partial edit keeps the fields it does not name", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const post = await createPost(app.base, {
    name: "Full post",
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://fenora.pro/images/desk-crm.jpg",
    alt: "The desk",
  });

  const edited = await fetch(`${app.base}/api/posts/${post.id}`, {
    method: "PUT",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({ facebook: "New Facebook text" }),
  });
  assert.equal(edited.status, 200);
  const body = await edited.json();

  assert.equal(body.post.facebook, "New Facebook text");
  assert.equal(body.post.instagram, "Instagram text");
  assert.equal(body.post.image, "https://fenora.pro/images/desk-crm.jpg");
  assert.equal(body.post.alt, "The desk");
  assert.deepEqual(body.post.platforms, ["facebook", "instagram"]);
});

test("two creates at the same time both survive", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const create = (name) =>
    fetch(`${app.base}/api/posts`, {
      method: "POST",
      headers: { ...agent, "content-type": "application/json" },
      body: JSON.stringify({
        name,
        facebook: "Facebook text",
        instagram: "Instagram text",
        image: "https://fenora.pro/images/desk-crm.jpg",
      }),
    });

  const responses = await Promise.all([create("First"), create("Second")]);
  assert.deepEqual(
    responses.map((response) => response.status).sort(),
    [201, 201],
  );

  const state = await (
    await fetch(`${app.base}/api/state`, { headers: agent })
  ).json();
  assert.equal(state.posts.length, 2);
  assert.deepEqual(
    state.posts.map((post) => post.name).sort(),
    ["First", "Second"],
  );
});

test("two publishes at once never post twice", async (t) => {
  const app = await start(
    makeConfig({ store: memoryStore(demoState()), demo: true }),
  );
  t.after(() => app.close());

  const post = await createPost(app.base, {
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://fenora.pro/images/desk-crm.jpg",
  });

  const publish = () =>
    fetch(`${app.base}/api/posts/${post.id}/publish`, {
      method: "POST",
      headers: agent,
    });

  const [first, second] = await Promise.all([publish(), publish()]);
  const codes = [first.status, second.status].sort((left, right) => left - right);

  assert.deepEqual(codes, [200, 409]);
});

test("a busy state lock does not lose the publish result", async (t) => {
  const base = memoryStore(demoState());
  let busyTries = 0;
  const store = {
    load: base.load,
    save: base.save,
    unlock: base.unlock,
    peek: base.peek,
    lock: async (name, ttl) => {
      // The state lock is busy for the first few tries, as it is when another
      // write overlaps the publish. The result must still be saved.
      if (name === "state" && busyTries > 0) {
        busyTries -= 1;
        return false;
      }
      return base.lock(name, ttl);
    },
  };

  const app = await start(makeConfig({ store, demo: true }));
  t.after(() => app.close());

  const post = await createPost(app.base, {
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://fenora.pro/images/desk-crm.jpg",
  });

  busyTries = 5;
  const response = await fetch(`${app.base}/api/posts/${post.id}/publish`, {
    method: "POST",
    headers: agent,
  });

  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.post.status, "published");

  const saved = store.peek().posts.find((item) => item.id === post.id);
  assert.equal(saved.status, "published");
});

test("demo mode publishes to both platforms", async (t) => {
  const app = await start(
    makeConfig({ store: memoryStore(demoState()), demo: true }),
  );
  t.after(() => app.close());

  const post = await createPost(app.base, {
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://fenora.pro/images/desk-crm.jpg",
  });

  const first = await (
    await fetch(`${app.base}/api/posts/${post.id}/publish`, {
      method: "POST",
      headers: agent,
    })
  ).json();

  assert.equal(first.post.status, "published");
  assert.equal(first.post.results.length, 2);
  assert.ok(first.post.results.every((result) => result.ok));
  assert.match(first.post.results[0].id, /^demo_/);

  const second = await fetch(`${app.base}/api/posts/${post.id}/publish`, {
    method: "POST",
    headers: agent,
  });
  assert.equal(second.status, 409);
});

test("the state response never contains access tokens", async (t) => {
  const store = memoryStore({
    ...demoState(),
    meta: {
      ...demoState().meta,
      pages: [
        {
          id: "page-1",
          name: "The Page",
          accessToken: "PAGE_SECRET_VALUE",
          instagram: { id: "ig-1", username: "fenora" },
        },
      ],
    },
    facebook: { pageId: "page-1" },
    instagram: { pageId: "page-1" },
  });
  const app = await start(makeConfig({ store }));
  t.after(() => app.close());

  const text = await (await fetch(`${app.base}/api/state`, { headers: agent })).text();
  assert.doesNotMatch(text, /PAGE_SECRET_VALUE/);

  const body = JSON.parse(text);
  assert.equal(body.accounts.facebook.pageName, "The Page");
  assert.equal(body.accounts.instagram.username, "fenora");
});

test("the Page picker accepts a known Page only", async (t) => {
  const store = memoryStore({
    ...emptyState(),
    meta: {
      pages: [
        {
          id: "page-1",
          name: "The Page",
          accessToken: "t",
          instagram: { id: "ig-1", username: "fenora" },
        },
        { id: "page-2", name: "Other", accessToken: "t2", instagram: null },
      ],
    },
  });
  const app = await start(makeConfig({ store }));
  t.after(() => app.close());

  const bad = await fetch(`${app.base}/api/accounts/instagram/page`, {
    method: "POST",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({ pageId: "page-2" }),
  });
  assert.equal(bad.status, 400);

  const good = await fetch(`${app.base}/api/accounts/instagram/page`, {
    method: "POST",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({ pageId: "page-1" }),
  });
  assert.equal(good.status, 200);
  const body = await good.json();
  assert.equal(body.accounts.instagram.connected, true);
});

test("login starts require a session and a Meta app", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const anonymous = await fetch(`${app.base}/api/auth/facebook/start`, {
    redirect: "manual",
  });
  assert.equal(anonymous.status, 302);
  assert.match(anonymous.headers.get("location"), /Sign\+in\+first/);

  const cookie = await signIn(app.base);
  const noMeta = await fetch(`${app.base}/api/auth/facebook/start`, {
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(noMeta.status, 302);
  assert.match(
    decodeURIComponent(noMeta.headers.get("location")),
    /Meta is not configured/,
  );
});

test("a configured app sends the browser to Meta with the right callback", async (t) => {
  const app = await start(
    makeConfig({
      meta: {
        appId: "app-1",
        appSecret: "secret-1",
        graphVersion: "v27.0",
        pageId: "",
        instagramId: "",
      },
    }),
  );
  t.after(() => app.close());

  const cookie = await signIn(app.base);
  const response = await fetch(`${app.base}/api/auth/instagram/start`, {
    headers: { cookie },
    redirect: "manual",
  });

  assert.equal(response.status, 302);
  const location = new URL(response.headers.get("location"));
  assert.equal(location.hostname, "www.facebook.com");
  assert.equal(location.pathname, "/v27.0/dialog/oauth");
  assert.equal(location.searchParams.get("client_id"), "app-1");
  assert.equal(
    location.searchParams.get("redirect_uri"),
    `${app.base}/api/auth/instagram/callback`,
  );
  assert.match(location.searchParams.get("scope"), /instagram_content_publish/);
  assert.ok(location.searchParams.get("state"));
});

test("the Meta callback stores the Page and its token", async (t) => {
  const config = makeConfig({
    meta: {
      appId: "app-1",
      appSecret: "secret-1",
      graphVersion: "v27.0",
      pageId: "",
      instagramId: "",
    },
    store: memoryStore(),
  });
  const app = await start(config);
  t.after(() => app.close());
  t.after(() => resetFetch());

  const calls = fakeFetch((call) => {
    const url = new URL(call.url);
    if (url.pathname.endsWith("/oauth/access_token")) {
      if (url.searchParams.get("grant_type")) {
        return { body: { access_token: "long-token", expires_in: 5_184_000 } };
      }
      return { body: { access_token: "short-token" } };
    }
    if (url.pathname.endsWith("/me/accounts")) {
      return {
        body: {
          data: [
            {
              id: "page-1",
              name: "Fenora Page",
              access_token: "page-token",
              instagram_business_account: { id: "ig-1", username: "fenora" },
            },
          ],
        },
      };
    }
    return { status: 404, body: { error: { message: "Unexpected call" } } };
  });

  const state = signState({ platform: "facebook" }, config.sessionSecret);
  const response = await fetch(
    `${app.base}/api/auth/facebook/callback?code=code-1&state=${encodeURIComponent(state)}`,
    { redirect: "manual" },
  );

  assert.equal(response.status, 302);
  assert.match(response.headers.get("location"), /connected=facebook/);

  const saved = app.store.peek();
  assert.equal(saved.facebook.pageId, "page-1");
  assert.equal(saved.meta.pages[0].accessToken, "page-token");
  assert.equal(saved.meta.pages[0].instagram.id, "ig-1");
  assert.ok(saved.meta.expiresAt > Date.now());
  assert.equal(calls.length, 3);
});

test("demo connect creates both accounts", async (t) => {
  const app = await start(makeConfig({ demo: true }));
  t.after(() => app.close());

  const cookie = await signIn(app.base);
  const response = await fetch(`${app.base}/api/auth/instagram/start`, {
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(response.status, 302);
  assert.match(response.headers.get("location"), /connected=instagram/);

  const state = await (await fetch(`${app.base}/api/state`, { headers: agent })).json();
  assert.equal(state.demo, true);
  assert.equal(state.accounts.instagram.connected, true);
  assert.equal(state.accounts.facebook.connected, true);
});

test("a bad OAuth state is refused", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const response = await fetch(
    `${app.base}/api/auth/facebook/callback?code=x&state=forged`,
    { redirect: "manual" },
  );
  assert.equal(response.status, 302);
  assert.match(
    decodeURIComponent(response.headers.get("location")),
    /login link expired/,
  );
});

test("an upload needs a session and a Blob store", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const body = JSON.stringify({
    type: "blob.generate-client-token",
    payload: { pathname: "ads/ad.mp4", clientPayload: null, multipart: false },
  });

  const anonymous = await fetch(`${app.base}/api/media/upload`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
  assert.equal(anonymous.status, 401);

  const cookie = await signIn(app.base);
  const noStore = await fetch(`${app.base}/api/media/upload`, {
    method: "POST",
    headers: { cookie, "content-type": "application/json" },
    body,
  });
  assert.equal(noStore.status, 503);
  assert.match((await noStore.json()).error, /Blob store/);
});

test("an upload token is issued for ads only", async (t) => {
  const app = await start(
    makeConfig({ blobToken: "vercel_blob_rw_store123_secret456" }),
  );
  t.after(() => app.close());
  const cookie = await signIn(app.base);

  const ask = (pathname) =>
    fetch(`${app.base}/api/media/upload`, {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({
        type: "blob.generate-client-token",
        payload: { pathname, clientPayload: null, multipart: false },
      }),
    });

  const ok = await ask("ads/1716-ad.mp4");
  assert.equal(ok.status, 200);
  assert.match((await ok.json()).clientToken, /^vercel_blob_client_store123_/);

  assert.equal((await ask("images/ad.mp4")).status, 400);
  assert.equal((await ask("ads/../x.mp4")).status, 400);
});

test("an unknown API path returns 404", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const response = await fetch(`${app.base}/api/nope`, { headers: agent });
  assert.equal(response.status, 404);
});

test("a scheduled post is created, published by the due tick and never published twice", async (t) => {
  const app = await start(
    makeConfig({ store: memoryStore(demoState()), demo: true }),
  );
  t.after(() => app.close());

  const when = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const post = await createPost(app.base, {
    name: "Later",
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://fenora.pro/images/desk-crm.jpg",
    scheduledAt: when,
  });
  assert.equal(post.status, "scheduled");
  assert.equal(post.scheduledAt, when);

  // Before the scheduled time, the tick changes nothing. It needs no key.
  const early = await fetch(`${app.base}/api/cron`, { method: "POST" });
  assert.equal(early.status, 200);
  const earlyBody = await early.json();
  assert.equal(earlyBody.due, 0);
  assert.equal(earlyBody.published.length, 0);

  // Make the schedule due, as time passing would.
  const saved = app.store.peek();
  saved.posts[0].scheduledAt = new Date(Date.now() - 1000).toISOString();

  const tick = await fetch(`${app.base}/api/cron`, { method: "POST" });
  assert.equal(tick.status, 200);
  const body = await tick.json();
  assert.equal(body.due, 1);
  assert.equal(body.published[0].id, post.id);
  assert.equal(body.published[0].status, "published");

  const state = await (await fetch(`${app.base}/api/state`, { headers: agent })).json();
  const sent = state.posts.find((item) => item.id === post.id);
  assert.equal(sent.status, "published");
  assert.equal(sent.scheduledAt, null);
  assert.equal(sent.results.length, 2);
  assert.ok(sent.results.every((row) => row.ok));
  assert.ok(sent.publishedAt);

  // A second tick does nothing.
  const again = await (await fetch(`${app.base}/api/cron`, { method: "POST" })).json();
  assert.equal(again.due, 0);
  assert.equal(again.published.length, 0);
});

test("publishing a scheduled post now clears its schedule", async (t) => {
  const app = await start(
    makeConfig({ store: memoryStore(demoState()), demo: true }),
  );
  t.after(() => app.close());

  const post = await createPost(app.base, {
    name: "Now instead",
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://fenora.pro/images/desk-crm.jpg",
    scheduledAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });

  const response = await fetch(`${app.base}/api/posts/${post.id}/publish`, {
    method: "POST",
    headers: agent,
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.post.status, "published");
  assert.equal(body.post.scheduledAt, null);
});

test("editing a scheduled post can move it or clear the schedule", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const first = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const post = await createPost(app.base, {
    name: "Move me",
    facebook: "Facebook text",
    scheduledAt: first,
  });

  const later = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const moved = await fetch(`${app.base}/api/posts/${post.id}`, {
    method: "PUT",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({ scheduledAt: later }),
  });
  assert.equal(moved.status, 200);
  const movedBody = await moved.json();
  assert.equal(movedBody.post.scheduledAt, later);
  assert.equal(movedBody.post.status, "scheduled");
  assert.equal(movedBody.post.facebook, "Facebook text");

  const cleared = await fetch(`${app.base}/api/posts/${post.id}`, {
    method: "PUT",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({ scheduledAt: "" }),
  });
  assert.equal(cleared.status, 200);
  const clearedBody = await cleared.json();
  assert.equal(clearedBody.post.scheduledAt, null);
  assert.equal(clearedBody.post.status, "draft");
});

test("a post cannot be scheduled in the past", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const response = await fetch(`${app.base}/api/posts`, {
    method: "POST",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({
      facebook: "Too late",
      scheduledAt: "2020-01-01T00:00:00Z",
    }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.match(body.error, /future/);
});
