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

test("a video URL is allowed for Instagram and gives no JPEG warning", () => {
  const post = buildPost({
    instagram: "Caption",
    image: "https://cdn.test/ad.mp4",
  });
  assert.deepEqual(post.platforms, ["instagram"]);
  assert.deepEqual(postWarnings(post), []);
});

test("a video post with Facebook text is saved for Instagram only", () => {
  const post = buildPost({
    facebook: "Also here",
    instagram: "Caption",
    image: "https://cdn.test/ad.MOV",
  });
  assert.deepEqual(post.platforms, ["instagram"]);
  assert.match(postWarnings(post).join(" "), /Instagram as a Reel/);
});

test("a video post needs an Instagram caption", () => {
  assert.throws(
    () =>
      buildPost({
        facebook: "Only here",
        image: "https://cdn.test/ad.mp4",
      }),
    /Add the Instagram caption/,
  );
});

test("a JPEG link gives no warning", () => {
  const post = buildPost({
    instagram: "Caption",
    image: "https://cdn.test/a.jpg",
  });
  assert.deepEqual(postWarnings(post), []);
});

test("a future schedule is stored in UTC and makes the post scheduled", () => {
  const post = buildPost(
    {
      facebook: "At two",
      scheduledAt: "2026-12-16T14:00:00+00:00",
    },
    new Date("2026-12-16T09:00:00Z"),
  );
  assert.equal(post.scheduledAt, "2026-12-16T14:00:00.000Z");
  assert.equal(post.status, "scheduled");
});

test("a schedule in summer time is converted from the offset", () => {
  const post = buildPost(
    { facebook: "Summer", scheduledAt: "2026-07-01T14:00:00+01:00" },
    new Date("2026-06-30T09:00:00Z"),
  );
  assert.equal(post.scheduledAt, "2026-07-01T13:00:00.000Z");
});

test("a schedule needs a real time zone, a real date and a future time", () => {
  const now = new Date("2026-12-16T09:00:00Z");
  assert.throws(
    () => buildPost({ facebook: "x", scheduledAt: "2026-12-16T14:00" }, now),
    /time zone/,
  );
  assert.throws(
    () => buildPost({ facebook: "x", scheduledAt: "2026-02-31T14:00:00Z" }, now),
    /real date/,
  );
  assert.throws(
    () => buildPost({ facebook: "x", scheduledAt: "2026-12-16T08:59:59Z" }, now),
    /future/,
  );
});

test("an empty schedule leaves a draft", () => {
  const post = buildPost({ facebook: "Draft", scheduledAt: "" });
  assert.equal(post.scheduledAt, null);
  assert.equal(post.status, "draft");
});
