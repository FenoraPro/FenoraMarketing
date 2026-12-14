import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { emptyState } from "../src/state.js";
import { requestPath, toWebHandler } from "../src/vercel.js";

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

function makeConfig() {
  return {
    demo: true,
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
    store: memoryStore(demoState()),
  };
}

const agent = { authorization: "Bearer agent-key-123" };

function handler() {
  return toWebHandler(createApp(makeConfig()));
}

function call(fetchHandler, path, init = {}) {
  return fetchHandler(new Request(`https://posts.test${path}`, init));
}

test("the web handler answers /api/session", async () => {
  const response = await call(handler(), "/api/session");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { authed: false, demo: true });
});

test("the web handler answers /api/health without a session", async () => {
  const response = await call(handler(), "/api/health");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
});

test("a rewritten path is rebuilt from the path parameter", async () => {
  const response = await call(handler(), "/api/index?path=session");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { authed: false, demo: true });
});

test("requestPath keeps a real path and rebuilds a rewritten one", () => {
  assert.equal(
    requestPath(new Request("https://posts.test/api/session")),
    "/api/session",
  );
  assert.equal(
    requestPath(
      new Request(
        "https://posts.test/api/index?path=auth/facebook/callback&code=1",
      ),
    ),
    "/api/auth/facebook/callback",
  );
});

test("the agent key survives the adapter", async () => {
  const response = await call(handler(), "/api/state", { headers: agent });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.accounts.facebook.connected, true);
});

test("a nested path reaches the app: create, then publish", async () => {
  const fetchHandler = handler();

  const created = await call(fetchHandler, "/api/posts", {
    method: "POST",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({
      name: "From the adapter",
      facebook: "Facebook text",
      instagram: "Instagram text",
      image: "https://fenora.pro/images/desk-crm.jpg",
    }),
  });
  assert.equal(created.status, 201);
  const post = (await created.json()).post;

  const published = await call(fetchHandler, `/api/posts/${post.id}/publish`, {
    method: "POST",
    headers: agent,
  });
  assert.equal(published.status, 200);
  const body = await published.json();
  assert.equal(body.post.status, "published");
  assert.equal(body.post.results.length, 2);
});

test("the login cookie is passed back", async () => {
  const response = await call(handler(), "/api/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "secret-password" }),
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /^fp_session=/);
});

test("a redirect keeps its status and location", async () => {
  const response = await call(handler(), "/api/auth/facebook/start");
  assert.equal(response.status, 302);
  assert.match(response.headers.get("location"), /Sign\+in\+first/);
});

test("a throwing app returns JSON, not a crashed function", async () => {
  const fetchHandler = toWebHandler(async () => {
    throw new Error("boom");
  });
  const response = await call(fetchHandler, "/api/state");
  assert.equal(response.status, 500);
  assert.match(await response.text(), /Something went wrong/);
});

test("a request body over 1 MB is refused", async () => {
  const fetchHandler = toWebHandler(async () => {
    throw new Error("the app must not be called");
  });
  const response = await call(fetchHandler, "/api/posts", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "a".repeat(1_000_001),
  });
  assert.equal(response.status, 413);
});
