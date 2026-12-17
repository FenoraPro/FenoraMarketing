#!/usr/bin/env node
// Put the clean campaign (N01 to N14) into the Fenora posts desk as drafts.
//
// Needs two environment variables:
//   SOCIAL_API_URL  the live site, e.g. https://fenoramarketing.vercel.app
//   SOCIAL_API_KEY  the same value as AGENT_API_KEY in Vercel
//
// The script validates the copy and the live images first. It then creates or
// updates the 14 posts as drafts. It never publishes and never schedules.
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
const DRY = process.argv.includes("--check");

if ((!BASE || !KEY) && !DRY) {
  console.error("Missing SOCIAL_API_URL or SOCIAL_API_KEY in the environment.");
  process.exit(2);
}
if (DRY && !IMAGE_BASE) {
  console.error("Missing SOCIAL_API_URL (or IMAGE_BASE) for the image check.");
  process.exit(2);
}

const posts = JSON.parse(
  fs.readFileSync(path.join(ROOT, "content", "campaigns", "clean.json"), "utf8"),
);

const BANNED = [
  /!/,
  /—/,
  /–/,
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u,
  /\b(revolutionary|game[- ]changing|seamless|unlock|empower|all-in-one)\b/i,
  /\bFenora (makes|builds|manufactures|fits|installs|sells) (windows|doors)\b/i,
];

