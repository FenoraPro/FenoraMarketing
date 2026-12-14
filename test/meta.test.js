import test from "node:test";
import assert from "node:assert/strict";
import { fakeFetch, resetFetch } from "./helpers.js";
import {
  authorizeUrl,
  callbackUrl,
  chooseFacebookPage,
  chooseInstagramPage,
  exchangeCode,
  listPages,
  mergePages,
  metaReady,
} from "../src/meta.js";

const config = {
  meta: {
    appId: "app-1",
    appSecret: "secret-1",
    graphVersion: "v27.0",
  },
};

test.afterEach(() => resetFetch());

test("metaReady needs both the id and the secret", () => {
  assert.equal(metaReady(config), true);
  assert.equal(metaReady({ meta: { appId: "x", appSecret: "" } }), false);
});

test("the callback URL is per platform", () => {
  assert.equal(
    callbackUrl("https://posts.test", "instagram"),
    "https://posts.test/api/auth/instagram/callback",
  );
});

test("the authorize URL carries scopes, state and the callback", () => {
  const url = new URL(
    authorizeUrl(config, "instagram", "state-1", "https://posts.test"),
  );
  assert.equal(url.hostname, "www.facebook.com");
  assert.equal(url.pathname, "/v27.0/dialog/oauth");
  assert.equal(url.searchParams.get("client_id"), "app-1");
  assert.equal(
    url.searchParams.get("redirect_uri"),
    "https://posts.test/api/auth/instagram/callback",
  );
  assert.match(url.searchParams.get("scope"), /instagram_content_publish/);
  assert.equal(url.searchParams.get("state"), "state-1");
});

test("the code exchange sends the same callback URL", async () => {
  const calls = fakeFetch(() => ({ body: { access_token: "short" } }));
  const token = await exchangeCode(config, "code-1", "https://posts.test", "facebook");

  assert.equal(token.access_token, "short");
  const url = new URL(calls[0].url);
  assert.equal(
    url.searchParams.get("redirect_uri"),
    "https://posts.test/api/auth/facebook/callback",
  );
  assert.equal(url.searchParams.get("client_secret"), "secret-1");
});

test("Page discovery follows paging and keeps Instagram data", async () => {
  let index = 0;
  const responses = [
    {
      body: {
        data: [
          {
            id: "1",
            name: "One",
            access_token: "token-1",
            instagram_business_account: { id: "ig-1", username: "one" },
          },
        ],
        paging: { next: "https://graph.facebook.com/v27.0/me/accounts?after=x" },
      },
    },
    { body: { data: [{ id: "2", name: "Two", access_token: "token-2" }] } },
  ];
  const calls = fakeFetch(() => responses[index++]);

  const pages = await listPages(config, "user-token", { withInstagram: true });

  assert.deepEqual(pages.map((page) => page.id), ["1", "2"]);
  assert.equal(pages[0].instagram.id, "ig-1");
  assert.equal(calls.length, 2);
  assert.match(decodeURIComponent(calls[0].url), /instagram_business_account/);
});

test("a merge keeps the Instagram link from the earlier login", () => {
  const oldPages = [
    { id: "1", name: "One", accessToken: "old", instagram: { id: "ig", username: "x" } },
  ];
  const newPages = [{ id: "1", name: "One", accessToken: "new" }];

  const merged = mergePages(oldPages, newPages);
  assert.equal(merged[0].accessToken, "new");
  assert.equal(merged[0].instagram.id, "ig");
});

test("the preferred Page is used when it exists", () => {
  const pages = [
    { id: "1", name: "One", accessToken: "a", instagram: null },
    { id: "2", name: "Two", accessToken: "b", instagram: { id: "ig-2" } },
  ];

  assert.equal(chooseFacebookPage(pages, "2").id, "2");
  assert.equal(chooseFacebookPage(pages, "missing").id, "1");
  assert.equal(chooseInstagramPage(pages).id, "2");
  assert.equal(
    chooseInstagramPage(pages, { preferredIgId: "ig-2" }).id,
    "2",
  );
  assert.equal(chooseInstagramPage([pages[0]]), null);
});
