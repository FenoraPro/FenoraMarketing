#!/usr/bin/env node
// Put the nine billboard ads into the Fenora posts desk.
//
// E1 is published now to Facebook and Instagram. E2 is scheduled for 14:00
// UK time and E3 for 18:00 UK time today. The other six stay as drafts.
//
// Needs two environment variables:
//   SOCIAL_API_URL  the live site, e.g. https://fenoramarketing.vercel.app
//   SOCIAL_API_KEY  the same value as AGENT_API_KEY in Vercel
//
// Optional: IMAGE_BASE (defaults to SOCIAL_API_URL), SCHEDULE_DATE (YYYY-MM-DD)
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

function ukDate(at = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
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

const posts = JSON.parse(
  fs.readFileSync(path.join(ROOT, "content", "campaigns", "billboards.json"), "utf8"),
);

const scheduleDate = String(process.env.SCHEDULE_DATE || ukDate(HERE_NOW));
if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduleDate)) {
  console.error("SCHEDULE_DATE must look like 2026-12-16.");
  process.exit(2);
}

function scheduledIso(post) {
  if (!post.slot || post.slot === "now") return null;
  if (!/^\d{2}:\d{2}$/.test(post.slot)) {
    throw new Error(`Unknown slot "${post.slot}" for ${post.key}.`);
  }
  return ukWallToIso(scheduleDate, post.slot).toISOString();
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

  // Check the times before touching the desk. A post that is already
  // scheduled or published for that slot is fine; a new past slot is not.
  const times = new Map();
  for (const post of posts) {
    const iso = scheduledIso(post);
    times.set(post.key, iso);
    if (iso && post.key !== "E1" && new Date(iso).getTime() <= HERE_NOW.getTime()) {
      const existing = byName.get(post.name);
      const handled =
        existing &&
        (existing.status === "published" ||
          existing.status === "partial" ||
          (existing.status === "scheduled" && existing.scheduledAt === iso));
      if (!handled) {
        console.error(
          `The ${post.slot} slot (${ukTime(iso)}) has passed. Set SCHEDULE_DATE or run earlier.`,
        );
        process.exit(4);
      }
    }
  }
  console.log(`UK date for the schedule: ${scheduleDate}`);

  // Create in reverse so E1 is the newest and sits at the top of the desk.
  const saved = {};
  for (const post of [...posts].reverse()) {
    const scheduledAt = times.get(post.key) || "";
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
      if (current.status === "scheduled" && scheduledAt && new Date(scheduledAt) <= HERE_NOW) {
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
    saved[post.key] = current;
    byName.set(post.name, current);
  }

  // Publish E1 now to both platforms.
  const hero = saved.E1;
  if (!hero) throw new Error("Hero post E1 was not created.");
  if (hero.status === "published") {
    console.log("Hero E1 is already published.");
  } else {
    console.log(`Publishing hero E1 (${hero.id}) to ${hero.platforms.join(" + ")} ...`);
    const published = await api("POST", `/api/posts/${hero.id}/publish`);
    console.log(`Hero E1 status: ${published.post?.status}`);
    for (const row of published.post?.results || []) {
      console.log(
        `  ${row.platform}: ${row.ok ? "OK " + (row.url || row.id) : "FAILED — " + row.error}`,
      );
    }
    saved.E1 = published.post;
  }

  const finalState = await api("GET", "/api/state");
  const mine = posts
    .map((post) => finalState.posts.find((item) => item.name === post.name))
    .filter(Boolean);
  const published = mine.filter((post) => post.status === "published").length;
  const scheduled = mine.filter((post) => post.status === "scheduled").length;
  const drafts = mine.filter((post) => post.status === "draft").length;

  console.log(`\nBillboard posts in the desk: ${mine.length}`);
  console.log(`  published: ${published}`);
  console.log(`  scheduled: ${scheduled}`);
  console.log(`  drafts:    ${drafts}`);
  for (const key of ["E1", "E2", "E3"]) {
    const post = mine.find((item) => item.name === posts.find((p) => p.key === key).name);
    if (!post) continue;
    const when = post.scheduledAt ? ukTime(post.scheduledAt) : "";
    console.log(
      `  ${key}: ${post.status}${when ? ` — ${when}` : ""}${
        post.results
          ? ` — ${post.results
              .map((row) => `${row.platform}=${row.ok ? row.url || row.id : "FAILED"}`)
              .join(", ")}`
          : ""
      }`,
    );
  }

  const liveHero = mine.find((post) => post.name === posts.find((p) => p.key === "E1").name);
  const liveTwo = mine.find((post) => post.name === posts.find((p) => p.key === "E2").name);
  const liveThree = mine.find((post) => post.name === posts.find((p) => p.key === "E3").name);
  const sentOrWaiting = (post) =>
    post?.status === "scheduled" || post?.status === "published";
  const ok =
    liveHero?.status === "published" && sentOrWaiting(liveTwo) && sentOrWaiting(liveThree);
  if (!ok) process.exitCode = 4;
}

main().catch((error) => {
  console.error(error.message);
  if (error.data) console.error(JSON.stringify(error.data));
  process.exit(1);
});