function validate() {
  const errors = [];
  if (!Array.isArray(posts) || posts.length !== 14) {
    errors.push(`Expected 14 posts, found ${Array.isArray(posts) ? posts.length : typeof posts}.`);
  }
  const names = new Set();
  posts.forEach((post, index) => {
    const tag = post.key || `#${index + 1}`;
    const wantKey = `N${String(index + 1).padStart(2, "0")}`;
    if (post.key !== wantKey) errors.push(`${tag}: key should be ${wantKey}.`);
    if (!post.name || !post.name.startsWith(`${wantKey} · `)) {
      errors.push(`${tag}: name should start with "${wantKey} · ".`);
    }
    if (names.has(post.name)) errors.push(`${tag}: duplicate name ${post.name}.`);
    names.add(post.name);
    if (!post.image || !/^clean\/[a-z0-9-]+\.jpg$/.test(post.image)) {
      errors.push(`${tag}: image should be clean/<slug>.jpg.`);
    }
    if (!post.alt || post.alt.length < 80 || post.alt.length > 1000) {
      errors.push(`${tag}: alt text must be 80 to 1000 characters (is ${post.alt?.length}).`);
    }
    for (const field of ["facebook", "instagram"]) {
      const copy = post[field];
      if (!copy) {
        errors.push(`${tag}: missing ${field} copy.`);
        continue;
      }
      BANNED.forEach((rule) => {
        if (rule.test(copy)) errors.push(`${tag}: ${field} copy matches banned rule ${rule}.`);
      });
      if (field === "alt") continue;
      const tags = copy.match(/#[A-Za-z0-9_]+/g) || [];
      if (tags.some((t) => t !== t.toLowerCase())) {
        errors.push(`${tag}: ${field} hashtags must be lowercase.`);
      }
      const lastLine = copy.split("\n").map((line) => line.trim()).filter(Boolean).pop() || "";
      const lastTokens = lastLine.split(/\s+/).filter(Boolean);
      if (!lastTokens.length || !lastTokens.every((t) => /^#[a-z0-9_]+$/.test(t))) {
        errors.push(`${tag}: ${field} must end with a line of hashtags only.`);
      }
      if (lastTokens.length !== tags.length) {
        errors.push(`${tag}: ${field} has hashtags outside the last line.`);
      }
      if (field === "facebook") {
        if (tags.length > 2) errors.push(`${tag}: facebook has ${tags.length} hashtags (max 2).`);
      } else {
        if (tags.length < 4 || tags.length > 6) {
          errors.push(`${tag}: instagram has ${tags.length} hashtags (need 4 to 6).`);
        }
        if (!copy.includes("Link in bio.")) errors.push(`${tag}: instagram needs "Link in bio."`);
        if (/https?:\/\//.test(copy)) errors.push(`${tag}: instagram copy contains a link.`);
      }
      if (copy.length > 2200) errors.push(`${tag}: ${field} copy is ${copy.length} characters.`);
    }
  });
  return errors;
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

async function checkImages() {
  const errors = [];
  for (const post of posts) {
    const url = `${IMAGE_BASE}/campaigns/${post.image}`;
    let response;
    try {
      response = await fetch(url, { method: "GET", redirect: "follow" });
    } catch (error) {
      errors.push(`${post.key}: ${url} could not be fetched (${error.message}).`);
      continue;
    }
    const type = response.headers.get("content-type") || "";
    const length = Number(response.headers.get("content-length") || 0);
    if (response.status !== 200 || !type.startsWith("image/jpeg") || length < 30000) {
      errors.push(`${post.key}: ${url} returned ${response.status} ${type} ${length} bytes.`);
    }
    await response.arrayBuffer().catch(() => {});
  }
  return errors;
}

async function main() {
  const errors = validate();
  if (errors.length) {
    console.error("Copy validation failed:");
    errors.forEach((line) => console.error("  - " + line));
    process.exit(4);
  }
  console.log(`Copy checks passed for ${posts.length} posts.`);

  const imageErrors = await checkImages();
  if (imageErrors.length) {
    console.error("Image check failed:");
    imageErrors.forEach((line) => console.error("  - " + line));
    process.exit(5);
  }
  console.log("All 14 poster JPEGs are live and under the expected URLs.");
  if (DRY) return;

  const state = await api("GET", "/api/state");
  const fb = state.accounts?.facebook;
  const ig = state.accounts?.instagram;
  console.log(
    "Accounts:",
    `Facebook=${fb?.connected ? fb.pageName || "connected" : "NOT CONNECTED"}`,
    `Instagram=${ig?.connected ? "@" + (ig.username || "connected") : "NOT CONNECTED"}`,
  );

  const byName = new Map((state.posts || []).map((post) => [post.name, post]));
  const saved = {};
  // Create in reverse so N01 is the newest and sits at the top of the desk.
  for (const post of [...posts].reverse()) {
    const payload = {
      name: post.name,
      facebook: post.facebook,
      instagram: post.instagram,
      image: `${IMAGE_BASE}/campaigns/${post.image}`,
      alt: post.alt,
    };
    let row = byName.get(post.name);
    if (!row) {
      row = (await api("POST", "/api/posts", payload)).post;
      console.log(`+ draft  ${post.key}  ${row.id}`);
    } else if (row.status === "draft" || row.status === "failed") {
      row = (await api("PUT", `/api/posts/${row.id}`, payload)).post;
      console.log(`~ draft  ${post.key}  ${row.id} (updated)`);
    } else {
      console.log(`= kept   ${post.key}  ${row.id}  status=${row.status} (not touched)`);
    }
    saved[post.key] = row;
    byName.set(post.name, row);
  }

  const finalState = await api("GET", "/api/state");
  const mine = finalState.posts.filter((post) => posts.some((item) => item.name === post.name));
  const counts = {};
  for (const row of mine) counts[row.status] = (counts[row.status] || 0) + 1;
  console.log(`\nClean campaign posts in the desk: ${mine.length}`, JSON.stringify(counts));
  const wrong = mine.filter((row) => row.status !== "draft");
  if (mine.length !== posts.length || wrong.length) {
    console.error("Unexpected final state. Non-draft rows:", wrong.map((r) => `${r.name} (${r.status})`));
    process.exitCode = 6;
  }
  const top = finalState.posts.slice(0, 14).map((p) => p.name);
  console.log("Top of the desk:", top[0], "…", top[top.length - 1]);
}

main().catch((error) => {
  console.error(error.message);
  if (error.data) console.error(JSON.stringify(error.data));
  process.exit(1);
});
