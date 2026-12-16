#!/usr/bin/env node
// Put the nine "The Break Room" comedy posts into the Fenora posts desk and
// schedule every one of them. Nothing is published straight away.
//
// Schedule (UK time, GMT in December 2026):
//   Thu 17 Dec: C1 08:00, C2 12:30, C3 17:30
//   Fri 18 Dec: C4 08:00, C5 12:30, C6 17:30
//   Sat 19 Dec: C7 08:00, C8 12:30, C9 17:30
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

// Convert a UK wall-clock date and time into a UTC instant. Handles GMT and
// British Summer Time, so the same script works all year.
function ukWallToIso(dateStr, timeStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  const offsetAt = (ms) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/London",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(new Date(ms))
        .map((part) => [part.type, part.value]),
    );
    return (
      Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        Number(parts.hour),
        Number(parts.minute),
      ) - ms
    );
  };
  let instant = wall - offsetAt(wall);
  instant = wall - offsetAt(instant);
  return new Date(instant);
}

function ukTime(iso) {
  return `${new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))} UK time`;
}

const BASE = siteUrl(process.env.SOCIAL_API_URL);
const IMAGE_BASE = siteUrl(process.env.IMAGE_BASE) || BASE;
const KEY = String(process.env.SOCIAL_API_KEY || "");
const HERE_NOW = new Date();

if (!BASE || !KEY) {
  console.error("Missing SOCIAL_API_URL or SOCIAL_API_KEY in the environment.");
  process.exit(2);
}

const raw = JSON.parse(
  fs.readFileSync(path.join(ROOT, "content", "campaigns", "comedy.json"), "utf8"),
);
const posts = Array.isArray(raw) ? raw : [];

if (posts.length !== 9) {
  console.error(`Expected 9 comedy posts, found ${posts.length}.`);
  process.exit(2);
}

// Check every post against the series rules before touching the desk.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
const LINK_OR_PITCH = /https?:\/\/|www\.|fenora\.pro\/|link in bio/i;
const FOLLOW_CTA = /Follow (Fenora Pro|@fenora\.pro) for more (site|workplace) humour\.$/;
const captionProblems = [];
const seenKeys = new Set();
const seenNames = new Set();

function checkCaption(key, network, text, minTags, maxTags, limit) {
  if (text.length > limit) captionProblems.push(`${key} ${network}: ${text.length} characters, limit ${limit}`);
  if (text.includes("!")) captionProblems.push(`${key} ${network}: exclamation mark`);
  if (EMOJI.test(text)) captionProblems.push(`${key} ${network}: emoji`);
  if (LINK_OR_PITCH.test(text)) captionProblems.push(`${key} ${network}: links and sales lines are not allowed`);
  const tags = text.match(/#[A-Za-z0-9_]+/g) || [];
  if (tags.length < minTags || tags.length > maxTags) {
    captionProblems.push(`${key} ${network}: ${tags.length} hashtags, expected ${minTags}-${maxTags}`);
  }
  for (const tag of tags) {
    if (tag !== tag.toLowerCase()) captionProblems.push(`${key} ${network}: hashtag ${tag} is not lowercase`);
  }
  const last = text.split("\n").pop() || "";
  if (tags.length && last !== tags.join(" ")) {
    captionProblems.push(`${key} ${network}: hashtags must be grouped on the last line`);
  }
  const body = tags.length && text.endsWith("\n\n" + last) ? text.slice(0, -(last.length + 2)) : text;
  if (!FOLLOW_CTA.test(body)) captionProblems.push(`${key} ${network}: follow call to action missing`);
}

for (const post of posts) {
  if (!/^C[1-9]$/.test(post.key || "")) {
    console.error(`Bad key "${post.key}".`);
    process.exit(2);
  }
  if (seenKeys.has(post.key)) {
    console.error(`Duplicate key "${post.key}".`);
    process.exit(2);
  }
  seenKeys.add(post.key);
  if (!post.name || seenNames.has(post.name)) {
    console.error(`Missing or duplicate name for ${post.key}.`);
    process.exit(2);
  }
  seenNames.add(post.name);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date || "")) {
    console.error(`Bad date "${post.date}" for ${post.key}.`);
    process.exit(2);
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(post.slot || "")) {
    console.error(`Bad slot "${post.slot}" for ${post.key}.`);
    process.exit(2);
  }
  if (!post.image || !post.facebook || !post.instagram || !post.alt) {
    captionProblems.push(`${post.key}: missing copy, alt text or image`);
    continue;
  }
  checkCaption(post.key, "facebook", post.facebook, 0, 2, 63206);
  checkCaption(post.key, "instagram", post.instagram, 4, 6, 2200);
}

