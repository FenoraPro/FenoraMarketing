import test from "node:test";
import assert from "node:assert/strict";
import { buildPost, postWarnings, LIMITS } from "../src/posts.js";

test("a post with both texts is valid", () => {
  const post = buildPost({
    name: "  Launch  ",
    facebook: "Facebook text",
    instagram: "Instagram text",
    image: "https://cdn.test/a.jpg",
    alt: "Alt",
  });

  assert.equal(post.name, "Launch");
  assert.deepEqual(post.platforms, ["facebook", "instagram"]);
  assert.equal(post.status, "draft");
  assert.equal(post.facebook, "Facebook text");
  assert.ok(post.id);
});

test("one platform is enough", () => {
  const post = buildPost({ facebook: "Only the Page" });
  assert.deepEqual(post.platforms, ["facebook"]);
  assert.equal(post.instagram, null);
});

test("an empty post is rejected", () => {
  assert.throws(() => buildPost({}), /Add text for Facebook or Instagram/);
});

test("Instagram needs an image", () => {
  assert.throws(
    () => buildPost({ instagram: "Caption" }),
    /Instagram needs an image URL/,
  );
});

test("the image must use https", () => {
  assert.throws(
    () => buildPost({ instagram: "Caption", image: "http://cdn.test/a.jpg" }),
    /must start with https/,
  );
});

test("the Instagram limit is enforced", () => {
  assert.throws(
    () =>
      buildPost({
        instagram: "a".repeat(LIMITS.instagram + 1),
        image: "https://cdn.test/a.jpg",
      }),
    /2,200/,
  );
});

test("a default name is made from the date", () => {
  const post = buildPost(
    { facebook: "Hello" },
    new Date("2026-12-20T09:30:00Z"),
  );
  assert.match(post.name, /^Post 2026-12-20/);
});

test("a non-JPEG link gives a warning for Instagram", () => {
  const post = buildPost({
    instagram: "Caption",
    image: "https://cdn.test/a.webp",
  });
  assert.match(postWarnings(post).join(" "), /JPEG only/);
});

test("a JPEG link gives no warning", () => {
  const post = buildPost({
    instagram: "Caption",
    image: "https://cdn.test/a.jpg",
  });
  assert.deepEqual(postWarnings(post), []);
});
