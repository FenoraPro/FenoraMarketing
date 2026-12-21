import path from "node:path";
import { fileURLToPath } from "node:url";

export const APP_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function clean(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return text || "";
}

export function loadConfig(env = process.env) {
  const vercel =
    clean(env.VERCEL_PROJECT_PRODUCTION_URL) || clean(env.VERCEL_URL);

  return {
    publicUrl: (clean(env.PUBLIC_URL) || (vercel ? `https://${vercel}` : "")).replace(/\/+$/, ""),
    port: Number(clean(env.PORT) || 3000),
    // Demo mode fakes publishing. Never let it run on a real deployment.
    demo: clean(env.MOCK_META) === "1" && !clean(env.VERCEL),
    sessionSecret: clean(env.SESSION_SECRET),
    uiPassword: clean(env.UI_PASSWORD),
    agentKey: clean(env.AGENT_API_KEY),
    // Optional. Set by a Vercel Blob store connected to the project.
    blobToken: clean(env.BLOB_READ_WRITE_TOKEN),
    dataFile: clean(env.DATA_FILE) || path.join(APP_DIR, ".data", "state.json"),
    redis: {
      url: clean(env.UPSTASH_REDIS_REST_URL) || clean(env.KV_REST_API_URL),
      token: clean(env.UPSTASH_REDIS_REST_TOKEN) || clean(env.KV_REST_API_TOKEN),
    },
    meta: {
      appId: clean(env.META_APP_ID),
      appSecret: clean(env.META_APP_SECRET),
      graphVersion: clean(env.META_GRAPH_VERSION) || "v27.0",
      pageId: clean(env.FACEBOOK_PAGE_ID),
      instagramId: clean(env.INSTAGRAM_ACCOUNT_ID),
    },
  };
}

/** Problems that would make the app unsafe or unable to work. */
export function configProblems(config) {
  const problems = [];
  if (!config.sessionSecret || config.sessionSecret.length < 16) {
    problems.push("SESSION_SECRET must be at least 16 characters.");
  }
  if (!config.uiPassword) problems.push("UI_PASSWORD is missing.");
  if (!config.agentKey) problems.push("AGENT_API_KEY is missing.");
  if (!config.redis.url || !config.redis.token) {
    problems.push("Redis is not configured. Add the Upstash Redis integration in Vercel.");
  }
  return problems;
}
