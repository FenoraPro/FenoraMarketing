#!/usr/bin/env node
// Put the renovation campaign into the Fenora posts desk and publish A1.
//
// Needs two environment variables:
//   SOCIAL_API_URL  the live site, e.g. https://fenoramarketing.vercel.app
//   SOCIAL_API_KEY  the same value as AGENT_API_KEY in Vercel
//
// It creates the 16 ads as drafts (skipping any that already exist), then
// publishes A1 to Facebook and Instagram. No other ad is published.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
// Take the first web address from the value. A copied label around the URL
// (for example "URL\thttps://...") then does not break the script.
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
const HERO = "A1";

if (!BASE || !KEY) {
  console.error("Missing SOCIAL_API_URL or SOCIAL_API_KEY in the environment.");
  process.exit(2);
}

const posts = JSON.parse(
  fs.readFileSync(path.join(ROOT, "content", "campaigns", "renovation.json"), "utf8"),
);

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

  const byName = new Map((state.posts || []).map((post) => [post.name, post]));

  // Create in reverse so A1 is the newest and sits at the top of the desk.
  const created = {};
  for (const post of [...posts].reverse()) {
    const payload = {
      name: post.name,
      facebook: post.facebook,
      instagram: post.instagram,
      image: `${IMAGE_BASE}/campaigns/${post.image}`,
      alt: post.alt,
    };
    let saved = byName.get(post.name);
    if (!saved) {
      saved = (await api("POST", "/api/posts", payload)).post;
      console.log(`+ draft  ${post.key}  ${saved.id}`);
    } else if (saved.status === "draft" || saved.status === "failed") {
      saved = (await api("PUT", `/api/posts/${saved.id}`, payload)).post;
      console.log(`~ draft  ${post.key}  ${saved.id} (updated)`);
    } else {
      console.log(`= exists ${post.key}  ${saved.id}  status=${saved.status}`);
    }
    created[post.key] = saved;
    byName.set(post.name, saved);
  }

  const hero = created[HERO];
  if (!hero) throw new Error("Hero post A1 was not created.");

  if (hero.status === "published") {
    console.log("Hero A1 is already published.");
  } else {
    console.log(
      `Publishing hero ${HERO} (${hero.id}) to ${hero.platforms.join(" + ")} ...`,
    );
    const published = await api("POST", `/api/posts/${hero.id}/publish`);
    console.log(`Hero A1 status: ${published.post?.status}`);
    for (const row of published.post?.results || []) {
      console.log(
        `  ${row.platform}: ${row.ok ? "OK " + (row.url || row.id) : "FAILED — " + row.error}`,
      );
    }
  }

  const finalState = await api("GET", "/api/state");
  const mine = finalState.posts.filter((post) =>
    posts.some((item) => item.name === post.name),
  );
  const drafts = mine.filter((post) => post.status === "draft").length;
  console.log(`\nCampaign posts in the desk: ${mine.length} (${drafts} drafts).`);
  const liveHero = mine.find(
    (post) => post.name === posts.find((item) => item.key === HERO).name,
  );
  console.log("Hero:", liveHero?.status, JSON.stringify(liveHero?.results || []));
  if (liveHero?.status !== "published") process.exitCode = 4;
}

main().catch((error) => {
  console.error(error.message);
  if (error.data) console.error(JSON.stringify(error.data));
  process.exit(1);
});
