import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { emptyState } from "../src/state.js";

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

test("an unknown API path returns 404", async (t) => {
  const app = await start(makeConfig());
  t.after(() => app.close());

  const response = await fetch(`${app.base}/api/nope`, { headers: agent });
  assert.equal(response.status, 404);
});
