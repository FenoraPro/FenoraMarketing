#!/usr/bin/env node
// Put the clean campaign (N01 to N14) into the Fenora posts desk as drafts.
//
// Needs two environment variables to write:
//   SOCIAL_API_URL  the live site, e.g. https://fenoramarketing.vercel.app
//   SOCIAL_API_KEY  the same value as AGENT_API_KEY in Vercel
//
// Modes:
//   node scripts/seed-clean-posts.mjs --check --local   validate copy and local JPEG files
//   node scripts/seed-clean-posts.mjs --check           validate copy and live image URLs
//   node scripts/seed-clean-posts.mjs                   create or update drafts in the desk
//
// It never publishes and never schedules.
import { runCampaign } from "./lib/campaign-seed.mjs";

runCampaign({
  label: "Clean campaign",
  postsFile: "content/campaigns/clean.json",
  count: 14,
  keyPrefix: "N",
  imageDir: "clean",
  igLinkRule: "always",
  requireChristmasTag: false,
}).catch((error) => {
  console.error(error.message);
  if (error.data) console.error(JSON.stringify(error.data));
  process.exit(1);
});
