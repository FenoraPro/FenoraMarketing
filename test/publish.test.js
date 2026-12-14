import test from "node:test";
import assert from "node:assert/strict";
import { fakeFetch, jpegBytes, pngBytes, resetFetch } from "./helpers.js";
import { publishFacebook, publishInstagram, verifyJpeg } from "../src/publish.js";

const config = { meta: { graphVersion: "v27.0" } };
const page = { id: "123", accessToken: "page-token" };
const basePost = {
  facebook: "Hello",
  instagram: "Caption",
  image: "https://cdn.test/a.jpg",
  alt: "Alt text",
};

test.afterEach(() => resetFetch());

test("a Facebook text post goes to the Page feed", async () => {
  const calls = fakeFetch(() => ({ body: { id: "123_9" } }));
  const result = await publishFacebook(config, page, { ...basePost, image: null });

  assert.match(calls[0].url, /\/v27\.0\/123\/feed$/);
  assert.equal(calls[0].headers.Authorization, "Bearer page-token");
  assert.deepEqual(JSON.parse(calls[0].body), { message: "Hello" });
  assert.equal(result.url, "https://www.facebook.com/123_9");
});

test("a Facebook photo post sends the image URL", async () => {
  const calls = fakeFetch(() => ({ body: { id: "1", post_id: "123_10" } }));
  const result = await publishFacebook(config, page, basePost);

  assert.match(calls[0].url, /\/123\/photos$/);
  assert.equal(calls[0].body.get("url"), "https://cdn.test/a.jpg");
  assert.equal(calls[0].body.get("message"), "Hello");
  assert.equal(result.id, "123_10");
});

test("a PNG is rejected before Instagram is called", async () => {
  fakeFetch(() => ({ binary: pngBytes, contentType: "image/png" }));
  await assert.rejects(verifyJpeg("https://cdn.test/a.png"), /JPEG images only/);
});

test("Instagram checks the JPEG, creates a container and publishes", async () => {
  const responses = [
    { binary: jpegBytes, contentType: "image/jpeg" },
    { body: { id: "container_1" } },
    { body: { status_code: "IN_PROGRESS" } },
    { body: { status_code: "FINISHED" } },
    { body: { id: "media_9" } },
    { body: { permalink: "https://www.instagram.com/p/abc/" } },
  ];
  let index = 0;
  const calls = fakeFetch(() => responses[index++]);

  const result = await publishInstagram(
    config,
    { pageId: "123", accessToken: "page-token", igUserId: "178" },
    basePost,
  );

  assert.equal(result.id, "media_9");
  assert.equal(result.url, "https://www.instagram.com/p/abc/");
  assert.equal(calls[0].url, "https://cdn.test/a.jpg");
  assert.match(calls[1].url, /\/178\/media$/);
  assert.equal(calls[1].body.get("image_url"), "https://cdn.test/a.jpg");
  assert.equal(calls[1].body.get("alt_text"), "Alt text");
  assert.match(calls[4].url, /\/178\/media_publish$/);
  assert.equal(calls[4].body.get("creation_id"), "container_1");
});

test("Instagram reports a rejected container", async () => {
  const responses = [
    { binary: jpegBytes, contentType: "image/jpeg" },
    { body: { id: "container_1" } },
    { body: { status_code: "ERROR", status: "The image is too wide." } },
  ];
  let index = 0;
  fakeFetch(() => responses[index++]);

  await assert.rejects(
    publishInstagram(
      config,
      { pageId: "123", accessToken: "page-token", igUserId: "178" },
      basePost,
    ),
    /too wide/,
  );
});

test("a dead image link gives a clear error", async () => {
  fakeFetch(() => ({ body: { error: "nope" }, status: 404 }));
  await assert.rejects(verifyJpeg("https://cdn.test/missing.jpg"), /HTTP 404/);
});
