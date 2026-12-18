// Shared validator, image check and draft seeder for Fenora poster campaigns.
// Used by scripts/seed-clean-posts.mjs and scripts/seed-christmas-posts.mjs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "..", "..");

export function siteUrl(value) {
  const match = String(value || "").match(/https?:\/\/[^\s]+/);
  if (!match) return "";
  const candidate = match[0].replace(/[\"')\],.;:>]+$/, "").replace(/\/+$/, "");
  try {
    new URL(candidate);
    return candidate;
  } catch {
    return "";
  }
}

const BANNED = [
  /!/,
  /—/,
  /–/,
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u,
  /\b(revolutionary|game[- ]changing|seamless|unlock|empower|all-in-one)\b/i,
  /\bFenora (makes|builds|manufactures|fits|installs|sells) (windows|doors)\b/i,
];

function validate(posts, campaign) {
  const { count, keyPrefix, imageDir, igLinkRule, requireChristmasTag } = campaign;
  const errors = [];
  if (!Array.isArray(posts) || posts.length !== count) {
    errors.push(`Expected ${count} posts, found ${Array.isArray(posts) ? posts.length : typeof posts}.`);
  }
  const names = new Set();
  posts.forEach((post, index) => {
    const tag = post.key || `#${index + 1}`;
    const wantKey = `${keyPrefix}${String(index + 1).padStart(2, "0")}`;
    if (post.key !== wantKey) errors.push(`${tag}: key should be ${wantKey}.`);
    if (!post.name || !post.name.startsWith(`${wantKey} · `)) {
      errors.push(`${tag}: name should start with "${wantKey} · ".`);
    }
    if (names.has(post.name)) errors.push(`${tag}: duplicate name ${post.name}.`);
    names.add(post.name);
    if (!post.image || !new RegExp(`^${imageDir}/[a-z0-9-]+\\.jpg$`).test(post.image)) {
      errors.push(`${tag}: image should be ${imageDir}/<slug>.jpg.`);
    }
    if (!post.alt || post.alt.length < 80 || post.alt.length > 1000) {
      errors.push(`${tag}: alt text must be 80 to 1000 characters (is ${post.alt?.length}).`);
    }
    if (/[!]/.test(post.alt || "") || /—|–/.test(post.alt || "")) {
      errors.push(`${tag}: alt text has an exclamation mark or dash.`);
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
        if (/https?:\/\//.test(copy)) errors.push(`${tag}: instagram copy contains a link.`);
        const hasLinkInBio = copy.includes("Link in bio.");
        if (igLinkRule === "always" && !hasLinkInBio) {
          errors.push(`${tag}: instagram needs "Link in bio."`);
        }
        if (igLinkRule === "trial") {
          const hasTrialCta = /free trial/i.test(copy);
          if (hasTrialCta !== hasLinkInBio) {
            errors.push(`${tag}: instagram needs "Link in bio." exactly when it has a trial call to action.`);
          }
        }
        if (requireChristmasTag && !copy.includes("#christmas") && !copy.includes("#merrychristmas")) {
          errors.push(`${tag}: instagram needs a Christmas hashtag.`);
        }
      }
      if (copy.length > 2200) errors.push(`${tag}: ${field} copy is ${copy.length} characters.`);
    }
  });
  return errors;
}

function localImageErrors(posts) {
  const errors = [];
  for (const post of posts) {
    const file = path.join(ROOT, "public", "campaigns", post.image);
    let buf;
    try {
      buf = fs.readFileSync(file);
    } catch {
      errors.push(`${post.key}: ${file} is missing.`);
      continue;
    }
    if (buf[0] !== 0xff || buf[1] !== 0xd8) errors.push(`${post.key}: ${file} is not a JPEG.`);
    if (buf.length < 30000 || buf.length > 1000000) {
      errors.push(`${post.key}: ${file} is ${buf.length} bytes (need 30 KB to 1 MB).`);
    }
  }
  return errors;
}

async function liveImageErrors(posts, imageBase) {
  const errors = [];
  for (const post of posts) {
    const url = `${imageBase}/campaigns/${post.image}`;
    let response;
    try {
      response = await fetch(url, { method: "GET", redirect: "follow" });
    } catch (error) {
      errors.push(`${post.key}: ${url} could not be fetched (${error.message}).`);
      continue;
    }
    const type = response.headers.get("content-type") || "";
    const length = Number(response.headers.get("content-length") || 0);
    if (response.status !== 200 || !type.startsWith("image/jpeg") || length < 30000 || length > 1000000) {
      errors.push(`${post.key}: ${url} returned ${response.status} ${type} ${length} bytes.`);
    }
    await response.arrayBuffer().catch(() => {});
  }
  return errors;
}

export async function runCampaign(campaign) {
  const {
    label, postsFile, count, keyPrefix, imageDir,
    igLinkRule = "always", requireChristmasTag = false,
  } = campaign;
  const BASE = siteUrl(process.env.SOCIAL_API_URL);
  const IMAGE_BASE = siteUrl(process.env.IMAGE_BASE) || BASE;
  const KEY = String(process.env.SOCIAL_API_KEY || "");
  const CHECK = process.argv.includes("--check");
  const LOCAL = process.argv.includes("--local");

  if ((!BASE || !KEY) && !CHECK) {
    console.error("Missing SOCIAL_API_URL or SOCIAL_API_KEY in the environment.");
    process.exit(2);
  }
  if (CHECK && !LOCAL && !IMAGE_BASE) {
    console.error("Missing SOCIAL_API_URL (or IMAGE_BASE) for the image check.");
    process.exit(2);
  }

  const posts = JSON.parse(fs.readFileSync(path.join(ROOT, postsFile), "utf8"));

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

  const errors = validate(posts, { count, keyPrefix, imageDir, igLinkRule, requireChristmasTag });
  if (errors.length) {
    console.error("Copy validation failed:");
    errors.forEach((line) => console.error("  - " + line));
    process.exit(4);
  }
  console.log(`Copy checks passed for ${posts.length} posts.`);

  if (LOCAL) {
    const localErrors = localImageErrors(posts);
    if (localErrors.length) {
      console.error("Local image check failed:");
      localErrors.forEach((line) => console.error("  - " + line));
      process.exit(5);
    }
    console.log(`All ${posts.length} local poster JPEGs are present, JPEG, and 30 KB to 1 MB.`);
  }
  if (!LOCAL || !CHECK) {
    if (IMAGE_BASE) {
      const imageErrors = await liveImageErrors(posts, IMAGE_BASE);
      if (imageErrors.length) {
        console.error("Image check failed:");
        imageErrors.forEach((line) => console.error("  - " + line));
        process.exit(5);
      }
      console.log(`All ${posts.length} poster JPEGs are live and under the expected URLs.`);
    }
  }
  if (CHECK) return;

  const state = await api("GET", "/api/state");
  const fb = state.accounts?.facebook;
  const ig = state.accounts?.instagram;
  console.log(
    "Accounts:",
    `Facebook=${fb?.connected ? fb.pageName || "connected" : "NOT CONNECTED"}`,
    `Instagram=${ig?.connected ? "@" + (ig.username || "connected") : "NOT CONNECTED"}`,
  );

  const byName = new Map((state.posts || []).map((post) => [post.name, post]));
  // Create in reverse so the first post is the newest and sits at the top of the desk.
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
    byName.set(post.name, row);
  }

  const finalState = await api("GET", "/api/state");
  const mine = finalState.posts.filter((post) => posts.some((item) => item.name === post.name));
  const counts = {};
  for (const row of mine) counts[row.status] = (counts[row.status] || 0) + 1;
  console.log(`\n${label} posts in the desk: ${mine.length}`, JSON.stringify(counts));
  const wrong = mine.filter((row) => row.status === "published" || row.status === "partial");
  const topOk = posts.every((post, i) => finalState.posts[i]?.name === post.name);
  if (mine.length !== posts.length || wrong.length || !topOk) {
    console.error("Unexpected final state. Published rows:", wrong.map((r) => `${r.name} (${r.status})`));
    process.exitCode = 6;
  } else {
    console.log(`Top of the desk: ${finalState.posts[0].name} … ${finalState.posts[posts.length - 1].name}`);
  }
}
