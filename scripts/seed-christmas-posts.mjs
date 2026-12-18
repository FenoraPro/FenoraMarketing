#!/usr/bin/env node
// Put the Fenora Christmas special (X01 to X09) into the posts desk as drafts.
//
// Needs two environment variables to write:
//   SOCIAL_API_URL  the live site, e.g. https://fenoramarketing.vercel.app
//   SOCIAL_API_KEY  the same value as AGENT_API_KEY in Vercel
//
// Modes:
//   node scripts/seed-christmas-posts.mjs --check --local   validate copy and local JPEG files
//   node scripts/seed-christmas-posts.mjs --check           validate copy and live image URLs
//   node scripts/seed-christmas-posts.mjs                   create or update drafts in the desk
//
// It never publishes and never schedules.
import { runCampaign } from "./lib/campaign-seed.mjs";

runCampaign({
  label: "Christmas special",
  postsFile: "content/campaigns/christmas.json",
  count: 9,
  keyPrefix: "X",
  imageDir: "christmas",
  igLinkRule: "trial",
  requireChristmasTag: true,
}).catch((error) => {
  console.error(error.message);
  if (error.data) console.error(JSON.stringify(error.data));
  process.exit(1);
});