if (captionProblems.length) {
  console.error("Caption rules failed:\n" + captionProblems.map((line) => `  - ${line}`).join("\n"));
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
    console.error("Connect both accounts before seeding. Nothing was posted.");
    process.exit(3);
  }

  // Every image must already be live as a JPEG before anything is scheduled.
  console.log("Checking images ...");
  for (const post of posts) {
    await checkImage(`${IMAGE_BASE}/campaigns/${post.image}`);
  }
  console.log(`All ${posts.length} images are live JPEGs.`);

  const byName = new Map((state.posts || []).map((post) => [post.name, post]));

  // Work out the exact UTC instant for every slot and check nothing is in the
  // past unless that exact post is already waiting or already sent.
  const times = new Map();
  for (const post of posts) {
    const iso = ukWallToIso(post.date, post.slot).toISOString();
    times.set(post.key, iso);
    if (new Date(iso).getTime() <= HERE_NOW.getTime()) {
      const existing = byName.get(post.name);
      const handled =
        existing &&
        (existing.status === "published" ||
          existing.status === "partial" ||
          (existing.status === "scheduled" && existing.scheduledAt === iso));
      if (!handled) {
        console.error(
          `The ${post.key} slot (${ukTime(iso)}) has passed. Create and schedule the campaign earlier.`,
        );
        process.exit(4);
      }
    }
  }

  // Create in reverse so C1 is created last and sits at the top of the desk.
  for (const post of [...posts].reverse()) {
    const scheduledAt = times.get(post.key);
    const payload = {
      name: post.name,
      facebook: post.facebook,
      instagram: post.instagram,
      image: `${IMAGE_BASE}/campaigns/${post.image}`,
      alt: post.alt,
      scheduledAt,
    };
    let current = byName.get(post.name);
    let keep = false;
    if (current) {
      // Never rewrite a post that already has a publish result. A partial
      // result must keep the successful platform recorded so it is not sent
      // twice.
      keep = current.status === "published" || current.status === "partial";
      if (current.status === "scheduled" && new Date(scheduledAt) <= HERE_NOW) {
        keep = true;
      }
    }

    if (!current) {
      current = (await api("POST", "/api/posts", payload)).post;
      console.log(`+ ${current.status.padEnd(9)} ${post.key}  ${current.id}`);
    } else if (!keep) {
      current = (await api("PUT", `/api/posts/${current.id}`, payload)).post;
      console.log(`~ ${current.status.padEnd(9)} ${post.key}  ${current.id} (updated)`);
    } else {
      console.log(`= ${current.status.padEnd(9)} ${post.key}  ${current.id}  status=${current.status}`);
    }
    byName.set(post.name, current);
  }

  // Read the desk back and check every one of the nine posts.
  const finalState = await api("GET", "/api/state");
  let ok = true;
  console.log("\nThe Break Room in the desk:");
  for (const post of posts) {
    const live = finalState.posts.find((item) => item.name === post.name);
    const expected = times.get(post.key);
    if (!live) {
      ok = false;
      console.log(`  MISSING  ${post.key}  ${post.name}`);
      continue;
    }
    const isWaiting = live.status === "scheduled" && live.scheduledAt === expected;
    const isSent = live.status === "published" || live.status === "partial";
    if (!isWaiting && !isSent) ok = false;
    if (!live.image || !live.image.includes(post.image)) ok = false;
    console.log(
      `  ${isWaiting ? "scheduled" : live.status.padEnd(9)} ${post.key}  ${ukTime(expected)}  ${expected}  ${live.id}`,
    );
  }

  console.log(`\nScheduled: ${finalState.posts.filter((p) => p.status === "scheduled").length} posts in the desk in total.`);
  console.log(`Total posts in the desk: ${finalState.posts.length}`);
  if (!ok) {
    console.error("Verification failed. Check the posts above before relying on the schedule.");
    process.exitCode = 4;
  } else {
    console.log("All 9 Break Room posts are scheduled.");
  }
}

main().catch((error) => {
  console.error(error.message);
  if (error.data) console.error(JSON.stringify(error.data));
  process.exit(1);
});
