#!/usr/bin/env node
// Creates the "Measure twice. Type once." post in the Fenora posts desk as a
// draft for Facebook and Instagram. Nothing is published.
//
// Needs two environment variables:
//   SOCIAL_API_URL  the live site, e.g. https://fenoramarketing.vercel.app
//   SOCIAL_API_KEY  the same value as AGENT_API_KEY in Vercel
//
// Optional: IMAGE_BASE (defaults to SOCIAL_API_URL)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

function siteUrl(value) {
  const match = String(value || "").match(/https?:\/\/[^\s]+/);
  if (!match) return "";
  const candidate = match[0].replace(/["')\],.;:>]+$/, "").replace(/\/+$/, "");
  try {
    new URL(candidate);
    return candidate;
  } catch {
    return "";
  }
}

const BASE = siteUrl(process.env.SOCIAL_API_URL);
const IMAGE_BASE = siteUrl(process.env.IMAGE_BASE) || BASE;
const KEY = String(process.env.SOCIAL_API_KEY || "");

if (!BASE || !KEY) {
  console.error("Missing SOCIAL_API_URL or SOCIAL_API_KEY in the environment.");
  process.exit(2);
}

const post = JSON.parse(
  fs.readFileSync(path.join(ROOT, "content", "campaigns", "measure-twice.json"), "utf8"),
);

// Check the copy against the Fenora rules before touching the desk.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
const problems = [];

function checkCaption(network, text, minTags, maxTags, limit) {
  if (typeof text !== "string" || !text.trim()) {
    problems.push(`${network}: copy is missing`);
    return;
  }
  if (text.length > limit) problems.push(`${network}: ${text.length} characters, limit ${limit}`);
  if (text.includes("!")) problems.push(`${network}: exclamation mark`);
  if (EMOJI.test(text)) problems.push(`${network}: emoji`);
  if (/[\u2013\u2014]/.test(text)) problems.push(`${network}: en dash or em dash`);
  if (/\b(not|isn't|is not)\b[^.]*\bbut\b/i.test(text)) problems.push(`${network}: possible not-X-but-Y construction`);
  const tags = text.match(/#[A-Za-z0-9_]+/g) || [];
  if (tags.length < minTags || tags.length > maxTags) {
    problems.push(`${network}: ${tags.length} hashtags, expected ${minTags}-${maxTags}`);
  }
  for (const tag of tags) {
    if (tag !== tag.toLowerCase()) problems.push(`${network}: hashtag ${tag} is not lowercase`);
  }
  const last = text.split("\n").pop() || "";
  if (tags.length && last !== tags.join(" ")) {
    problems.push(`${network}: hashtags must be grouped on the last line`);
  }
}

checkCaption("facebook", post.facebook, 0, 2, 63206);
checkCaption("instagram", post.instagram, 4, 6, 2200);
if (/https?:\/\/|www\./i.test(post.instagram || "")) {
  problems.push("instagram: links are not clickable, use Link in bio");
}
if (!/https:\/\/fenora\.pro\/welcome\?trial=1/.test(post.facebook || "")) {
  problems.push("facebook: trial link missing");
}
if (!/Link in bio\./.test(post.instagram || "")) {
  problems.push("instagram: Link in bio missing");
}
if (!post.name || !post.image || !post.alt) {
  problems.push("missing name, image or alt text");
}

if (problems.length) {
  console.error("Post rules failed:\n" + problems.map((line) => `  - ${line}`).join("\n"));
  process.exit(2);
}

async function api(method, route, body) {
  const response = await fetch(`${BASE}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${KEY}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!response.ok) {
    const error = new Error(
      `${method} ${route} failed (${response.status}): ${data.error || text.slice(0, 300)}`,
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

async function checkImage(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  const bytes = Buffer.from(await response.arrayBuffer());
  const jpeg =
    bytes.length > 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  if (!response.ok || !jpeg || bytes.length > 8 * 1024 * 1024) {
    throw new Error(
      `Image check failed for ${url} (HTTP ${response.status}, ${bytes.length} bytes, JPEG=${jpeg}). Deploy first, then run again.`,
    );
  }
  console.log(`Image is live as a JPEG (${Math.round(bytes.length / 1024)} KB): ${url}`);
}

async function main() {
  const state = await api("GET", "/api/state");
  const fb = state.accounts?.facebook;
  const ig = state.accounts?.instagram;
  console.log(
    "Accounts:",
    `Facebook=${fb?.connected ? fb.pageName || "connected" : "NOT CONNECTED"}`,
    `Instagram=${ig?.connected ? "@" + (ig.username || "connected") : "NOT CONNECTED"}`,
  );
  if (!fb?.connected || !ig?.connected) {
    console.error("Connect both accounts before creating the post. Nothing was created.");
    process.exit(3);
  }

  const imageUrl = `${IMAGE_BASE}/campaigns/${post.image}`;
  await checkImage(imageUrl);

  const payload = {
    name: post.name,
    facebook: post.facebook,
    instagram: post.instagram,
    image: imageUrl,
    alt: post.alt,
  };

  const existing = (state.posts || []).find((item) => item.name === post.name);
  let saved;
  if (!existing) {
    saved = (await api("POST", "/api/posts", payload)).post;
    console.log(`+ created draft ${saved.id}`);
  } else if (existing.status === "draft" || existing.status === "failed") {
    saved = (await api("PUT", `/api/posts/${existing.id}`, payload)).post;
    console.log(`~ updated ${existing.status} post ${saved.id}`);
  } else {
    saved = existing;
    console.log(`= post already exists with status ${existing.status} (${existing.id}), left untouched`);
  }

  const finalState = await api("GET", "/api/state");
  const live = (finalState.posts || []).find((item) => item.name === post.name);
  if (!live) {
    console.error("Verification failed: the post is not in the desk.");
    process.exit(4);
  }
  console.log(`\nIn the desk: ${live.status} | ${live.name} | ${live.id}`);
  console.log(`Facebook copy: ${live.facebook.length} characters`);
  console.log(`Instagram copy: ${live.instagram.length} characters`);
  console.log(`Image: ${live.image}`);
  console.log(`Alt text: ${live.alt ? "set" : "MISSING"}`);
  if (live.status !== "draft") {
    console.log(`Note: status is ${live.status}. This script never publishes.`);
  } else {
    console.log("Draft is ready. Nothing was published.");
  }
}

main().catch((error) => {
  console.error(error.message);
  if (error.data) console.error(JSON.stringify(error.data));
  process.exit(1);
});
